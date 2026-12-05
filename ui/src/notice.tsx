import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useT } from './i18n';
import { Icon } from './icons';

type Toast = { id: number; text: string; bad: boolean };
type Question = { text: string; button: string; danger: boolean; detail?: ReactNode; answer: (yes: boolean) => void };
let next = 1, show: (t: Toast) => void = () => {}, put: (q: Question) => void = () => {};

/** Tells the visitor something for a few seconds. */
export const say = (text: string) => { if (text) show({ id: next++, text, bad: false }); };
export const complain = (text: string) => show({ id: next++, text, bad: true });
/** Asks before something happens. The detail, if any, says more under the question. */
export const sure = (text: string, button: string, danger: boolean, detail?: ReactNode) => new Promise<boolean>((answer) => put({ text, button, danger, detail, answer }));

function Line({ toast, close }: { toast: Toast; close: () => void }) {
  const t = useT();
  const [held, hold] = useState(false);
  useEffect(() => {
    if (held) return;
    const t = setTimeout(close, toast.bad ? 10000 : 5000);
    return () => clearTimeout(t);
  }, [held]);
  return <div data-lk="notice" data-bad={toast.bad || undefined} className="surface toast flex items-start gap-3 border p-4 text-sm shadow-lg" onMouseEnter={() => hold(true)} onMouseLeave={() => hold(false)} onFocus={() => hold(true)} onBlur={() => hold(false)}>
    <Icon name={toast.bad ? 'warning' : 'check'} className={'size-5 ' + (toast.bad ? 'tone-text-danger' : 'tone-text-success')} />
    <p className="min-w-0 flex-1 font-medium break-words">{toast.text}</p>
    <button type="button" className="icon-btn -m-1" aria-label={t('form.closeMessage')} onClick={close}><Icon name="x" className="size-4" /></button>
  </div>;
}

function Ask({ q, done }: { q: Question; done: () => void }) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null), yes = useRef(false);
  useEffect(() => dialog.current?.showModal(), []);
  return <dialog ref={dialog} data-lk="confirm" aria-labelledby="confirm-text" aria-describedby={q.detail ? 'confirm-detail' : undefined} className="surface m-auto w-full max-w-md border p-6 text-center shadow-lg backdrop:bg-black/50" onClose={() => { q.answer(yes.current); done(); }}>
    <span className={'mx-auto mb-4 grid size-12 place-items-center rounded-full ' + (q.danger ? 'tone-danger' : 'tone-info')}><Icon name={q.danger ? 'warning' : 'help'} className="size-6" /></span>
    <p id="confirm-text" className="mb-6 text-lg font-semibold break-words">{q.text}</p>
    {q.detail && <div id="confirm-detail" data-lk="confirm-detail" className="-mt-2 mb-6 max-h-72 overflow-y-auto text-start text-sm">{q.detail}</div>}
    <div className="grid grid-cols-2 gap-3">
      <button type="button" data-lk="confirm-no" className="btn" onClick={() => dialog.current?.close()}>{t('form.cancel')}</button>
      <button type="button" data-lk="confirm-yes" className={'btn ' + (q.danger ? 'primary-danger' : 'primary')} onClick={() => { yes.current = true; dialog.current?.close(); }}>{q.button}</button>
    </div>
  </dialog>;
}

/** Where messages and questions appear. */
export function Notices() {
  const [toasts, set] = useState<Toast[]>([]), [asked, setAsked] = useState<Question[]>([]);
  useEffect(() => {
    show = (t) => set((all) => [...all, t].slice(-4));
    put = (q) => setAsked((all) => [...all, q]);
  }, []);
  const draw = (bad: boolean) => toasts.filter((t) => t.bad === bad).map((t) => <Line key={t.id} toast={t} close={() => set((all) => all.filter((x) => x.id !== t.id))} />);
  return <>
    <div className="pointer-events-none fixed inset-x-4 top-20 z-50 flex flex-col gap-3 *:space-y-3 sm:left-auto sm:w-96 *:pointer-events-auto"><div role="alert">{draw(true)}</div><div role="status">{draw(false)}</div></div>
    {asked[0] && <Ask key={asked[0].text} q={asked[0]} done={() => setAsked((all) => all.slice(1))} />}
  </>;
}
