import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { api, ApiError, fail, preview } from './api';
import { useT } from './i18n';
import { Icon } from './icons';
import { Loading, useDelayed } from './loading';
import { say, sure } from './notice';

type Permission = { name: string; label: string; group: string; view: boolean; yours: boolean };
type Role = { name: string; label: string; users: number; permissions: string[]; yours: boolean };
type Person = { id: string; name: string; detail: string };
type Data = { roles: Role[]; permissions: Permission[] };
/** The role being edited. A new one has no name yet in the list. */
type Draft = { name: string; label: string; chosen: Set<string>; fresh: boolean };

/** A role's key from its name: "Shop managers" is "shop-managers". */
const keyOf = (label: string) => label.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ı/g, 'i')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);

const draftOf = (role: Role): Draft => ({ name: role.name, label: role.label, chosen: new Set(role.permissions), fresh: false });

/** The Roles screen: roles on one side, what the chosen one may do and who has it on the other. With
 * `person` in the address it shows what someone can do instead, and why. */
export function Roles({ given = '' }: { given?: string }) {
  const t = useT();
  const asked = new URLSearchParams(given);
  const person = asked.get('person');
  const wanted = asked.get('role');
  const [data, setData] = useState<Data>();
  const [error, setError] = useState('');
  const [again, setAgain] = useState(0);
  const [draft, setDraft] = useState<Draft>();
  const wait = useDelayed(!data && !error);
  useEffect(() => {
    const stop = new AbortController();
    api<Data>('/roles', 'GET', undefined, stop.signal)
      .then((d) => {
        setData(d); setError('');
        // The chosen role stays chosen after saving; a deleted one gives way to the first.
        setDraft((old) => {
          const same = old && !old.fresh && d.roles.find((r) => r.name === old.name);
          return same ? draftOf(same) : old?.fresh ? old : d.roles[0] && draftOf(d.roles[0]);
        });
      })
      .catch((e) => { if (!stop.signal.aborted) setError(fail(e)); });
    return () => stop.abort();
  }, [again]);
  const reload = () => setAgain((n) => n + 1);
  // A role in the address, such as from someone's roles, is chosen.
  const applied = useRef<string | null>(null);
  useEffect(() => {
    const r = wanted && wanted !== applied.current && data?.roles.find((x) => x.name === wanted);
    if (r) { applied.current = wanted; setDraft(draftOf(r)); }
  }, [wanted, data]);
  // On a phone the role sits below the list, so it comes into view.
  const choose = (r: Role) => {
    setDraft(draftOf(r));
    if (!matchMedia('(min-width: 64rem)').matches) requestAnimationFrame(() => document.querySelector('[data-lk="role-form"]')?.scrollIntoView({ block: 'start' }));
  };
  const role = draft && !draft.fresh ? data?.roles.find((r) => r.name === draft.name) : undefined;
  const add = (from?: Role) => setDraft(from
    // A copy keeps only what the visitor may give.
    ? { name: keyOf(from.name + '-copy'), label: t('roles.copyOf', { label: from.label }), chosen: new Set(from.permissions.filter((n) => data?.permissions.some((p) => p.name === n && p.yours))), fresh: true }
    : { name: '', label: '', chosen: new Set(), fresh: true });
  return (
    <div data-lk="roles">
      <div data-lk="toolbar" className="mb-6 flex flex-wrap items-center gap-3">
        <h1 data-lk="title" className="mr-auto text-2xl font-semibold tracking-[-0.025em]">{t('roles.title')}</h1>
        {data && person === null && <button type="button" data-lk="new-role" className="btn primary flex items-center gap-2" onClick={() => add()}><Icon name="plus" className="size-4" />{t('roles.new')}</button>}
      </div>
      <nav data-lk="role-tabs" aria-label={t('roles.title')} className="mb-6 flex gap-1 border-b">
        <a href="#/roles" data-lk="tab" aria-current={person === null ? 'page' : undefined} className="tab -mb-px border-b-2 px-3 py-2 text-sm font-medium">{t('roles.title')}</a>
        <a href="#/roles?person=" data-lk="tab" aria-current={person !== null ? 'page' : undefined} className="tab -mb-px border-b-2 px-3 py-2 text-sm font-medium">{t('roles.people')}</a>
      </nav>
      {error && <p role="alert" data-lk="error" className="danger mb-3 text-sm">{error} <button className="underline" onClick={reload}>{t('page.tryAgain')}</button></p>}
      {!data ? wait && <Loading kind="page" /> : person !== null ? <Who key={person + again} id={person} data={data} /> : data.roles.length === 0 && !draft ? (
        <div data-lk="no-roles" className="surface mx-auto mt-10 max-w-md border p-8 text-center">
          <span className="tone-gray mx-auto mb-3 grid size-12 place-items-center rounded-full"><Icon name="shield" className="size-6" /></span>
          <h2 className="font-semibold">{t('roles.none')}</h2>
          <p className="muted mt-2 text-sm">{t('roles.noneHint')}</p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <nav aria-label={t('roles.title')} data-lk="role-list" className="surface self-start border p-2">
            <ul className="space-y-1">
              {data.roles.map((r) => {
                const current = !draft?.fresh && draft?.name === r.name;
                return <li key={r.name}>
                  <button type="button" data-lk="role" aria-current={current || undefined} onClick={() => choose(r)}
                    className={'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm ' + (current ? 'tone-primary font-semibold' : 'hover:bg-black/5 dark:hover:bg-white/5')}>
                    <span className="min-w-0 flex-1 truncate">{r.label}</span>
                    {!r.yours && <span title={t('roles.locked')}><Icon name="lock" className="muted size-3.5" /><span className="sr-only">{t('roles.locked')}</span></span>}
                    <span className="muted text-xs tabular-nums" title={t('roles.peopleCount', { count: r.users })}>{r.users}</span>
                  </button>
                </li>;
              })}
              {draft?.fresh && <li><span aria-current className="tone-primary flex rounded-md px-3 py-2 text-sm font-semibold">{draft.label || t('roles.new')}</span></li>}
            </ul>
          </nav>
          {draft ? <Editor key={(draft.fresh ? '+' : '') + draft.name + again} data={data} draft={draft} role={role} setDraft={setDraft} reload={reload} copy={role ? () => add(role) : undefined}
            cancel={() => setDraft(data.roles[0] && draftOf(data.roles[0]))} />
            : null}
        </div>
      )}
    </div>
  );
}

