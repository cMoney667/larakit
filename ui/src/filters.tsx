import { useEffect, useRef, useState, type ReactNode } from 'react';
import { list, type Choice, type Field, type Resource } from './api';
import { shown } from './cell';
import { useT } from './i18n';
import { Icon } from './icons';
import { DatePicker } from './picker';
import { FieldSelect, Labels } from './select';

export type Chosen = Record<string, string[]>;

/** What the filters are when the table opens. */
export const start = (filters: Field[] = []): Chosen => Object.fromEntries(filters.filter((f) => f.default !== undefined).map((f) => [f.key, list(f.default)]));

/** Adds the chosen filters to a query. */
export function ask(q: URLSearchParams, chosen: Chosen) {
  for (const [name, values] of Object.entries(chosen)) for (const v of values) q.append('filter.' + name, v);
}

const on = (values?: string[]) => !!values?.some((v) => v !== '');
export const count = (chosen: Chosen) => Object.values(chosen).filter(on).length;

type Props = { resource: Resource; chosen: Chosen; onChange: (chosen: Chosen) => void };

function Control({ resource, field: f, chosen, onChange }: Props & { field: Field }) {
  const t = useT();
  const id = 'filter-' + f.key, values = chosen[f.key] ?? [];
  const set = (v: string[]) => { const { [f.key]: _, ...rest } = chosen; onChange(on(v) ? { ...rest, [f.key]: v } : rest); };
  if (f.type === 'toggle') return <label className="flex cursor-pointer items-center gap-2 text-sm font-medium"><input type="checkbox" id={id} className="check" checked={on(values)} onChange={(e) => set(e.target.checked ? ['on'] : [])} />{f.label}</label>;
  if (f.type === 'dates') return <fieldset><legend className="mb-1 text-sm font-medium">{f.label}</legend><div className="grid grid-cols-2 gap-2">
    {[t('filters.from'), t('filters.until')].map((name, i) => <div key={i} className="text-xs"><span className="mb-1 block">{name}</span><DatePicker label={`${f.label}: ${name.toLocaleLowerCase()}`} placeholder={name} className="text-sm" value={values[i] ?? ''} min={i ? values[0] || undefined : undefined} max={i ? undefined : values[1] || undefined}
      onChange={(v) => set(i ? [values[0] ?? '', v] : [v, values[1] ?? ''])} /></div>)}
  </div></fieldset>;
  return <div><label htmlFor={id} className="mb-1 block text-sm font-medium">{f.label}</label>
    <FieldSelect id={id} url={`/${resource.name}/filters/${f.key}`} options={f.options} settings={{ placeholder: t('form.all'), ...f.select }} value={values} invalid={false} onKnown={() => {}} onChange={set} /></div>;
}

type MenuProps = { name: string; label: ReactNode; children: ReactNode; title?: string; button?: string; width?: number; pad?: string; onOpen?: () => void };

