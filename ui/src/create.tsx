import { useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { api, ApiError, fail, loginOf, type Choice, type Field } from './api';
import { FieldView, holds, toForm, toSend, type Vals } from './field';
import { useT } from './i18n';

/** A small form over the form, that adds an option to a select. */
export function NewOption({ url, fields, typed, close }: { url: string; fields: Field[]; typed: string; close: (made?: Choice) => void }) {
  const t = useT();
  // What was searched for is most likely the name of the new option.
  const first = fields.find((f) => f.type === 'text')?.key;
  return <Ask url={url} fields={fields} title={t('form.newOption')} button={t('form.add')} start={first && typed ? { [first]: typed } : {}} close={(answer) => close((answer as { option?: Choice } | undefined)?.option)} />;
}

/** A form in a dialog that posts what was typed to `url`, such as an action's. */
export function Ask({ url, fields, title, button, danger, start = {}, close }: { url: string; fields: Field[]; title: string; button: string; danger?: boolean; start?: Vals; close: (answer?: unknown) => void }) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null), own = useId();
  const [values, setValues] = useState<Vals>(() => Object.fromEntries(fields.map((f) => [f.key, start[f.key] ?? toForm(f, f.default, () => {})])));
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [problem, setProblem] = useState('');
  const [login, setLogin] = useState('');
  const [busy, setBusy] = useState(false);
  // Closing it gives the focus back to the select.
  useLayoutEffect(() => { const d = dialog.current!; d.showModal(); return () => d.close(); }, []);
  const shown = fields.filter((f) => f.type !== 'hidden' && holds(f.visibleWhen, values));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation(); // this is inside the other form for React
    if (busy) return;
    setBusy(true); setErrors({}); setProblem(''); setLogin('');
    try {
      close(await api<unknown>(url, 'POST', Object.fromEntries(fields.map((f) => [f.key, toSend(f, values[f.key])]))));
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) setErrors(err.errors); else { setProblem(fail(err)); setLogin(loginOf(err)); }
      setBusy(false);
    }
  };
  // An error of a field that is not shown must still be seen.
  const rest = Object.keys(errors).filter((k) => !shown.some((f) => f.key === k));
  return createPortal(
    <dialog data-lk="create-form" ref={dialog} aria-labelledby={own} onClose={(e) => { e.stopPropagation(); close(); }} onCancel={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}
      className="m-auto w-full max-w-md surface p-6 backdrop:bg-black/50">
      <form onSubmit={submit} noValidate className="space-y-4">
        <h2 id={own} data-lk="title" className="text-lg font-bold">{title}</h2>
        {problem && login && <p role="alert" data-lk="signed-out" className="sign-in px-3 py-2 text-sm">{problem} <a href={login} target="_blank" rel="noopener" className="font-semibold underline">{t('page.signIn')}</a></p>}
        {problem && !login && <p role="alert" data-lk="error" className="danger">{problem}</p>}
        {rest.length > 0 && <div role="alert" data-lk="error" className="danger text-sm">{rest.map((k) => <p key={k}>{errors[k].join(' ')}</p>)}</div>}
        {shown.map((f) => <FieldView key={f.key} id={own + f.key} errorId={own + f.key + 'e'} url="" field={f} value={values[f.key]} values={values} errors={errors[f.key]} onKnown={() => {}} set={(v) => setValues((old) => ({ ...old, [f.key]: v }))} />)}
        <div className="flex justify-end gap-2">
          <button type="button" data-lk="cancel" className="btn" onClick={() => close()}>{t('form.cancel')}</button>
          <button data-lk="create" className={'btn ' + (danger ? 'primary-danger' : 'primary')} disabled={busy}>{button}</button>
        </div>
      </form>
    </dialog>, document.body);
}