function Editor({ data, draft, role, setDraft, reload, copy, cancel }: { data: Data; draft: Draft; role?: Role; setDraft: (d: Draft) => void; reload: () => void; copy?: () => void; cancel: () => void }) {
  const t = useT();
  const id = useId();
  const [query, setQuery] = useState('');
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [keyTouched, touchKey] = useState(false);
  // A role with a permission the visitor lacks can only be looked at.
  const locked = !!role && !role.yours;
  const mine = data.permissions.filter((p) => p.yours);
  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return q ? data.permissions.filter((p) => (p.label + ' ' + p.group + ' ' + p.name).toLocaleLowerCase().includes(q)) : data.permissions;
  }, [data.permissions, query]);
  const groups = useMemo(() => {
    const out = new Map<string, Permission[]>();
    for (const p of shown) out.set(p.group, [...(out.get(p.group) ?? []), p]);
    return [...out];
  }, [shown]);
  const changed = draft.fresh || !role || role.label !== draft.label || role.permissions.length !== draft.chosen.size || role.permissions.some((p) => !draft.chosen.has(p));
  const set = (names: Permission[], on: boolean) => {
    const chosen = new Set(draft.chosen);
    for (const p of names) if (p.yours) { if (on) chosen.add(p.name); else chosen.delete(p.name); }
    setDraft({ ...draft, chosen });
  };
  // "View only" keeps what the visitor can't change, and gives only what lets someone look.
  const viewOnly = () => {
    const chosen = new Set([...draft.chosen].filter((n) => !mine.some((p) => p.name === n)));
    for (const p of mine) if (p.view) chosen.add(p.name);
    setDraft({ ...draft, chosen });
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || locked) return;
    // A role that people have changes what they can do, so it says what changes first.
    if (role) {
      const added = data.permissions.filter((p) => draft.chosen.has(p.name) && !role.permissions.includes(p.name));
      const removed = data.permissions.filter((p) => !draft.chosen.has(p.name) && role.permissions.includes(p.name));
      if ((added.length || removed.length) && !await sure(t('roles.saveSure', { label: draft.label || role.label }), t('form.save'), false,
        <Changes added={added} removed={removed} users={role.users} />)) return;
    }
    setBusy(true); setErrors({}); setProblem('');
    const body = { name: draft.name, label: draft.label, permissions: [...draft.chosen] };
    try {
      const answer = await api<{ message: string }>(draft.fresh ? '/roles' : '/roles/' + encodeURIComponent(draft.name), draft.fresh ? 'POST' : 'PUT', body);
      say(answer.message);
      setDraft({ ...draft, fresh: false });
      reload();
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) setErrors(err.errors); else setProblem(fail(err));
    }
    setBusy(false);
  };
  const remove = async () => {
    if (!role || !await sure(t('roles.deleteSure', { label: role.label }), t('roles.delete'), true)) return;
    try {
      say((await api<{ message: string }>('/roles/' + encodeURIComponent(role.name), 'DELETE')).message);
      cancel();
      reload();
    } catch (err) { setProblem(fail(err)); }
  };
  const error = (key: string) => errors[key] && <p id={id + key + 'e'} className="danger mt-1 text-sm">{errors[key].join(' ')}</p>;
  return (
    <div className="min-w-0 space-y-6">
      <form data-lk="role-form" onSubmit={save} noValidate className="surface scroll-mt-20 space-y-5 border p-5">
        {locked && <p data-lk="locked" className="tone-gray flex items-start gap-2 rounded-md px-3 py-2 text-sm"><Icon name="lock" className="mt-0.5 size-4" />{t('roles.notYours')}</p>}
        {problem && <p role="alert" data-lk="error" className="danger text-sm">{problem}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={id + 'label'} className="mb-1 block text-sm font-medium">{t('roles.name')}</label>
            <input id={id + 'label'} data-lk="role-label" className="input" value={draft.label} disabled={locked} maxLength={100} autoFocus={draft.fresh} aria-invalid={!!errors.label} aria-describedby={errors.label ? id + 'labele' : undefined}
              onChange={(e) => setDraft({ ...draft, label: e.target.value, name: draft.fresh && !keyTouched ? keyOf(e.target.value) : draft.name })} />
            {error('label')}
          </div>
          <div>
            <label htmlFor={id + 'name'} className="mb-1 block text-sm font-medium">{t('roles.key')}</label>
            <input id={id + 'name'} data-lk="role-name" className="input font-mono text-sm" value={draft.name} readOnly={!draft.fresh} disabled={locked} maxLength={50} aria-invalid={!!errors.name}
              aria-describedby={id + 'nameh' + (errors.name ? ' ' + id + 'namee' : '')} onChange={(e) => { touchKey(true); setDraft({ ...draft, name: e.target.value }); }} />
            <p id={id + 'nameh'} className="muted mt-1 text-xs">{t('roles.keyHint')}</p>
            {error('name')}
          </div>
        </div>
        <fieldset className="min-w-0 space-y-3">
          <legend className="mb-2 text-sm font-semibold">{t('roles.permissions')} <span className="muted font-normal">({draft.chosen.size})</span></legend>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative mr-auto w-full sm:w-64">
              <Icon name="search" className="muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <input type="search" data-lk="permission-search" aria-label={t('roles.searchPermissions')} placeholder={t('roles.searchPermissions')} className="input pl-9 text-sm" value={query}
                onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} />
            </div>
            <div className="flex gap-2">
              <button type="button" data-lk="all" className="btn text-sm" disabled={locked} onClick={() => set(shown, true)}>{t('form.all')}</button>
              <button type="button" data-lk="view-only" className="btn text-sm" disabled={locked} onClick={viewOnly}>{t('roles.viewOnly')}</button>
              <button type="button" data-lk="none" className="btn text-sm" disabled={locked} onClick={() => set(shown, false)}>{t('form.none')}</button>
            </div>
          </div>
          {groups.length === 0 && <p className="muted text-sm">{t('roles.noPermissions')}</p>}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {groups.map(([group, list]) => <Group key={group} group={group} list={list} chosen={draft.chosen} locked={locked} set={set} />)}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          {!locked && <button data-lk="save" className="btn primary" disabled={busy || !changed}>{draft.fresh ? t('form.create') : t('form.save')}</button>}
          {draft.fresh && <button type="button" data-lk="cancel" className="btn" onClick={cancel}>{t('form.cancel')}</button>}
          {copy && <button type="button" data-lk="copy" className="btn flex items-center gap-2" onClick={copy}><Icon name="copy" className="size-4" />{t('roles.copy')}</button>}
          {role && !locked && !draft.fresh && !changed && <button type="button" data-lk="preview-role" className="btn flex items-center gap-2" onClick={() => preview(role.name, '#/')}><Icon name="eye" className="size-4" />{t('roles.preview')}</button>}
          {role && !locked && <button type="button" data-lk="delete" className="btn danger ml-auto flex items-center gap-2" onClick={remove}><Icon name="trash" className="size-4" />{t('roles.delete')}</button>}
        </div>
      </form>
      {role && <Members key={role.name} role={role} reload={reload} />}
    </div>
  );
}

