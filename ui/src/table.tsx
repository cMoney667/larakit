import { createContext, useContext, useEffect, useState } from 'react';
import { api, ApiError, fail, root, type Action, type Button, type Layout, type Page, type Resource, type Row } from './api';
import { Cell, tone, withLabels } from './cell';
import { fileUrl } from './field';
import { Ask } from './create';
import { ask, Chips, Filters, Menu, start, type Chosen } from './filters';
import { Form } from './form';
import { intlLocale, useT } from './i18n';
import { Icon } from './icons';
import { useDelayed } from './loading';
import { complain, say, sure } from './notice';
import { Slot, type Parts } from './plugins';

const ResourceContext = createContext<Resource | null>(null);

/** Runs a record's actions, or the screen's, asking first when they say so. `done` follows each one that ran. */
export function useActions(resource: Pick<Resource, 'name' | 'headerActions'> & { actions?: Action[] }, done: (id: string | null, name: string) => void) {
  const [asking, setAsking] = useState<{ action: Action; url: string; id: string | null }>(); // an action's form
  const run = async (id: string | null, name: string) => {
    const a = (id === null ? resource.headerActions : resource.actions)?.find((x) => x.name === name);
    if (!a || (a.confirm && !(await sure(a.confirm, a.label, a.danger)))) return;
    const url = `/${resource.name}` + (id === null ? '' : '/' + encodeURIComponent(id)) + `/actions/${a.name}`;
    if (a.form?.length) return setAsking({ action: a, url, id });
    try {
      const r = await api<{ message: string }>(url, 'POST', {});
      say(r.message);
    } catch (e) { complain(fail(e)); }
    done(id, name);
  };
  const form = asking && <Ask url={asking.url} fields={asking.action.form ?? []} title={asking.action.label} button={asking.action.label} danger={asking.action.danger} close={(answer) => {
    setAsking(undefined);
    if (answer) { say((answer as { message?: string }).message ?? ''); done(asking.id, asking.action.name); }
  }} />;
  return [run, form] as const;
}

/** A record's own page, when forms have pages: `new`, `{id}` or `{id}/edit`. */
export function RecordPage({ resource, path }: { resource: Resource; path: string[] }) {
  const t = useT();
  const [round, setRound] = useState(0);
  const create = path[0] === 'new', id = create ? null : path[0];
  const view = !create && path[1] !== 'edit' && !!resource.view;
  const go = (to: string) => { location.hash = `#/${resource.name}${to}`; };
  // After an action the page shows what it changed. A deleted record is gone, so its list is shown.
  const [run, asked] = useActions(resource, (_, name) => (name === 'delete' ? go('') : setRound((n) => n + 1)));
  return <>
    <Form key={path.join('/') + round} resource={resource} layout="page" id={id} view={view} saved={create ? () => {} : undefined}
      edit={id === null ? undefined : () => go(`/${encodeURIComponent(id)}/edit`)}
      show={id === null || !resource.view ? undefined : () => go(`/${encodeURIComponent(id)}`)}
      run={id === null ? undefined : (name) => void run(id, name)}
      close={(saved, made) => {
        if (!saved) return go('');
        say(create ? t('table.created') : t('form.saved'));
        // A new record opens for editing, as its own page. An edited one stays, with what was saved.
        if (create) go(made ? `/${encodeURIComponent(made)}/edit` : '');
        else setRound((n) => n + 1);
      }} />
    {asked}
  </>;
}

function TableCell({ column, row }: { column: string; row: Row }) {
  const resource = useContext(ResourceContext), found = resource?.columns.find((c) => c.key === column);
  if (!resource || !found) return null;
  // A picture that a file field uploaded is a path on a disk, which the panel serves.
  const v = row.cells[column], stored = found.type === 'image' && typeof v === 'string' && v !== '' && !/^([a-z][a-z\d+.-]*:|\/)/i.test(v);
  const cells = stored && resource.fields.some((f) => f.key === column && f.type === 'file') ? { ...row.cells, [column]: fileUrl(resource.name, column, v, row.id) } : row.cells;
  return <Cell column={withLabels(resource, found)} row={cells} />;
}

/** One button of a row, outside its menu or in it. */
type Item = { name: string; label: string; icon?: string; color?: string; danger?: boolean; only?: boolean; menu: boolean; run: () => void };

