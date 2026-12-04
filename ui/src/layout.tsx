import { useEffect, useId, useState, type CSSProperties, type ReactNode } from 'react';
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

function Box({ group: g, ...all }: All & { group: Group }) {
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
  if (g.collapsible) return <details data-lk="section" className={'section surface border ' + pad} open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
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