function Group({ group, list, chosen, locked, set }: { group: string; list: Permission[]; chosen: Set<string>; locked: boolean; set: (names: Permission[], on: boolean) => void }) {
  const t = useT();
  const id = useId();
  const on = list.filter((p) => chosen.has(p.name)).length;
  const free = list.some((p) => p.yours) && !locked;
  return (
    <div data-lk="permission-group" className="min-w-0 rounded-lg border p-3">
      <label className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" className="check" aria-describedby={id} checked={on === list.length} disabled={!free}
          ref={(e) => { if (e) e.indeterminate = on > 0 && on < list.length; }} onChange={(e) => set(list, e.target.checked)} />
        <span className="min-w-0 flex-1 truncate">{group}</span>
        <span id={id} className="muted text-xs font-normal tabular-nums">{on}/{list.length}</span>
      </label>
      <ul className="space-y-1.5 pl-6">
        {list.map((p) => <li key={p.name}>
          <label className={'flex items-center gap-2 text-sm ' + (p.yours && !locked ? 'cursor-pointer' : 'muted')}>
            <input type="checkbox" data-lk="permission" value={p.name} className="check" checked={chosen.has(p.name)} disabled={!p.yours || locked} onChange={(e) => set([p], e.target.checked)} />
            <span className="min-w-0 flex-1 truncate" title={p.yours ? p.name : t('roles.lacking')}>{p.label}</span>
            {!p.yours && <span title={t('roles.lacking')}><Icon name="lock" className="size-3.5" /><span className="sr-only">{t('roles.lacking')}</span></span>}
          </label>
        </li>)}
      </ul>
    </div>
  );
}