function RowButton({ name, label, icon, color, danger, only, run }: Item) {
  const bare = only && icon;
  return <button type="button" data-lk={name} title={bare ? label : undefined} aria-label={bare ? label : undefined} className={'row-btn' + tone(color, danger)} onClick={run}>{icon && <Icon name={icon} className="size-4.5" />}{!bare && label}</button>;
}

/** A View or Edit button as the screen set it up. */
function builtIn(name: string, label: string, icon: string, b: Button = {}, icons = false, run: () => void): Item {
  return { name, label: b.label || label, icon: b.noIcon ? undefined : b.icon || icon, color: b.color, only: b.iconOnly || icons, menu: !!b.inMenu, run };
}

function Empty({ heading, description }: Parts['empty']) {
  return <><span className="tone-gray mx-auto mb-3 grid size-12 place-items-center rounded-full"><Icon name="search" className="size-6" /></span><span className="block font-semibold">{heading}</span>{description && <span className="muted">{description}</span>}</>;
}

function Rows({ resource, columns, rows, loading, actions, sort, onSort, onEdit, onView, onAction, Cell, selected, onSelect, empty, striped, iconActions, viewButton, editButton, pages = [], onPage }: Parts['table']) {
  const t = useT();
  const wait = useDelayed(loading && rows.length === 0);
  const free = rows.filter((r) => r.can.bulk?.length).map((r) => r.id), chosen = new Set(selected);
  const all = free.length > 0 && free.every((id) => chosen.has(id)), some = free.some((id) => chosen.has(id));
  const bulk = rows.some((r) => r.can.bulk !== undefined) && (free.length > 0 || selected.length > 0);
  const side = (c: { align?: string }) => (c.align === 'end' ? ' text-right' : c.align === 'center' ? ' text-center' : '');
  // Two actions or more go in a menu, so the row stays narrow, unless an action says where it goes.
  const folded = actions.filter((a) => !a.place).length > 1;
  const items = (row: Row): Item[] => [
    ...(onView ? [builtIn('view', t('table.view'), 'eye', viewButton, iconActions, () => onView(row.id))] : []),
    ...(row.can.update ? [builtIn('edit', t('table.edit'), 'edit', editButton, iconActions, () => onEdit(row.id))] : []),
    ...(onPage ? pages.map((p) => ({ name: 'page-' + p.name, label: p.label, icon: p.icon, menu: true, run: () => onPage(row.id, p.name) })) : []),
    ...actions.filter((a) => row.can.actions.includes(a.name)).map((a) => ({ name: 'action-' + a.name, label: a.label, icon: a.icon, color: a.color, danger: a.danger,
      only: a.iconOnly || iconActions, menu: a.place ? a.place === 'menu' : folded, run: () => onAction(row.id, a.name) })),
  ];
  // Every row keeps a place for the menu when any row has one, so the columns stay in line.
  const menu = rows.some((r) => items(r).some((i) => i.menu));
  const open = (row: Row) => (onView ? () => onView(row.id) : row.can.update ? () => onEdit(row.id) : undefined);
  // A click on the row opens the record, unless it was on something of its own or chose text.
  const click = (e: React.MouseEvent, row: Row) => {
    const go = open(row);
    if (!go || (e.target as Element).closest('a, button, input, label, select, textarea, [data-lk="copy"]') || getSelection()?.toString()) return;
    go();
  };
  return (
      <div className="relative overflow-x-auto">
        <table data-lk="table" className={'w-full text-left text-sm ' + (striped ? 'striped' : '')}>
          <thead className="table-head"><tr className="border-b">
            {bulk && <th scope="col" className="w-px py-3 pl-4"><input type="checkbox" data-lk="select-page" className="check" aria-label={t('table.selectPage')} checked={all} ref={(e) => { if (e) e.indeterminate = some && !all; }}
              onChange={() => onSelect(all ? selected.filter((id) => !free.includes(id)) : [...new Set([...selected, ...free])])} /></th>}
            {columns.map((c) => {
              const dir = sort === c.key ? 'ascending' : sort === '-' + c.key ? 'descending' : 'none';
              return <th data-lk="column" data-name={c.key} key={c.key} scope="col" className={'px-4 py-3 text-xs font-medium tracking-[0.01em] text-[var(--lk-muted)] whitespace-nowrap' + side(c)} aria-sort={c.sortable ? dir : undefined}>
                {c.sortable ? <button type="button" className="inline-flex items-center gap-1.5 font-medium" onClick={() => onSort(c.key)}>{c.label}<Icon name={dir === 'ascending' ? 'up' : 'down'} className={'size-3.5 ' + (dir === 'none' ? 'opacity-50' : 'text-[var(--lk-text)]')} /></button> : c.label}</th>;
            })}
            <th scope="col" className="px-4 py-3"><span className="sr-only">{t('table.actions')}</span></th>
          </tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr data-lk="row" key={row.id} data-selected={chosen.has(row.id) || undefined} data-opens={open(row) ? '' : undefined} className="table-row border-b last:border-0" onClick={(e) => click(e, row)}>
                {bulk && <td className="w-px py-3 pl-4"><input type="checkbox" data-lk="select-row" className="check" aria-label={t('table.selectRow', { id: row.id })} disabled={!row.can.bulk?.length} checked={chosen.has(row.id)}
                  onChange={() => onSelect(chosen.has(row.id) ? selected.filter((id) => id !== row.id) : [...selected, row.id])} /></td>}
                {columns.map((c) => <td data-lk="cell" data-name={c.key} data-label={c.label} key={c.key} className={'px-4 py-3' + side(c) + (c.noWrap ? ' whitespace-nowrap' : '')}><Cell column={c.key} row={row} /></td>)}
                <td className="px-4 py-2 whitespace-nowrap"><div className={'flex items-center justify-end ' + (iconActions ? 'gap-2' : 'gap-4')}>
                  {items(row).filter((i) => !i.menu).map((i) => <RowButton key={i.name} {...i} />)}
                  {menu && <More id={row.id} items={items(row).filter((i) => i.menu)} />}
                </div></td>
              </tr>
            ))}
            {loading && rows.length === 0 && wait && Array.from({ length: 6 }, (_, i) => <tr key={i} aria-hidden="true" data-lk="skeleton" className="border-b last:border-0">{[...columns, null].map((c, n) => <td key={c?.key ?? ''} className="px-4 py-4">{c && <span className="bone block h-3.5 rounded" style={{ width: 45 + ((i * 3 + n * 5) % 5) * 11 + '%' }} />}</td>)}</tr>)}
            {!loading && rows.length === 0 && <tr><td data-lk="empty" className="px-4 py-14 text-center" colSpan={columns.length + 1}><Slot part="empty" own={Empty} props={{ heading: empty.heading, description: empty.description, resource }} /></td></tr>}
          </tbody>
        </table>
      </div>
  );
}

