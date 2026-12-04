import { useEffect, useId, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import type { Group, Place } from './api';
import type { Parts } from './plugins';

type All = { columns: number; spans: Record<string, number>; wrong: string[]; Field: Parts['form']['Field'] };
const keys = (list: Place[]): string[] => list.flatMap((p) => ('field' in p ? [p.field] : keys(p.items)));
const cell = (span: number, columns: number): CSSProperties => ({ '--span': span === 1 ? 'auto' : span < 0 ? '1 / -1' : `span ${Math.min(span, columns)}` } as CSSProperties);

function Items({ items, columns, ...all }: All & { items: Place[] }) {
  return <div className="form-grid" style={{ '--cols': columns } as CSSProperties}>
    {items.map((p, i) => 'field' in p ? <div key={p.field} className="min-w-0" style={cell(all.spans[p.field] ?? 1, columns)}><all.Field name={p.field} /></div>
      : <div key={keys(p.items)[0] + i} className="min-w-0" style={cell(p.span ?? -1, columns)}><Box {...all} columns={columns} group={p} /></div>)}
  </div>;
}

/** One tab at a time. A tab with an error opens, so the error is seen. */
function Tabs({ group: g, ...all }: All & { group: Group }) {
  const id = useId(), tabs = g.items.filter((p): p is Group => 'items' in p);
  const [open, setOpen] = useState(0);
  const wrong = tabs.findIndex((t) => keys(t.items).some((k) => all.wrong.includes(k)));
  useEffect(() => { if (wrong >= 0 && !keys(tabs[open]?.items ?? []).some((k) => all.wrong.includes(k))) setOpen(wrong); }, [all.wrong.join()]);
  const now = Math.min(open, tabs.length - 1);
  const move = (e: KeyboardEvent, i: number) => {
    const to = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault(); setOpen(to);
    document.getElementById(id + 't' + to)?.focus();
  };
  return <div data-lk="tabs">
    <div role="tablist" className="tabs mb-4 flex gap-1 overflow-x-auto border-b">
      {tabs.map((t, i) => <button key={i} type="button" role="tab" id={id + 't' + i} data-lk="tab" aria-selected={i === now} aria-controls={id + 'p' + i} tabIndex={i === now ? 0 : -1}
        className="tab -mb-px border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap" onClick={() => setOpen(i)} onKeyDown={(e) => move(e, i)}>
        {t.heading}{keys(t.items).some((k) => all.wrong.includes(k)) && <span className="danger ml-1.5" aria-label="has errors">●</span>}</button>)}
    </div>
    {tabs.map((t, i) => <div key={i} role="tabpanel" id={id + 'p' + i} aria-labelledby={id + 't' + i} hidden={i !== now}><Items {...all} columns={t.columns ?? 1} items={t.items} /></div>)}
  </div>;
}

function Box({ group: g, ...all }: All & { group: Group }) {
  if (g.type === 'tabs') return <Tabs group={g} {...all} />;
  return <Card group={g} {...all} />;
}

function Card({ group: g, ...all }: All & { group: Group }) {
  const id = useId();
  const [open, setOpen] = useState(!g.collapsed);
  const own = keys(g.items), wrong = own.some((k) => all.wrong.includes(k));
  // An error in a closed section would not be seen.
  useEffect(() => { if (wrong) setOpen(true); }, [wrong, all.wrong.join()]);
  const inner = <Items {...all} columns={g.columns ?? 1} items={g.items} />;
  if (g.type === 'grid') return inner;
  if (g.type === 'fieldset') return <fieldset data-lk="fieldset" className="surface min-w-0 border p-4"><legend className="px-1 text-sm font-medium">{g.heading}</legend>{inner}</fieldset>;
  const head: ReactNode = <><h3 id={id} data-lk="heading" className="font-semibold">{g.heading}</h3>{g.description && <p className="muted text-sm">{g.description}</p>}</>;
  const pad = g.compact ? 'p-3' : 'p-4';
  if (g.collapsible) return <details data-lk="section" className={'section surface border ' + pad} open={open} onToggle={(e) => { if (e.target === e.currentTarget) setOpen(e.currentTarget.open); }}>
    <summary className="flex items-center gap-3"><span className="min-w-0 flex-1">{head}</span><svg className="arrow muted size-4 shrink-0 transition-[rotate] motion-reduce:transition-none" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true"><path d="M4 6.5l4 4 4-4" /></svg></summary>
    <div className={g.compact ? 'mt-3' : 'mt-4'}>{inner}</div>
  </details>;
  return <section data-lk="section" aria-labelledby={id} className={(g.aside ? 'aside ' : 'surface border ' + pad)}>
    <div className={g.aside ? '' : g.compact ? 'mb-3' : 'mb-4'}>{head}</div>
    {g.aside ? <div className={'surface min-w-0 border ' + pad}>{inner}</div> : inner}
  </section>;
}

/** The fields of a form where the server puts them. */
export const Fields = ({ layout, Field }: Parts['form']) => <Items columns={layout.columns} spans={layout.spans} wrong={layout.wrong} items={layout.items} Field={Field} />;