function Members({ role, reload }: { role: Role; reload: () => void }) {
  const t = useT();
  const id = useId();
  const [users, setUsers] = useState<Person[]>();
  const [you, setYou] = useState<string | null>(null);
  const [again, setAgain] = useState(0);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<Person[]>([]);
  const [problem, setProblem] = useState('');
  useEffect(() => {
    const stop = new AbortController();
    api<{ users: Person[]; you: string | null }>(`/roles/${encodeURIComponent(role.name)}/users`, 'GET', undefined, stop.signal)
      .then((d) => { setUsers(d.users); setYou(d.you); })
      .catch((e) => { if (!stop.signal.aborted) setProblem(fail(e)); });
    return () => stop.abort();
  }, [role.name, again]);
  useEffect(() => {
    const q = query.trim();
    if (!q) { setFound([]); return; }
    const stop = new AbortController();
    const wait = setTimeout(() => api<{ people: Person[] }>('/roles/people?q=' + encodeURIComponent(q), 'GET', undefined, stop.signal)
      .then((d) => setFound(d.people)).catch(() => {}), 250);
    return () => { clearTimeout(wait); stop.abort(); };
  }, [query]);
  const change = async (person: Person, give: boolean) => {
    setProblem('');
    try {
      const at = `/roles/${encodeURIComponent(role.name)}/users`;
      say((await api<{ message: string }>(give ? at : at + '/' + encodeURIComponent(person.id), give ? 'POST' : 'DELETE', give ? { user: person.id } : undefined)).message);
      if (give) setQuery('');
      setAgain((n) => n + 1);
      reload();
    } catch (err) {
      setProblem(err instanceof ApiError && err.status === 422 ? Object.values(err.errors).flat().join(' ') || fail(err) : fail(err));
    }
  };
  const has = new Set(users?.map((u) => u.id));
  const editable = role.yours;
  return (
    <section data-lk="members" aria-labelledby={id} className="surface space-y-4 border p-5">
      <h2 id={id} className="font-semibold">{t('roles.people')} <span className="muted font-normal">({users?.length ?? role.users})</span></h2>
      {problem && <p role="alert" data-lk="error" className="danger text-sm">{problem}</p>}
      {editable && <div className="relative">
        <Icon name="search" className="muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <input type="search" data-lk="person-search" className="input pl-9 text-sm" placeholder={t('roles.addPerson')} aria-label={t('roles.addPerson')} value={query}
          aria-controls={id + 'found'} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} />
        {query.trim() && <ul id={id + 'found'} data-lk="people-found" aria-live="polite" className="mt-2 space-y-1">
          {found.length === 0 && <li className="muted px-1 text-sm">{t('roles.nobodyFound')}</li>}
          {found.map((p) => <li key={p.id} className="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-black/5 dark:hover:bg-white/5">
            <PersonLine person={p} />
            {has.has(p.id) ? <span className="muted text-xs">{t('roles.hasIt')}</span>
              : p.id === you ? <span className="muted text-xs">{t('roles.you')}</span>
                : <button type="button" data-lk="give" className="btn text-sm" onClick={() => change(p, true)}>{t('form.add')}</button>}
          </li>)}
        </ul>}
      </div>}
      {users && users.length === 0 && <p className="muted text-sm">{t('roles.nobody')}</p>}
      <ul data-lk="people" className="divide-y">
        {users?.map((u) => <li key={u.id} className="flex items-center gap-3 py-2">
          <a href={'#/roles?person=' + encodeURIComponent(u.id)} data-lk="person-link" className="min-w-0 flex-1 rounded-md hover:underline"><PersonLine person={u} /></a>
          {u.id === you ? <span className="muted text-xs">{t('roles.you')}</span>
            : editable && <button type="button" data-lk="take" className="icon-btn" aria-label={t('form.removeItem', { label: u.name })} onClick={() => change(u, false)}><Icon name="x" className="size-4" /></button>}
        </li>)}
      </ul>
    </section>
  );
}