/** A button that opens a panel below itself, or above when there is more room. */
export function Menu({ name, label, children, title, button: look = 'btn', width: wanted = 340, pad = 'p-4', onOpen }: MenuProps) {
  const button = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const place = () => {
    const at = button.current?.getBoundingClientRect();
    if (!at || !panel.current) return;
    const width = Math.min(wanted, innerWidth - 32), below = innerHeight - at.bottom, up = below < 300 && at.top > below;
    const left = at.left < innerWidth / 3 ? at.left : at.right - width;
    Object.assign(panel.current.style, { top: up ? 'auto' : at.bottom + 6 + 'px', bottom: up ? innerHeight - at.top + 6 + 'px' : 'auto', left: Math.max(16, Math.min(left, innerWidth - width - 16)) + 'px', width: width + 'px', maxHeight: Math.max(160, (up ? at.top : below) - 22) + 'px' });
  };
  // It moves with its button. Closing it would take it away when a phone's keyboard opens.
  useEffect(() => {
    if (!open) return;
    const move = (e: Event) => { if (!(e.target instanceof Node && panel.current?.contains(e.target))) place(); };
    const seen = new ResizeObserver(place), shut = () => panel.current?.hidePopover();
    if (button.current) seen.observe(button.current);
    addEventListener('scroll', move, true); addEventListener('resize', place); addEventListener('hashchange', shut);
    return () => { seen.disconnect(); removeEventListener('scroll', move, true); removeEventListener('resize', place); removeEventListener('hashchange', shut); };
  }, [open]);
  return <>
    <button ref={button} type="button" data-lk={name} className={look} title={title} aria-label={title} aria-expanded={open} aria-controls={'menu-' + name} popoverTarget={'menu-' + name}>{label}</button>
    <div ref={panel} id={'menu-' + name} popover="auto" data-lk={name + '-menu'} className={'surface menu border shadow-lg ' + pad} onToggle={(e) => {
      // A popover inside, such as a calendar, says it opened or closed too.
      if (e.target !== e.currentTarget) return;
      setOpen(e.newState === 'open');
      if (e.newState === 'open') onOpen?.();
      // What had the focus is gone with the panel.
      if (e.newState === 'closed' && (document.activeElement === document.body || panel.current?.contains(document.activeElement))) button.current?.focus();
    }} onBeforeToggle={(e) => { if (e.newState === 'open') place(); }}>{open && children}</div>
  </>;
}

export function Filters(props: Props & { words?: boolean }) {
  const t = useT();
  const { resource, chosen, onChange, words } = props, filters = resource.filters ?? [], n = count(chosen);
  if (!filters.length) return null;
  return <Menu name="filters" title={words ? undefined : n ? `${t('table.filters')}, ${t('filters.countOn', { count: n })}` : t('table.filters')} button={words ? 'btn flex items-center gap-2' : 'tool relative'}
    label={words ? <><Icon name="filter" className="size-4" />{t('table.filters')}{n > 0 && <span className="badge px-1.5 text-xs">{n}</span>}</> : <><Icon name="filter" />{n > 0 && <span className="count">{n}</span>}</>}>
    <div className="mb-4 flex items-center"><p className="mr-auto font-semibold">{t('table.filters')}</p><button type="button" data-lk="filters-reset" className="danger text-sm font-medium disabled:opacity-40" disabled={!n} onClick={() => onChange({})}>{t('table.reset')}</button></div>
    <div className="space-y-4">{filters.map((f) => <Control key={f.key} {...props} field={f} />)}</div>
  </Menu>;
}

function Text({ resource, field: f, values }: { resource: Resource; field: Field; values: string[] }) {
  const t = useT();
  if (f.type === 'toggle') return <>{f.label}</>;
  if (f.type === 'dates') return <>{f.label}: {values[0] && t('filters.fromDate', { date: shown(values[0], { format: 'date' }) }) + ' '}{values[1] && t('filters.untilDate', { date: shown(values[1], { format: 'date' }) })}</>;
  return <>{f.label}: <Labels url={`/${resource.name}/filters/${f.key}`} options={f.options as Choice[]} settings={f.select} value={values} /></>;
}

/** The filters that are on, each with a button that removes it. */
export function Chips({ resource, chosen, onChange }: Props) {
  const t = useT();
  const active = (resource.filters ?? []).filter((f) => on(chosen[f.key]));
  if (!active.length) return null;
  return <ul data-lk="filter-chips" aria-label={t('table.activeFilters')} className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
    {active.map((f) => <li key={f.key} className="badge flex items-center gap-1 px-2 py-1 text-xs"><span><Text resource={resource} field={f} values={chosen[f.key]} /></span>
      <button type="button" className="chip-remove px-1" aria-label={t('table.removeFilter', { label: f.label })} onClick={() => { const { [f.key]: _, ...rest } = chosen; onChange(rest); }}>✕</button></li>)}
    {active.length > 1 && <li><button type="button" className="text-xs underline" onClick={() => onChange({})}>{t('table.removeAll')}</button></li>}
  </ul>;
}