/** A row's actions behind one button. A row without any keeps the place, so the columns stay in line. */
function More({ id, items }: { id: string; items: Item[] }) {
  const t = useT();
  if (!items.length) return <span aria-hidden="true" className="inline-block size-8" />;
  const name = 'row-' + id.replace(/[^\w-]/g, '_');
  return <Menu name={name} title={t('table.moreActions')} width={220} pad="p-1.5" button="tool" label={<Icon name="dots" className="size-5" />}>
    <ul>{items.map((a) => <li key={a.name}><button type="button" data-lk={a.name} className={'menu-item' + tone(a.color, a.danger)} onClick={() => {
      document.getElementById('menu-' + name)?.hidePopover();
      a.run();
    }}>{a.icon ? <Icon name={a.icon} className="size-4.5" /> : <span className="size-4.5" />}{a.label}</button></li>)}</ul>
  </Menu>;
}

/** The pages to choose from, such as 1 … 4 5 6 … 20. 0 is a gap. */
function near(page: number, last: number) {
  const all = [...new Set([1, page - 1, page, page + 1, last])].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b);
  return all.flatMap((n, i) => (i && n - all[i - 1] === 2 ? [n - 1, n] : i && n - all[i - 1] > 2 ? [0, n] : [n]));
}

const hiddenKey = (name: string) => `larakit:${root.dataset.path}:hidden:${name}`;