function PersonLine({ person }: { person: Person }) {
  return <span className="min-w-0 flex-1">
    <span className="block truncate text-sm font-medium">{person.name}</span>
    {person.detail && person.detail !== person.name && <span className="muted block truncate text-xs">{person.detail}</span>}
  </span>;
}

/** What saving a role changes: the permissions it gets and loses, by group, and how many people have it. */
function Changes({ added, removed, users }: { added: Permission[]; removed: Permission[]; users: number }) {
  const t = useT();
  const list = (title: string, items: Permission[], tone: string, what: string) => {
    if (!items.length) return null;
    const groups = new Map<string, string[]>();
    for (const p of items) groups.set(p.group, [...(groups.get(p.group) ?? []), p.label]);
    return <div data-lk={what}>
      <p className={'mb-1 font-semibold ' + tone}>{title} ({items.length})</p>
      <ul className="mb-3 space-y-0.5">
        {[...groups].map(([group, labels]) => <li key={group}><span className="muted">{group}:</span> {labels.join(', ')}</li>)}
      </ul>
    </div>;
  };
  return <>
    {list(t('roles.added'), added, 'tone-text-success', 'role-added')}
    {list(t('roles.removed'), removed, 'tone-text-danger', 'role-removed')}
    {users > 0 && <p data-lk="role-affects" className="muted">{t('roles.affects', { count: users })}</p>}
  </>;
}

type Held = { person: Person; super: boolean; roles: { name: string; label: string; permissions: string[] }[] };

