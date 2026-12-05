import { createContext, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { tone } from './cell';
import { api, ApiError, fail, list, loginOf, type Layout, type Place, type RecordData, type Resource } from './api';
import { Entry, one, titleOf } from './entry';
import { useT } from './i18n';
import { Icon } from './icons';
import { Loading, useDelayed } from './loading';
import { say, sure } from './notice';
import { Slot } from './plugins';
import { FieldView, holds, RecordId, toForm, toSend, type Known, type Val, type Vals } from './field';
import { Fields } from './layout';
import { Labels } from './select';

const same = (a?: Val, b?: Val) => JSON.stringify(a) === JSON.stringify(b);

const FieldContext = createContext<(name: string) => ReactNode>(() => null);
const FormField = ({ name }: { name: string }) => useContext(FieldContext)(name);

/** Creates a record, or edits one. With `view` it only shows it, and offers to edit when the visitor may. */
export function Form({ resource, layout, id, close, saved, view, edit, run, show }: { resource: Resource; layout: Layout['form']; id: string | null; close: (saved: boolean, id?: string) => void; saved?: () => void; view?: boolean; edit?: () => void;
  /** Runs one of the record's actions, from the top of its page. */ run?: (name: string) => void; /** Opens the record's view page. */ show?: () => void }) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<Vals>();
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [version, setVersion] = useState<string>();
  const [was, setWas] = useState<Record<string, Val>>({}); // what the server held when we last looked
  const [theirs, setTheirs] = useState<Record<string, Val>>({}); // fields both people changed
  const [problem, setProblem] = useState('');
  const [login, setLogin] = useState('');
  const [busy, setBusy] = useState(false);
  const [editable, setEditable] = useState(false);
  const [cells, setCells] = useState<Record<string, unknown>>();
  const [allowed, setAllowed] = useState<string[]>([]);
  const again = useRef(false); // Save and create another
  const url = `/${resource.name}` + (id === null ? '' : '/' + encodeURIComponent(id));
  useEffect(() => {
    if (layout !== 'page') dialog.current?.showModal();
    const start = (v: Record<string, unknown>) => { const s = strings(v); setValues(s); setWas(s); };
    if (id === null) start({});
    else api<RecordData & { cells?: Record<string, unknown>; can?: { update?: boolean; actions?: string[] } }>(url).then((r) => { start(r.values); setVersion(r.version); setEditable(!!r.can?.update); setCells(r.cells); setAllowed(r.can?.actions ?? []); }).catch((e) => { setProblem(fail(e)); setLogin(loginOf(e)); });
  }, []);
  // Values are text here. What the server sent goes back as it came, such as a number.
  const raw = useRef<Record<string, Known>>({});
  const know = (field: string, shown: string, own: unknown) => { (raw.current[field] ??= {})[shown] = own; };
  const mode = id === null ? 'create' : 'edit', fields = resource.fields.filter((f) => !f.hiddenOn?.includes(mode));
  const strings = (v: Record<string, unknown>): Vals => Object.fromEntries(fields.map((f) => {
    const sent = v[f.key] !== undefined;
    return [f.key, toForm(f, sent ? v[f.key] : id === null ? f.default : undefined, (shown, own) => { if (sent || !Array.isArray(f.default) && typeof f.default !== 'string') know(f.key, shown, own); })];
  }));
  const body = () => Object.fromEntries(fields.map((f) => [f.key, toSend(f, values![f.key], raw.current[f.key])]));
  // Someone else saved first. Keep what this person changed, take the rest from the server,
  // and show the other value where both changed a field. Nothing is saved until Save is pressed again.
  const merge = (now: RecordData) => {
    const next = strings(now.values), mine = { ...values }, both: Record<string, Val> = {};
    for (const k of Object.keys(next)) {
      if (same(mine[k], was[k])) mine[k] = next[k];
      else if (!same(next[k], was[k]) && !same(next[k], mine[k])) both[k] = next[k];
    }
    // A field that is still in question from an earlier conflict stays so.
    for (const k of Object.keys(theirs)) if (!(k in both) && !same(mine[k], next[k])) both[k] = next[k];
    setValues(mine); setWas(next); setTheirs(both); setVersion(now.version);
    setProblem(Object.keys(both).length ? t('form.conflictCheckFields') : t('form.conflictApplied'));
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (view || busy) return;
    setBusy(true); setErrors({}); setProblem(''); setLogin('');
    try {
      const done = await api<{ id?: string }>(url, id === null ? 'POST' : 'PUT', body(), undefined, version);
      if (id === null && again.current && saved) {
        // The same form, empty again, for the next record.
        again.current = false;
        saved(); say(t('form.savedCreateAnother'));
        raw.current = {}; const s = strings({}); setValues(s); setWas(s); setBusy(false);
        const to = fields.find((f) => f.look?.autofocus)?.key ?? fields.find((f) => f.type !== 'hidden')?.key;
        if (to) setTimeout(() => document.getElementById('f-' + to)?.focus());
        return;
      }
      close(true, done.id === undefined ? undefined : String(done.id));
    }
    catch (err) {
      again.current = false;
      if (err instanceof ApiError && err.status === 422) setErrors(err.errors);
      else if (err instanceof ApiError && err.status === 409) merge(err.data as RecordData);
      else { setProblem(fail(err)); setLogin(loginOf(err)); }
      setBusy(false);
    }
  };
  // Closing by mistake must not lose what was typed.
  const changed = !view && !!values && Object.keys(values).some((k) => !same(values[k], was[k]));
  // On a page of its own the browser may leave it: closing the tab or loading another site asks first.
  useEffect(() => {
    if (layout !== 'page' || !changed) return;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', stay);
    return () => removeEventListener('beforeunload', stay);
  }, [changed]);
  const leave = async () => {
    if (changed && !(await sure(t('form.discardQuestion'), t('form.discard'), true))) return;
    close(false);
  };
  const wait = useDelayed(!values && !problem);
  const shown = values ? fields.filter((f) => f.type !== 'hidden' && (holds(f.visibleWhen, values) || theirs[f.key] !== undefined)) : [];
  const places = (list: Place[]): Place[] => list.flatMap((p): Place[] => {
    if ('field' in p) return shown.some((f) => f.key === p.field) ? [p] : [];
    // A group that is hidden keeps the fields that are still in question.
    const items = places(p.items).filter((x) => holds(p.visibleWhen, values!) || 'items' in x || theirs[x.field] !== undefined);
    return items.length ? [{ ...p, items }] : [];
  });
  const within = (list: Place[]): string[] => list.flatMap((p) => ('field' in p ? [p.field] : within(p.items)));
  const tree = values ? places(resource.form?.items ?? resource.fields.map((f) => ({ field: f.key }))) : [];
  const drawn = within(tree);
  // A replaced form may leave a field out. Its errors must still be seen.
  const [unseen, setUnseen] = useState<string[]>([]);
  useEffect(() => setUnseen(Object.keys(errors).filter((k) => !document.getElementById('e-' + k))), [errors]);
  const draw = (name: string) => {
    const f = shown.find((x) => x.key === name);
    if (!values || !f) return null;
    if (view) return <Entry resource={resource} field={f} value={values[f.key]} cells={cells} />;
    return <FieldView id={'f-' + f.key} errorId={'e-' + f.key} url={`/${resource.name}/options/${f.key}`} field={f} value={values[f.key]} values={values} errors={errors[f.key]} disabled={view || f.disabledOn?.includes(mode)}
      set={(v) => setValues((old) => ({ ...old, [f.key]: v }))} onKnown={(c) => c.forEach((o) => know(f.key, String(o.value), o.value))}>
      {theirs[f.key] !== undefined && <p data-lk="conflict" className="danger mt-1 text-sm">{t('form.theySaved')} {list(theirs[f.key]).length ? f.type === 'checkbox' || f.type === 'toggle' ? (theirs[f.key] === 'true' ? t('table.yes') : t('table.no')) : <Labels url={`/${resource.name}/options/${f.key}`} options={f.options} settings={f.select} value={list(theirs[f.key])} /> : t('form.empty')} <button type="button" className="underline" onClick={() => {
        setValues({ ...values, [f.key]: theirs[f.key] });
        setTheirs(({ [f.key]: _, ...rest }) => rest);
      }}>{t('form.useTheirs')}</button></p>}
    </FieldView>;
  };
  const ready = !!values, first = fields.find((f) => f.look?.autofocus)?.key;
  useEffect(() => { if (ready && first && !view) document.getElementById('f-' + first)?.focus(); }, [ready]);
  const several = (list: Place[]): boolean => list.some((p) => 'items' in p && ((p.columns ?? 1) > 1 || p.aside || several(p.items)));
  const wide = resource.form?.width ?? ((resource.form?.columns ?? 1) > 1 || several(resource.form?.items ?? []) ? 'lg' : 'md');
  const page = layout === 'page';
  const size = page ? { sm: 'max-w-3xl', md: 'max-w-5xl', lg: 'max-w-7xl', xl: 'max-w-[96rem]', full: 'max-w-none' }[wide]
    : { sm: 'max-w-sm', md: layout === 'drawer' ? 'max-w-md' : 'max-w-lg', lg: 'max-w-3xl', xl: 'max-w-5xl', full: 'max-w-none' }[wide];
  const name = id === null ? '' : cells ? titleOf(resource, cells, id) : '';
  const heading = id === null ? t('form.createItem', { label: one(resource.label).toLocaleLowerCase() }) : view ? name || t('form.view') : name ? t('form.editItem', { name }) : t('form.edit');
  // Fields outside any section sit on a card of their own, as sections do.
  const loose = tree.some((p) => 'field' in p);
  const actions = id === null ? [] : resource.actions.filter((a) => allowed.includes(a.name));
  const fieldsPart = values && <FieldContext value={draw}><Slot part="form" own={Fields} props={{ resource: resource.name, id, fields: shown.filter((f) => drawn.includes(f.key)).map(({ key, label, type }) => ({ key, label, type })), Field: FormField,
    layout: { columns: resource.form?.columns ?? 1, items: tree, spans: Object.fromEntries(shown.map((f) => [f.key, f.look?.span ?? 1])), wrong: Object.keys(errors) } }} /></FieldContext>;
  const notes = <>
    {problem && login && <p role="alert" data-lk="signed-out" className="sign-in px-3 py-2 text-sm">{problem} <a href={login} target="_blank" rel="noopener" className="font-semibold underline">{t('page.signIn')}</a></p>}
    {problem && !login && <p role="alert" data-lk="error" className="danger">{problem}</p>}
    {unseen.length > 0 && <div role="alert" data-lk="error" className="danger text-sm">{unseen.map((k) => <p key={k}>{errors[k].join(' ')}</p>)}</div>}
  </>;
  const drawnFields = <RecordId.Provider value={id ?? ''}>{fieldsPart}</RecordId.Provider>;
  if (page) {
    const crumb = id === null ? t('form.create') : view ? null : t('form.edit');
    return <section data-lk="form" data-view={view || undefined} data-layout="page" aria-labelledby="form-title" className={size + ' mx-auto w-full'}>
      <header data-lk="title" className="mb-6">
        <nav aria-label={t('form.breadcrumb')} data-lk="breadcrumb" className="muted mb-2 flex flex-wrap items-center gap-1.5 text-sm">
          <a href={'#/' + resource.name} className="hover:underline">{resource.label}</a>
          {id !== null && <><Icon name="right" className="size-3.5 rtl:rotate-180" />{view || !show ? <span aria-current={view ? 'page' : undefined}>{name || '…'}</span> : <a href="" className="hover:underline" onClick={(e) => { e.preventDefault(); show(); }}>{name || '…'}</a>}</>}
          {crumb && <><Icon name="right" className="size-3.5 rtl:rotate-180" /><span aria-current="page">{crumb}</span></>}
        </nav>
        <div className="flex flex-wrap items-center gap-3">
          <h1 id="form-title" className="mr-auto text-2xl font-semibold tracking-[-0.025em] break-words">{heading}</h1>
          {values && <div data-lk="page-actions" className="flex flex-wrap items-center gap-2">
            {!view && show && <button type="button" data-lk="view" className="btn flex items-center gap-2" onClick={show}><Icon name="eye" className="size-4" />{t('table.view')}</button>}
            {run && actions.map((a) => <button key={a.name} type="button" data-lk={'action-' + a.name} title={a.iconOnly ? a.label : undefined} aria-label={a.iconOnly ? a.label : undefined} className={'btn flex items-center gap-2' + tone(a.color, a.danger)} onClick={() => run(a.name)}>{a.icon && <Icon name={a.icon} className="size-4" />}{!a.iconOnly && a.label}</button>)}
            {view && editable && edit && <button type="button" data-lk="edit" className="btn primary flex items-center gap-2" onClick={edit}><Icon name="edit" className="size-4" />{t('table.edit')}</button>}
          </div>}
        </div>
      </header>
      <form onSubmit={submit} noValidate className="space-y-6">
        {notes}
        {!values && !problem && wait && <Loading kind="form" />}
        {values && (loose ? <div className="surface border p-6">{drawnFields}</div> : drawnFields)}
        {!view && <div data-lk="form-buttons" className="flex flex-wrap items-center gap-3">
          <button data-lk="save" className="btn primary" disabled={busy || !values}>{id === null ? t('form.create') : t('form.saveChanges')}</button>
          {id === null && saved && <button data-lk="save-another" className="btn" disabled={busy || !values} onClick={() => { again.current = true; }}>{t('form.createAnother')}</button>}
          <button type="button" data-lk="cancel" className="btn" onClick={() => void leave()}>{t('form.cancel')}</button>
        </div>}
      </form>
    </section>;
  }
  return (
    <dialog data-lk="form" data-view={view || undefined} ref={dialog} onClose={() => close(false)} onCancel={(e) => { e.preventDefault(); void leave(); }} aria-labelledby="form-title" data-layout={layout} className={(layout === 'drawer' ? 'my-0 mr-0 ml-auto h-dvh max-h-none ' : 'm-auto ') + size + ' w-full surface p-6 backdrop:bg-black/50'}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <h2 id="form-title" data-lk="title" className="text-lg font-semibold tracking-[-0.02em]">{heading}</h2>
        {notes}
        {!values && !problem && wait && <Loading kind="form" />}
        {drawnFields}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" data-lk="cancel" className="btn" onClick={() => void leave()}>{view ? t('form.close') : t('form.cancel')}</button>
          {view && editable && edit && <button type="button" data-lk="edit" className="btn primary" onClick={edit}>{t('table.edit')}</button>}
          {!view && id === null && saved && <button data-lk="save-another" className="btn" disabled={busy || !values} onClick={() => { again.current = true; }}>{t('form.createAnother')}</button>}
          {!view && <button data-lk="save" className="btn primary" disabled={busy || !values}>{id === null ? t('form.create') : t('form.saveChanges')}</button>}
        </div>
      </form>
    </dialog>
  );
}