/** Which columns this person has hidden. */
function useHidden(resource: Resource) {
  const [hidden, setHidden] = useState<string[]>(() => {
    const own = resource.columns.filter((c) => c.look?.hidden).map((c) => c.key);
    try {
      const kept: unknown = JSON.parse(localStorage.getItem(hiddenKey(resource.name)) ?? 'null');
      return Array.isArray(kept) ? kept.map(String) : own;
    } catch { return own; }
  });
  const set = (keys: string[]) => {
    setHidden(keys);
    try { localStorage.setItem(hiddenKey(resource.name), JSON.stringify(keys)); } catch { /* It is forgotten, nothing else. */ }
  };
  return [resource.columns.filter((c) => c.look?.toggleable && hidden.includes(c.key)).map((c) => c.key), set] as const;
}

type Query = { page: number; search: string; sort: string; perPage: number; filters: Chosen };

/** What a table starts with: its defaults, then what its address chose, such as ?search=ada&sort=-total&filter.status=pending. */
function chosen(resource: Resource, given = ''): Query {
  const asked = new URLSearchParams(given), filters = start(resource.filters);
  for (const f of resource.filters ?? []) if (asked.has('filter.' + f.key)) filters[f.key] = asked.getAll('filter.' + f.key);
  const sort = asked.get('sort') ?? '';
  return {
    page: 1, perPage: resource.perPage ?? 25, filters,
    search: resource.columns.some((c) => c.searchable) ? asked.get('search') ?? '' : '',
    sort: resource.columns.some((c) => c.sortable && c.key === sort.replace(/^-/, '')) ? sort : '',
  };
}