/** What someone can do and why: their roles, and next to each permission the roles that give it. */
function Who({ id, data }: { id: string; data: Data }) {
  const t = useT();
  const field = useId();
  const [held, setHeld] = useState<Held>();
  const [problem, setProblem] = useState('');
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<Person[]>([]);
  const [search, setSearch] = useState('');
  const [only, setOnly] = useState(true);
  const wait = useDelayed(!!id && !held && !problem);
  useEffect(() => {
    if (!id) return;
    const stop = new AbortController();
    api<Held>('/roles/person?id=' + encodeURIComponent(id), 'GET', undefined, stop.signal)
      .then(setHeld).catch((e) => { if (!stop.signal.aborted) setProblem(e instanceof ApiError && e.status === 404 ? t('roles.noPerson') : fail(e)); });
    return () => stop.abort();
  }, [id]);
  useEffect(() => {
    const q = query.trim();
    if (!q) { setFound([]); return; }
    const stop = new AbortController();
    const wait = setTimeout(() => api<{ people: Person[] }>('/roles/people?q=' + encodeURIComponent(q), 'GET', undefined, stop.signal)
      .then((d) => setFound(d.people)).catch(() => {}), 250);
    return () => { clearTimeout(wait); stop.abort(); };
  }, [query]);
  // Each permission with the roles that give it.
  const from = useMemo(() => {
    const out = new Map<string, string[]>();
    for (const r of held?.roles ?? []) for (const p of r.permissions) out.set(p, [...(out.get(p) ?? []), r.label]);
    return out;
  }, [held]);
  const groups = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    const out = new Map<string, Permission[]>();
    for (const p of data.permissions) {
      if (q && !(p.label + ' ' + p.group + ' ' + p.name).toLocaleLowerCase().includes(q)) continue;
      if (only && !held?.super && !from.has(p.name)) continue;
      out.set(p.group, [...(out.get(p.group) ?? []), p]);
    }
    return [...out];
  }, [data.permissions, from, held, search, only]);
  const can = (p: Permission) => !!held?.super || from.has(p.name);
  const all = data.permissions;
  return (
    <div data-lk="person-view" className="space-y-6">
      <div className="relative max-w-md">
        <Icon name="search" className="muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <input type="search" data-lk="person-search" className="input pl-9 text-sm" placeholder={t('roles.choosePerson')} aria-label={t('roles.choosePerson')} value={query}
          autoFocus={!id} aria-controls={field + 'found'} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} />
        {query.trim() && <ul id={field + 'found'} data-lk="people-found" aria-live="polite" className="surface mt-2 space-y-1 border p-1">
          {found.length === 0 && <li className="muted px-2 py-1 text-sm">{t('roles.nobodyFound')}</li>}
          {found.map((p) => <li key={p.id}><a href={'#/roles?person=' + encodeURIComponent(p.id)} className="flex rounded-md px-2 py-1.5 hover:bg-black/5 dark:hover:bg-white/5" onClick={() => setQuery('')}><PersonLine person={p} /></a></li>)}
        </ul>}
      </div>
      {!id ? <p className="muted text-sm">{t('roles.whoHint')}</p>
        : problem ? <p role="alert" data-lk="error" className="danger text-sm">{problem}</p>
          : !held ? wait && <Loading kind="page" />
            : <section data-lk="person" aria-labelledby={field + 'name'} className="surface space-y-5 border p-5">
              <div>
                <h2 id={field + 'name'} className="text-lg font-semibold">{held.person.name}</h2>
                {held.person.detail && held.person.detail !== held.person.name && <p className="muted text-sm">{held.person.detail}</p>}
              </div>
              {held.super && <p data-lk="person-super" className="tone-info flex items-start gap-2 rounded-md px-3 py-2 text-sm"><Icon name="shield" className="mt-0.5 size-4" />{t('roles.superAll')}</p>}
              <div>
                <h3 className="mb-2 text-sm font-semibold">{t('roles.title')}</h3>
                {held.roles.length === 0 ? <p className="muted text-sm">{t('roles.noRolesHeld')}</p>
                  : <ul data-lk="person-roles" className="flex flex-wrap gap-2">
                    {held.roles.map((r) => <li key={r.name}><a href={'#/roles?role=' + encodeURIComponent(r.name)} className="tone-gray inline-flex rounded-full px-3 py-1 text-sm font-medium hover:underline">{r.label}</a></li>)}
                  </ul>}
              </div>
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="mr-auto text-sm font-semibold">{t('roles.permissions')}</h3>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} />{t('roles.onlyHeld')}</label>
                  <div className="relative w-full sm:w-64">
                    <Icon name="search" className="muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                    <input type="search" aria-label={t('roles.searchPermissions')} placeholder={t('roles.searchPermissions')} className="input pl-9 text-sm" value={search} onChange={(e) => setSearch(e.target.value)} />
                  </div>
                </div>
                {groups.length === 0 ? <p className="muted text-sm">{only && !search.trim() ? t('roles.nothingHeld') : t('roles.noPermissions')}</p>
                  : <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {groups.map(([group, list]) => <div key={group} data-lk="person-group" className="min-w-0 rounded-md border p-3">
                      <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><span className="mr-auto">{group}</span><span className="muted text-xs font-normal tabular-nums">{all.filter((p) => p.group === group && can(p)).length}/{all.filter((p) => p.group === group).length}</span></p>
                      <ul className="space-y-1.5">
                        {list.map((p) => <li key={p.name} data-lk="person-permission" data-held={can(p) || undefined} className={'flex items-start gap-2 text-sm' + (can(p) ? '' : ' muted')}>
                          <Icon name={can(p) ? 'check' : 'x'} className={'mt-0.5 size-4 shrink-0 ' + (can(p) ? 'tone-text-success' : '')} />
                          <span className="sr-only">{can(p) ? t('roles.canDo') : t('roles.cantDo')}</span>
                          <span className="min-w-0">{p.label}{can(p) && <span className="muted block text-xs">{held.super ? t('roles.super') : from.get(p.name)?.join(', ')}</span>}</span>
                        </li>)}
                      </ul>
                    </div>)}
                  </div>}
              </div>
            </section>}
    </div>
  );
}
