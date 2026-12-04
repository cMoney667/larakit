import { useEffect, useId, useState, type FormEvent } from 'react';
import { api, ApiError, fail, loginOf, type Field } from './api';
import { FieldView, holds, toForm, toSend, type Vals } from './field';
import { say } from './notice';

/** The form of a page of the panel, such as its settings, with a Save button. */
export function PageForm({ page, fields, canSave }: { page: string; fields: Field[]; canSave: boolean }) {
  const own = useId(), url = `/${page}/form`;
  const [values, setValues] = useState<Vals>();
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [problem, setProblem] = useState('');
  const [login, setLogin] = useState('');
  const [busy, setBusy] = useState(false);
  const read = () => api<{ values: Record<string, unknown> }>(url)
    .then((d) => setValues(Object.fromEntries(fields.map((f) => [f.key, toForm(f, d.values?.[f.key] ?? f.default, () => {})]))))
    .catch((e) => { setProblem(fail(e)); setLogin(loginOf(e)); });
  useEffect(() => { read(); }, [url]);
  if (!values) return problem ? <p role="alert" data-lk="error" className="danger">{problem}</p> : <p role="status" className="muted">Loading…</p>;
  const shown = fields.filter((f) => f.type !== 'hidden' && holds(f.visibleWhen, values));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !canSave) return;
    setBusy(true); setErrors({}); setProblem(''); setLogin('');
    try {
      const done = await api<{ message?: string }>(url, 'POST', Object.fromEntries(fields.map((f) => [f.key, toSend(f, values[f.key])])));
      say(done.message ?? 'Saved.');
      await read();
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) setErrors(err.errors); else { setProblem(fail(err)); setLogin(loginOf(err)); }
    }
    setBusy(false);
  };
  // An error of a field that is not shown must still be seen.
  const rest = Object.keys(errors).filter((k) => !shown.some((f) => f.key === k));
  return <form data-lk="page-form" onSubmit={submit} noValidate className="card max-w-2xl space-y-4 p-6">
    {problem && login && <p role="alert" data-lk="signed-out" className="sign-in px-3 py-2 text-sm">{problem} <a href={login} target="_blank" rel="noopener" className="font-semibold underline">Sign in</a></p>}
    {problem && !login && <p role="alert" data-lk="error" className="danger">{problem}</p>}
    {rest.length > 0 && <div role="alert" data-lk="error" className="danger text-sm">{rest.map((k) => <p key={k}>{errors[k].join(' ')}</p>)}</div>}
    {shown.map((f) => <FieldView key={f.key} id={own + f.key} errorId={own + f.key + 'e'} url="" field={f} value={values[f.key]} values={values} errors={errors[f.key]} disabled={!canSave} onKnown={() => {}} set={(v) => setValues((old) => ({ ...old, [f.key]: v }))} />)}
    {canSave && <div className="flex justify-end"><button data-lk="save" className="btn primary" disabled={busy}>Save</button></div>}
  </form>;
}