export function Table({ resource, form, open, given }: { resource: Resource; form: Layout['form']; open?: { id: string; edit: boolean }; given?: string }) {
  const t = useT();
  const [page, setPage] = useState<Page>();
  const [query, setQuery] = useState<Query>(() => chosen(resource, given));
  const [typed, setTyped] = useState(query.search);
  const [version, setVersion] = useState(0);
  const [editing, openEditing] = useState<string | null>();
  const [viewing, openViewing] = useState<string>();
  // With forms on pages of their own, a record has an address: #/posts/new, #/posts/1, #/posts/1/edit.
  const at = (id: string) => `#/${resource.name}/${encodeURIComponent(id)}`;
  const setEditing = (id: string | null | undefined) => form === 'page' && id !== undefined ? void (location.hash = id === null ? `#/${resource.name}/new` : at(id) + '/edit') : openEditing(id);
  const setViewing = (id: string | undefined) => form === 'page' && id !== undefined ? void (location.hash = at(id)) : openViewing(id);
  // A record's address, such as #/posts/1 from the search, opens it in the dialog or drawer.
  useEffect(() => { if (open) (open.edit ? openEditing : openViewing)(open.id); }, [open?.id, open?.edit]);
  const back = () => { if (location.hash !== '#/' + resource.name) location.hash = '#/' + resource.name; };
  const [selected, setSelected] = useState<string[]>([]);
  const [every, setEvery] = useState(false); // all records that the search and filters find, on every page
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useHidden(resource);
  const look = resource.table ?? {}, sizes = resource.perPages ?? [];
  const columns = resource.columns.filter((c) => !hidden.includes(c.key));
  const none = () => { setSelected([]); setEvery(false); };
  // Other records are shown, so what was chosen among the old ones no longer is.
  const narrow = (change: Partial<Query>) => { none(); setQuery((q) => ({ ...q, page: 1, ...change })); };
  useEffect(() => {
    const t = setTimeout(() => { if (query.search !== typed) narrow({ search: typed }); }, 250);
    return () => clearTimeout(t);
  }, [typed]);
  const limits = () => {
    const q = new URLSearchParams();
    if (query.search) q.set('search', query.search);
    ask(q, query.filters);
    return q;
  };
  useEffect(() => {
    const stop = new AbortController();
    const q = limits();
    q.set('page', String(query.page));
    if (sizes.length > 1) q.set('perPage', String(query.perPage));
    if (query.sort) q.set('sort', query.sort);
    api<Page>(`/${resource.name}?${q}`, 'GET', undefined, stop.signal).then((p) => {
      if (p.page > p.lastPage && p.lastPage > 0) setQuery((x) => ({ ...x, page: p.lastPage }));
      else setPage(p);
    }).catch((e) => stop.signal.aborted || complain(fail(e)));
    return () => stop.abort();
  }, [query, version, resource.name]);
  useEffect(() => {
    if (!look.poll) return;
    const t = setInterval(() => { if (!document.hidden) setVersion((v) => v + 1); }, look.poll * 1000);
    return () => clearInterval(t);
  }, [look.poll]);

  const sort = (key: string) => setQuery((q) => {
    const now = q.sort || resource.sort;
    return { ...q, page: 1, sort: now === key ? '-' + key : now === '-' + key && resource.sort !== now ? '' : key };
  });
  const [run, asked] = useActions(resource, (id) => { setSelected((s) => s.filter((x) => x !== id)); setVersion((v) => v + 1); });
  const runBulk = async (name: string) => {
    const a = resource.bulk?.find((x) => x.name === name);
    if (!a || busy || (a.confirm && !(await sure(a.confirm, a.label, a.danger)))) return;
    setBusy(true);
    try {
      const r = await api<{ message: string; skipped: number }>(`/${resource.name}/bulk/${a.name}?${every ? limits() : ''}`, 'POST', every ? { all: true } : { ids: selected });
      say(r.message + (r.skipped ? ' ' + t('table.bulkSkipped', { count: r.skipped }) : ''));
      none();
    } catch (e) {
      const why = e instanceof ApiError ? Object.values(e.errors).flat().join(' ') : '';
      complain(why || (e instanceof ApiError && e.status === 403 ? t('form.actionDenied') : fail(e)));
    }
    setBusy(false);
    setVersion((v) => v + 1);
  };
  const free = (page?.data ?? []).filter((r) => r.can.bulk?.length);
  const whole = !!page && page.lastPage > 1 && free.length > 0 && free.every((r) => selected.includes(r.id));
  const searchable = resource.columns.some((c) => c.searchable), first = page ? (page.page - 1) * query.perPage + 1 : 0;
  const go = (to: number) => setQuery((q) => ({ ...q, page: to }));
  const togglable = resource.columns.filter((c) => c.look?.toggleable);
  return (
    <>
      <div data-lk="toolbar" className="mb-6 flex flex-wrap items-center gap-3">
        <h1 data-lk="title" className="mr-auto text-2xl font-semibold tracking-[-0.025em]">{resource.label}</h1>
        {resource.headerActions?.map((a) => <button key={a.name} data-lk={'header-' + a.name} title={a.iconOnly ? a.label : undefined} aria-label={a.iconOnly ? a.label : undefined} className={'btn flex items-center gap-2' + tone(a.color, a.danger)} onClick={() => run(null, a.name)}>{a.icon && <Icon name={a.icon} className="size-4" />}{!a.iconOnly && a.label}</button>)}
        {resource.canCreate && <button data-lk="new" className="btn primary flex items-center gap-2" onClick={() => setEditing(null)}><Icon name="plus" className="size-4" />{t('table.new')}</button>}
      </div>
      <div data-lk="table-card" className="surface overflow-hidden border shadow-sm" aria-busy={!page}>
      {(searchable || togglable.length > 0 || (resource.filters ?? []).length > 0) && <div data-lk="table-toolbar" className="flex items-center justify-end gap-1 border-b px-4 py-3 sm:gap-2">
        {searchable && <div className="relative mr-auto w-full sm:mr-0 sm:max-w-72"><Icon name="search" className="muted pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2" /><input type="search" data-lk="search" aria-label={t('search.label')} placeholder={t('search.label')} className="input pl-10 text-sm" value={typed} onChange={(e) => setTyped(e.target.value)} /></div>}
        <Filters resource={resource} words={look.textButtons} chosen={query.filters} onChange={(filters) => narrow({ filters })} />
        {togglable.length > 0 && <Menu name="columns" title={look.textButtons ? undefined : t('table.columns')} width={260} button={look.textButtons ? 'btn flex items-center gap-2' : 'tool'} label={look.textButtons ? <><Icon name="columns" className="size-4" />{t('table.columns')}</> : <Icon name="columns" />}><fieldset className="space-y-3"><legend className="mb-3 font-semibold">{t('table.columns')}</legend>{togglable.map((c) => <label key={c.key} className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="check" checked={!hidden.includes(c.key)}
          onChange={(e) => setHidden(e.target.checked ? hidden.filter((k) => k !== c.key) : [...hidden, c.key])} />{c.label}</label>)}</fieldset></Menu>}
      </div>}
      <Chips resource={resource} chosen={query.filters} onChange={(filters) => narrow({ filters })} />
      {selected.length > 0 && <div data-lk="bulk" role="region" aria-label={t('table.chosenRegion')} className="bulk flex flex-wrap items-center gap-3 border-b px-4 py-2.5 text-sm">
        <span role="status" className="font-medium">{every ? t('table.selectedAll', { total: page?.total ?? '' }) : t('table.selected', { count: selected.length })}</span>
        {whole && !every && page.total > selected.length && <button data-lk="select-all" className="underline" onClick={() => setEvery(true)}>{t('table.selectAll', { total: page.total })}</button>}
        <button data-lk="select-none" className="mr-auto underline" onClick={none}>{t('table.clear')}</button>
        {resource.bulk?.map((a) => <button key={a.name} data-lk={'bulk-' + a.name} disabled={busy} title={a.iconOnly ? a.label : undefined} aria-label={a.iconOnly ? a.label : undefined} className={'btn flex items-center gap-2' + tone(a.color, a.danger)} onClick={() => runBulk(a.name)}>{a.icon && <Icon name={a.icon} className="size-4" />}{!a.iconOnly && a.label}</button>)}
      </div>}
      <ResourceContext value={resource}><Slot part="table" own={Rows} props={{ resource: resource.name,
        columns: columns.map(({ key, label, type, sortable, look }) => ({ key, label, type, sortable, align: look?.align, noWrap: look?.noWrap })), rows: page?.data ?? [], loading: !page, actions: resource.actions,
        sort: query.sort || (resource.sort ?? ''), onSort: sort, onEdit: setEditing, onView: resource.view ? setViewing : undefined, onAction: run, Cell: TableCell,
        selected, onSelect: (ids) => { setEvery(false); setSelected(ids); }, empty: { heading: look.empty ?? t('table.empty'), description: look.emptyDescription ?? '' }, striped: !!look.striped, iconActions: !!look.iconActions, viewButton: look.viewButton, editButton: look.editButton,
        pages: resource.pages?.map((p) => ({ name: p.name ?? '', label: p.label, icon: p.icon })), onPage: (id, p) => { location.hash = `#/${resource.name}/${encodeURIComponent(id)}/${p}`; } }} /></ResourceContext>
      {page && page.total > 0 && <div data-lk="pages" className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm">
        <span className="muted">{t('table.showing', { from: first.toLocaleString(intlLocale()), to: (first + page.data.length - 1).toLocaleString(intlLocale()), total: page.total.toLocaleString(intlLocale()) })}</span>
        {sizes.length > 1 && <label className="flex items-center gap-2"><span className="muted">{t('table.perPage')}</span><select data-lk="per-page" className="input w-auto py-1.5" value={query.perPage} onChange={(e) => setQuery((q) => ({ ...q, page: 1, perPage: Number(e.target.value) }))}>{sizes.map((n) => <option key={n}>{n}</option>)}</select></label>}
        {page.lastPage > 1 && <nav aria-label={t('table.pages')} className="pager flex">
          <button type="button" data-lk="previous" aria-label={t('table.prevPage')} disabled={page.page <= 1} onClick={() => go(page.page - 1)}><Icon name="left" className="size-4 rtl:rotate-180" /></button>
          {near(page.page, page.lastPage).map((n, i) => n ? <button type="button" key={n} data-lk="page" aria-label={t('table.pageN', { page: n })} aria-current={n === page.page ? 'page' : undefined} className={Math.abs(n - page.page) > 0 ? 'max-sm:hidden' : ''} onClick={() => go(n)}>{n}</button> : <span key={'gap' + i} aria-hidden="true" className="max-sm:hidden">…</span>)}
          <button type="button" data-lk="next" aria-label={t('table.nextPage')} disabled={page.page >= page.lastPage} onClick={() => go(page.page + 1)}><Icon name="right" className="size-4 rtl:rotate-180" /></button>
        </nav>}
      </div>}
      </div>
      {editing !== undefined && <Form key={'edit' + editing} resource={resource} layout={form} id={editing} saved={() => setVersion((v) => v + 1)} close={(saved) => {
        setEditing(undefined);
        back();
        if (saved) { say(t('form.saved')); setVersion((v) => v + 1); }
      }} />}
      {asked}
      {viewing !== undefined && <Form key={'view' + viewing} view resource={resource} layout={form} id={viewing} close={() => { setViewing(undefined); back(); }} edit={() => { setViewing(undefined); setEditing(viewing); }} />}
    </>
  );
}

