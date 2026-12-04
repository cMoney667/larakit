import { useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { api, ApiError, fail, type Choice, type Field } from './api';
import { FieldView, holds, toForm, toSend, type Vals } from './field';

/** A small form over the form, that adds an option to a select. */
export function NewOption({ url, fields, typed, close }: { url: string; fields: Field[]; typed: string; close: (made?: Choice) => void }) {
  const dialog = useRef<HTMLDialogElement>(null), own = useId();
  // What was searched for is most likely the name of the new option.
  const first = fields.find((f) => f.type === 'text')?.key;
  const [values, setValues] = useState<Vals>(() => Object.fromEntries(fields.map((f) => [f.key, f.key === first && typed ? typed : toForm(f, f.default, () => {})])));
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  // Closing it gives the focus back to the select.
  useLayoutEffect(() => { const d = dialog.current!; d.showModal(); return () => d.close(); }, []);
  const shown = fields.filter((f) => f.type !== 'hidden' && holds(f.visibleWhen, values));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation(); // this is inside the other form for React
    if (busy) return;
    setBusy(true); setErrors({}); setProblem('');
    try {
      const answer = await api<{ option: Choice }>(url, 'POST', Object.fromEntries(fields.map((f) => [f.key, toSend(f, values[f.key])])));
      close(answer.option);
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) setErrors(err.errors); else setProblem(fail(err));
      setBusy(false);
    }
  };
  // An error of a field that is not shown must still be seen.
  const rest = Object.keys(errors).filter((k) => !shown.some((f) => f.key === k));
  return createPortal(
    <dialog data-lk="create-form" ref={dialog} aria-labelledby={own} onClose={(e) => { e.stopPropagation(); close(); }} onCancel={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}
      className="m-auto w-full max-w-sm surface p-6 backdrop:bg-black/50">
      <form onSubmit={submit} noValidate className="space-y-4">
        <h2 id={own} data-lk="title" className="text-lg font-bold">New option</h2>
        {problem && <p role="alert" data-lk="error" className="danger">{problem}</p>}
        {rest.length > 0 && <div role="alert" data-lk="error" className="danger text-sm">{rest.map((k) => <p key={k}>{errors[k].join(' ')}</p>)}</div>}
        {shown.map((f) => <FieldView key={f.key} id={own + f.key} errorId={own + f.key + 'e'} url="" field={f} value={values[f.key]} values={values} errors={errors[f.key]} onKnown={() => {}} set={(v) => setValues((old) => ({ ...old, [f.key]: v }))} />)}
        <div className="flex justify-end gap-2">
          <button type="button" data-lk="cancel" className="btn" onClick={() => close()}>Cancel</button>
          <button data-lk="create" className="btn primary" disabled={busy}>Add</button>
        </div>
      </form>
    </dialog>, document.body);
}
