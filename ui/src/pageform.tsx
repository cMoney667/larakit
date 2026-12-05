import { useEffect, useId, useState, type FormEvent } from 'react';
import { api, ApiError, fail, loginOf, type Field, type Place } from './api';
import { FieldView, holds, toForm, toSend, type Vals } from './field';
import { useT } from './i18n';
import { Fields } from './layout';
import { Loading, useDelayed } from './loading';
import { say } from './notice';

/** The form of a page of the panel, such as its settings, with a Save button. */
export function PageForm({ page, fields, items, columns = 1, canSave }: { page: string; fields: Field[]; items?: Place[]; columns?: number; canSave: boolean }) {
  const t = useT();
  const own = useId(), url = `/${page}/form`;
  const [values, setValues] = useState<Vals>();
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [problem, setProblem] = useState('');
  const [login, setLogin] = useState('');
  const [busy, setBusy] = useState(false);
  const showSkeleton = useDelayed(!values && !problem);
  const read = () => api<{ values: Record<string, unknown> }>(url)
    .then((d) => setValues(Object.fromEntries(fields.map((f) => [f.key, toForm(f, d.values?.[f.key] ?? f.default, () => {})]))))
    .catch((e) => { setProblem(fail(e)); setLogin(loginOf(e)); });
  useEffect(() => { read(); }, [url]);
  if (!values) return problem ? <p role="alert" data-lk="error" className="danger">{problem}</p> : showSkeleton ? <Loading kind="form" /> : null;
  const shown = fields.filter((f) => f.type !== 'hidden' && !f.hiddenOn?.includes('edit') && holds(f.visibleWhen, values));
  const places = (list: Place[]): Place[] => list.flatMap((p): Place[] => {
    if ('field' in p) return shown.some((f) => f.key === p.field) ? [p] : [];
    const sub = places(p.items).filter((x) => holds(p.visibleWhen, values) || 'items' in x);
    return sub.length ? [{ ...p, items: sub }] : [];
  });
  const tree = items?.length ? places(items) : undefined;
  const hasGroups = !!tree?.some((p) => 'items' in p);
  const containerClass = hasGroups || columns > 1 ? 'max-w-5xl' : 'max-w-2xl';
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !canSave) return;
    setBusy(true); setErrors({}); setProblem(''); setLogin('');
    try {
      const done = await api<{ message?: string }>(url, 'POST', Object.fromEntries(fields.map((f) => [f.key, toSend(f, values[f.key])])));
      say(done.message ?? t('form.saved'));
      await read();
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) setErrors(err.errors); else { setProblem(fail(err)); setLogin(loginOf(err)); }
    }
    setBusy(false);
  };
  // An error of a field that is not shown must still be seen.
  const rest = Object.keys(errors).filter((k) => !shown.some((f) => f.key === k));
  const drawField = ({ name }: { name: string }) => {
    const f = shown.find((x) => x.key === name);
    if (!f) return null;
    return <FieldView id={own + f.key} errorId={own + f.key + 'e'} url="" field={f} value={values[f.key]} values={values} errors={errors[f.key]} disabled={!canSave || !!f.disabledOn?.includes('edit')} onKnown={() => {}} set={(v) => setValues((old) => ({ ...old, [f.key]: v }))} />;
  };
  const alerts = <>
    {problem && login && <p role="alert" data-lk="signed-out" className="sign-in px-3 py-2 text-sm">{problem} <a href={login} target="_blank" rel="noopener" className="font-semibold underline">{t('page.signIn')}</a></p>}
    {problem && !login && <p role="alert" data-lk="error" className="danger">{problem}</p>}
    {rest.length > 0 && <div role="alert" data-lk="error" className="danger text-sm">{rest.map((k) => <p key={k}>{errors[k].join(' ')}</p>)}</div>}
  </>;
  if (hasGroups && tree) {
    const loose = tree.some((p) => 'field' in p);
    const body = <Fields resource={page} id={null} fields={shown.map(({ key, label, type }) => ({ key, label, type }))} Field={drawField}
      layout={{ columns, items: tree, spans: Object.fromEntries(shown.map((f) => [f.key, f.look?.span ?? 1])), wrong: Object.keys(errors) }} />;
    return <form data-lk="page-form" onSubmit={submit} noValidate className={containerClass + ' space-y-6'}>
      {alerts}
      {loose ? <div className="surface border p-6">{body}</div> : body}
      {canSave && <div className="flex justify-end"><button data-lk="save" className="btn primary" disabled={busy}>{t('form.save')}</button></div>}
    </form>;
  }
  return <form data-lk="page-form" onSubmit={submit} noValidate className={'card ' + containerClass + ' space-y-4 p-6'}>
    {alerts}
    {shown.map((f) => <FieldView key={f.key} id={own + f.key} errorId={own + f.key + 'e'} url="" field={f} value={values[f.key]} values={values} errors={errors[f.key]} disabled={!canSave || !!f.disabledOn?.includes('edit')} onKnown={() => {}} set={(v) => setValues((old) => ({ ...old, [f.key]: v }))} />)}
    {canSave && <div className="flex justify-end"><button data-lk="save" className="btn primary" disabled={busy}>{t('form.save')}</button></div>}
  </form>;
}
