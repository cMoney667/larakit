import { useEffect, useState } from 'react';
import { text, type Look, type Resource } from './api';
import { column, Guard } from './plugins';

const day = /^\d{4}-\d{2}-\d{2}$/;
const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [['year', 31557600], ['month', 2629800], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];

function since(at: number) {
  const s = (at - Date.now()) / 1000, [unit, size] = STEPS.find(([, n]) => Math.abs(s) >= n) ?? ['second', 1];
  return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(Math.round(s / size), unit);
}

/** The value as a person reads it. One that does not fit its format is shown as it is. */
/** The class that colors a button's icon and text. */
export const tone = (color?: string, danger?: boolean) => (color ? ' tone-text-' + color : danger ? ' danger' : '');

export function shown(value: unknown, look: Look = {}): string {
  const raw = text(value);
  if (raw === '') return '';
  const wrap = (s: string) => (look.prefix ?? '') + s + (look.suffix ?? '');
  try {
    if (look.format === 'number' || look.format === 'money') {
      let n = Number(raw);
      if (Number.isNaN(n)) return wrap(raw);
      // An amount in cents is divided by what the currency has: 100 for EUR, 1 for JPY, 1000 for KWD.
      if (look.format === 'money' && look.cents) n /= 10 ** (new Intl.NumberFormat('en', { style: 'currency', currency: look.currency }).resolvedOptions().maximumFractionDigits ?? 2);
      return wrap(look.format === 'money' ? n.toLocaleString(undefined, { style: 'currency', currency: look.currency })
        : n.toLocaleString(undefined, { minimumFractionDigits: look.decimals ?? 0, maximumFractionDigits: look.decimals ?? 0 }));
    }
    if (look.format) {
      const at = new Date(raw);
      if (Number.isNaN(at.getTime())) return wrap(raw);
      if (look.format === 'since') return wrap(since(at.getTime()));
      // A day without a time is the same day everywhere.
      const utc = day.test(raw), zone = utc ? { timeZone: 'UTC' } : {};
      // This year's dates leave the year out, as people write them.
      const year = (utc ? at.getUTCFullYear() : at.getFullYear()) === new Date().getFullYear() ? {} : { year: 'numeric' as const };
      return wrap(at.toLocaleString(undefined, { ...zone, ...(look.format !== 'time' ? { ...year, month: 'short' as const, day: 'numeric' as const } : {}),
        ...(look.format !== 'date' ? { hour: 'numeric' as const, minute: '2-digit' as const } : {}) }));
    }
  } catch { return wrap(raw); }
  return wrap(raw);
}

const Mark = ({ d, className }: { d: string; className: string }) => <svg className={'inline size-5 ' + className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

function Copy({ value, children }: { value: string; children: React.ReactNode }) {
  const [done, setDone] = useState('');
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(''), 1500);
    return () => clearTimeout(t);
  }, [done]);
  return <button type="button" data-lk="copy" className="copy" title="Copy" onClick={() => {
    // The browser may refuse, or have no clipboard outside https.
    Promise.resolve().then(() => navigator.clipboard.writeText(value)).then(() => setDone('Copied'), () => setDone('Could not copy'));
  }}>{children}<span role="status" className="muted ml-2 text-xs">{done}</span></button>;
}

function Inner({ type, value, look }: { type: string; value: unknown; look: Look }) {
  if (type === 'boolean') {
    const on = value === true || value === 1 || value === '1' || value === 'true';
    return <><Mark d={on ? 'M3.5 8.5l3 3 6-7' : 'M4.5 4.5l7 7m0-7l-7 7'} className={on ? 'tone-text-success' : 'tone-text-danger'} /><span className="sr-only">{on ? 'Yes' : 'No'}</span></>;
  }
  if (type === 'image') {
    const size = look.size ?? 40;
    return <img src={text(value)} alt="" loading="lazy" style={{ height: size, width: look.round ? size : undefined }} className={'picture max-w-none object-cover ' + (look.round ? 'rounded-full' : '')} />;
  }
  if (type === 'color') return <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="swatch size-5 border" style={{ backgroundColor: text(value) }} />{text(value)}</span>;
  const whole = look.labels?.[text(value)] ?? shown(value, look), cut = look.limit && [...whole].length > look.limit ? [...whole].slice(0, look.limit).join('') + '…' : whole;
  const tone = look.colors?.[text(value)];
  const title = look.tooltip ?? (cut !== whole ? whole : undefined);
  return type === 'badge' ? <span data-lk="badge" data-value={text(value)} title={title} className={'badge px-2 py-1 text-xs whitespace-nowrap ' + (tone ? 'tone-' + tone : '')}>{cut}</span> : <span title={title}>{cut}</span>;
}

type Shown = { key: string; type: string; props?: Record<string, unknown> | null; look?: Look };

export function Cell({ column: c, row }: { column: Shown; row: Record<string, unknown> }) {
  const value = row[c.key], look = c.look ?? {}, Part = column(c.type);
  const none = value === null || value === undefined || value === '';
  let main = Part ? <Guard fallback={text(value)}><Part value={value} row={row} props={c.props ?? {}} /></Guard>
    : none && c.type !== 'boolean' ? (look.placeholder ? <span data-lk="placeholder" className="muted">{look.placeholder}</span> : <></>)
    : <Inner type={c.type} value={value} look={look} />;
  if (look.copyable && !none) main = <Copy value={text(value)}>{main}</Copy>;
  const below = look.description ? text(row[c.key + ':description']) : '';
  return below ? <>{main}<span data-lk="description" className="muted block text-xs">{below}</span></> : main;
}

/** A badge shows what the form's options call a value, such as Pending for pending. */
export function withLabels<C extends { key: string; type: string; look?: Look }>(resource: Resource, c: C): C {
  if (c.type !== 'badge' || c.look?.labels) return c;
  const options = [...resource.fields, ...(resource.filters ?? [])].find((f) => f.key === c.key && f.options?.length)?.options;
  return options ? { ...c, look: { ...c.look, labels: Object.fromEntries(options.map((o) => [String(o.value), o.label])) } } : c;
}

