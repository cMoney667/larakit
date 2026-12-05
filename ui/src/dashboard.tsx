import { createContext, useContext, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Cell } from './cell';
import { intlLocale, t as translate, useT } from './i18n';
import { Icon } from './icons';
import { Loading, useDelayed } from './loading';
import { href as record } from './search';
import { Guard, Slot, widget as component, type Parts } from './plugins';
import { DateFilter, query, useDates } from './dates';
import { tone } from './cell';
import { useActions } from './table';
import { PageForm } from './pageform';
import { api, text, fail, type Chart, type ListData, type MenuPage, type Panel, type Point, type Series, type Stat, type Widget } from './api';

const full = (n: number) => n.toLocaleString(intlLocale(), { maximumFractionDigits: 2 });
const short = (n: number) => (Math.abs(n) < 10000 ? full(n) : n.toLocaleString(intlLocale(), { notation: 'compact', maximumFractionDigits: 1 }));

/** Where a widget links to: a full web address as it is, or an address in the panel. */
export const to = (href: string) => (/^(https?:|mailto:|\/|#)/i.test(href) ? href : '#/' + href);

const PanelContext = createContext<Panel | null>(null);
const QueryContext = createContext('');
/** Where the widgets load from: the dashboard's, or a page's. */
const BaseContext = createContext('/dashboard/');

function WidgetBox({ name }: { name: string }) {
  const panel = useContext(PanelContext), widget = panel?.dashboard.find((w) => w.name === name);
  return panel && widget ? <Box widget={widget} panel={panel} /> : null;
}

function Widgets({ widgets, Widget }: Parts['dashboard']) {
  return <div data-lk="dashboard" className="grid gap-4 lg:grid-cols-2">{widgets.map((w) => <Widget key={w.name} name={w.name} />)}</div>;
}

export function Dashboard({ panel }: { panel: Panel }) {
  const t = useT();
  const [choice, choose] = useDates(panel.dates);
  const widgets = panel.dashboard.map(({ name, label, type, wide }) => ({ name, label, type, wide }));
  return (
    <PanelContext value={panel}><QueryContext value={panel.dates ? query(choice) : ''}>
      <div data-lk="toolbar" className="mb-6 flex flex-wrap items-center gap-3">
        <h1 data-lk="title" className="mr-auto text-2xl font-semibold tracking-[-0.025em]">{t('nav.dashboard')}</h1>
        {panel.dates > 0 && <DateFilter days={panel.dates} choice={choice} onChange={choose} />}
      </div>
      <Slot part="dashboard" own={Widgets} props={{ widgets, Widget: WidgetBox }} />
    </QueryContext></PanelContext>
  );
}

/** A page of the panel, or of a record when `at` is where it is asked, such as `posts/7/pages/history`. */
export function PanelPage({ page, panel, at = page.name ?? '', back }: { page: MenuPage; panel: Panel; at?: string; back?: { href: string; label: string } }) {
  const [round, setRound] = useState(0);
  // After an action, the widgets load again, as they may show what it changed.
  const [run, asked] = useActions({ name: at, headerActions: page.actions }, () => setRound((n) => n + 1));
  return (
    <PanelContext value={panel}><BaseContext value={`/${at}/widgets/`}>
      {back && <a data-lk="back" href={back.href} className="muted mb-3 inline-flex items-center gap-1 text-sm hover:underline"><Icon name="left" className="size-4 rtl:rotate-180" />{back.label}</a>}
      <div data-lk="toolbar" className="mb-6 flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h1 data-lk="title" className="text-2xl font-semibold tracking-[-0.025em]">{page.label}</h1>
          {page.description && <p data-lk="description" className="muted mt-1 text-sm">{page.description}</p>}
        </div>
        {page.actions?.map((a) => <button key={a.name} data-lk={'header-' + a.name} title={a.iconOnly ? a.label : undefined} aria-label={a.iconOnly ? a.label : undefined} className={'btn flex items-center gap-2' + tone(a.color, a.danger)} onClick={() => run(null, a.name)}>{a.icon && <Icon name={a.icon} className="size-4" />}{!a.iconOnly && a.label}</button>)}
      </div>
      {page.form && <div className={page.widgets?.length ? 'mb-6' : ''}><PageForm page={page.name ?? ''} fields={page.form.fields} items={page.form.items} columns={page.form.columns} canSave={page.form.canSave} /></div>}
      {page.widgets?.length ? <div key={round} data-lk="page-widgets" className="grid gap-4 lg:grid-cols-2">{page.widgets.map((w) => <Box key={w.name} widget={w} panel={panel} />)}</div> : null}
      {asked}
    </BaseContext></PanelContext>
  );
}

function Box({ widget, panel }: { widget: Widget; panel: Panel }) {
  const t = useT();
  const [data, setData] = useState<unknown>();
  const [error, setError] = useState('');
  const [again, setAgain] = useState(0);
  const query = useContext(QueryContext), base = useContext(BaseContext);
  const [answered, setAnswered] = useState(query); // the dates that the data is for
  const old = answered !== query;
  const wait = useDelayed(data === undefined && !error);
  useEffect(() => {
    const stop = new AbortController();
    let timer = 0;
    // The next request is planned after the last one ends, so slow answers never pile up.
    const load = async () => {
      if (!document.hidden) {
        try {
          const fresh = await api(base + widget.name + query, 'GET', undefined, stop.signal);
          if (stop.signal.aborted) return;
          setData(fresh); setAnswered(query); setError('');
        } catch (e) {
          if (stop.signal.aborted) return;
          // Numbers for other dates would be wrong here. After a failed poll, the last ones still help.
          setAnswered((was) => { if (was !== query) setData(undefined); return query; });
          setError(fail(e));
        }
      }
      if (widget.poll && !stop.signal.aborted) timer = setTimeout(load, widget.poll * 1000);
    };
    load();
    // A page that was opened in the background loads when it is first seen.
    const seen = () => { if (!document.hidden) { clearTimeout(timer); load(); } };
    const waiting = document.hidden;
    if (waiting) document.addEventListener('visibilitychange', seen, { once: true });
    return () => { stop.abort(); clearTimeout(timer); document.removeEventListener('visibilitychange', seen); };
  }, [widget.name, widget.poll, again, query, base]);
  const id = 'w-' + widget.name;
  return (
    <section data-lk="widget" data-name={widget.name} data-type={widget.type} aria-labelledby={id} aria-busy={old || (data === undefined && !error)}
      className={'surface min-w-0 border p-5 ' + (widget.wide ? 'lg:col-span-2' : '')}>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1">
        <h2 id={id} data-lk="title" className="mr-auto text-[0.9375rem] font-semibold tracking-[-0.01em]">{widget.label}</h2>
        {widget.links?.map((l, i) => <a key={i} data-lk="widget-link" href={to(l.href)} className="widget-link inline-flex items-center gap-1 text-sm font-medium">{l.label}<Icon name="right" className="size-4 rtl:rotate-180" /></a>)}
      </div>
      {error && <p role="alert" data-lk="error" className="danger mb-3 text-sm">{error} <button className="underline" onClick={() => { setError(''); setAgain((n) => n + 1); }}>{t('page.tryAgain')}</button></p>}
      {data === undefined ? !error && wait && <Loading kind="widget" widgetType={widget.type} /> : <div className={old ? 'opacity-50' : ''}><Content widget={widget} data={data} panel={panel} /></div>}
    </section>
  );
}

function Content({ widget, data, panel }: { widget: Widget; data: unknown; panel: Panel }) {
  const t = useT();
  if (widget.type === 'stats') return <Stats stats={(data as { stats: Stat[] }).stats} panel={panel} />;
  if (widget.type === 'list') return <List data={data as ListData} panel={panel} screen={widget.screen} />;
  if (widget.type.includes('/')) {
    const Part = component(widget.type);
    const problem = <p className="danger text-sm">{t('page.pluginError')}</p>;
    return Part ? <Guard fallback={problem}><Part data={data as Record<string, unknown>} /></Guard> : problem;
  }
  const points = 'points' in (data as object) ? (data as { points: Point[] }).points : undefined;
  const chart: Chart = points
    ? { labels: points.map((p) => p.label), series: [{ label: widget.label, values: points.map((p) => p.value) }], hrefs: points.map((p) => (p.href ? to(p.href) : '')) }
    : (data as Chart);
  if (chart.labels.length === 0 || chart.series.length === 0) return <p className="muted text-sm">{t('dashboard.noData')}</p>;
  if (widget.type === 'doughnut') {
    const sum = chart.series[0].values.reduce((a, b) => a + b, 0);
    if (sum <= 0) return <p className="muted text-sm">{t('dashboard.noData')}</p>;
    return <><Doughnut {...chart} total={sum} label={widget.label} /><DataTable chart={chart} share={sum} /></>;
  }
  return (
    <>
      {chart.series.length > 1 && <ul data-lk="legend" className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {chart.series.map((s, i) => <li key={i} className={'flex items-center gap-2 series-' + i}><Key line={widget.type === 'line'} />{s.label}</li>)}
      </ul>}
      {widget.type === 'bar' ? <Bars {...chart} /> : widget.type === 'column' ? <Columns {...chart} /> : <Line {...chart} label={widget.label} />}
      {widget.type !== 'bar' && <DataTable chart={chart} />}
    </>
  );
}

/** The numbers behind a chart, for reading them exactly or without seeing the chart. */
function DataTable({ chart, share }: { chart: Chart; share?: number }) {
  const t = useT();
  const many = chart.series.length > 1;
  // When some values have a fraction, all show two digits, so the column lines up.
  const cents = chart.series.some((s) => s.values.some((v) => !Number.isInteger(v)));
  const number = (n: number) => (cents ? n.toLocaleString(intlLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : full(n));
  return (
    <details data-lk="chart-table" className="chart-table mt-4 border-t pt-3 text-sm">
      <summary className="muted inline-flex cursor-pointer list-none items-center gap-1 text-xs font-medium select-none [&::-webkit-details-marker]:hidden">
        <Icon name="down" className="size-3.5 transition-transform" />{t('dashboard.showTable')}
      </summary>
      <div className="mt-2 max-h-64 overflow-auto">
        <table className="w-full text-left">
          <thead className="surface sticky top-0"><tr className="border-b">
            <th scope="col" className="py-2 pr-4"><span className="sr-only">{t('dashboard.label')}</span></th>
            {chart.series.map((s, i) => <th key={i} scope="col" className="muted py-2 pl-4 text-right text-xs font-medium">{many ? s.label : t('dashboard.value')}</th>)}
            {share !== undefined && <th scope="col" className="muted py-2 pl-4 text-right text-xs font-medium">{t('dashboard.share')}</th>}
          </tr></thead>
          <tbody>{chart.labels.map((l, i) => <tr key={i} className="border-b last:border-0">
            <th scope="row" className="py-2 pr-4 font-normal">{chart.hrefs?.[i] ? <a className="hover:underline" href={chart.hrefs[i]}>{l}</a> : l}</th>
            {chart.series.map((s, k) => <td key={k} className="py-2 pl-4 text-right font-medium tabular-nums">{number(s.values[i])}</td>)}
            {share !== undefined && <td className="muted py-2 pl-4 text-right tabular-nums">{percent(chart.series[0].values[i] / share)}</td>}
          </tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}

const percent = (n: number) => n.toLocaleString(intlLocale(), { style: 'percent', maximumFractionDigits: 1 });

/** A ring split by value. Past 4 slices, the smallest are shown together as "Other". */
function Doughnut({ labels, series, hrefs, total, label }: Chart & { total: number; label: string }) {
  const t = useT();
  const [at, setAt] = useState<number>();
  let slices = labels.map((l, i) => ({ label: l, value: series[0].values[i], href: hrefs?.[i] ?? '', other: false }));
  if (slices.length > 4) {
    const big = [...slices].sort((a, b) => b.value - a.value);
    const kept = new Set(big.slice(0, 3));
    const rest = big.slice(3).reduce((a, s) => a + s.value, 0);
    slices = [...slices.filter((s) => kept.has(s)), { label: t('dashboard.other'), value: rest, href: '', other: true }];
  }
  let start = 0;
  const arcs = slices.map((s) => { const len = (s.value / total) * 100, arc = { start, len }; start += len; return arc; });
  const gap = slices.filter((s) => s.value > 0).length > 1 ? 0.8 : 0;
  const shown = at !== undefined ? slices[at] : undefined;
  return (
    <div data-lk="doughnut" className="@container"><div className="flex flex-col items-center gap-6 @sm:flex-row">
      <div className="relative size-40 shrink-0">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label={`${label}: ` + slices.map((s) => `${s.label} ${full(s.value)}`).join(', ')}>
          <circle cx="50" cy="50" r="40" className="ring-track" />
          {slices.map((s, i) => arcs[i].len > 0 && <circle key={i} cx="50" cy="50" r="40" pathLength={100} data-lk="slice"
            className={'slice ' + (s.other ? 'slice-other' : 'series-' + i) + (at !== undefined && at !== i ? ' faded' : '') + (s.href ? ' cursor-pointer' : '')}
            strokeDasharray={`${Math.max(arcs[i].len - gap, 0.01)} ${100 - Math.max(arcs[i].len - gap, 0.01)}`} strokeDashoffset={-arcs[i].start}
            onPointerEnter={() => setAt(i)} onPointerLeave={() => setAt(undefined)} onClick={() => { if (s.href) location.href = s.href; }} />)}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center" aria-hidden="true">
          <span className="text-2xl font-semibold tabular-nums">{short(shown ? shown.value : total)}</span>
          <span className="muted max-w-24 truncate text-xs">{shown ? shown.label : t('dashboard.total')}</span>
        </div>
      </div>
      <ul data-lk="legend" className="w-full min-w-0 flex-1 space-y-1 text-sm">
        {slices.map((s, i) => {
          const body = <><span className={'fill inline-block size-3 shrink-0 rounded-[min(var(--lk-radius),0.125rem)] ' + (s.other ? 'slice-other-key' : '')} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{s.label}</span>
            <span className="font-semibold tabular-nums">{short(s.value)}</span>
            <span className="muted w-12 text-right text-xs tabular-nums">{percent(s.value / total)}</span></>;
          return <li key={i} className={(s.other ? '' : 'series-' + i) + (at !== undefined && at !== i ? ' opacity-60' : '')} onPointerEnter={() => setAt(i)} onPointerLeave={() => setAt(undefined)}>
            {s.href ? <a href={s.href} className="legend-row flex items-center gap-2 rounded-md px-2 py-1.5">{body}</a> : <span className="flex items-center gap-2 px-2 py-1.5">{body}</span>}
          </li>;
        })}
      </ul>
    </div></div>
  );
}

/** Upright bars, side by side for each label, with a zero line and round axis numbers. */
function Columns({ labels, series, hrefs }: Chart) {
  const [at, setAt] = useState<number>();
  const axis = ticks(series.flatMap((s) => s.values));
  const low = axis[0], high = axis[axis.length - 1];
  const y = (v: number) => 100 - ((v - low) / (high - low)) * 100;
  const every = Math.max(1, Math.ceil(labels.length / 8)), many = series.length > 1;
  return (
    <div data-lk="columns" className="flex gap-2 text-xs">
      <div className="muted relative h-48 w-10 shrink-0 text-right tabular-nums" aria-hidden="true">
        {axis.map((v) => <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: y(v) + '%' }}>{short(v)}</span>)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative h-48">
          <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {axis.map((v) => <path key={v} className={v === 0 ? 'zero-line' : 'grid-line'} d={`M0 ${y(v)}H100`} />)}
          </svg>
          <div className="absolute inset-0 flex">
            {labels.map((l, i) => {
              const text = `${l}: ` + series.map((s) => (many ? s.label + ' ' : '') + full(s.values[i])).join(', ');
              const bars = series.map((s, k) => {
                const v = s.values[i], top = Math.min(y(v), y(0)), height = Math.abs(y(v) - y(0));
                return <span key={k} className={'relative h-full max-w-10 flex-1 series-' + k}>
                  <span data-lk="column" className={'fill absolute inset-x-0 ' + (v < 0 ? 'rounded-b-[min(var(--lk-radius),0.25rem)]' : 'rounded-t-[min(var(--lk-radius),0.25rem)]')} style={{ top: top + '%', height: height + '%' }} />
                </span>;
              });
              const box = 'column-group relative flex h-full min-w-0 flex-1 justify-center gap-0.5 px-1 sm:px-2';
              const hover = { onPointerEnter: () => setAt(i), onPointerLeave: () => setAt(undefined) };
              return hrefs?.[i]
                ? <a key={i} href={hrefs[i]} aria-label={text} className={box} {...hover} onFocus={() => setAt(i)} onBlur={() => setAt(undefined)}>{bars}</a>
                : <div key={i} className={box} aria-hidden="true" {...hover}>{bars}</div>;
            })}
          </div>
          {at !== undefined && at < labels.length && <div data-lk="tooltip" className="surface pointer-events-none absolute top-0 z-10 border px-2 py-1 whitespace-nowrap shadow"
            style={(at + 0.5) / labels.length > 0.5 ? { right: `calc(${100 - ((at + 0.5) / labels.length) * 100}% + 12px)` } : { left: `calc(${((at + 0.5) / labels.length) * 100}% + 12px)` }}>
            {!many && <p className="text-sm font-semibold">{full(series[0].values[at])}</p>}<p className="muted">{labels[at]}</p>
            {many && series.map((s, k) => <p key={k} className={'flex items-center gap-2 series-' + k}><Key line={false} />{s.label}<span className="ml-auto pl-2 font-semibold tabular-nums">{full(s.values[at])}</span></p>)}
          </div>}
        </div>
        <div className="muted mt-2 flex" aria-hidden="true">
          {labels.map((l, i) => <span key={i} className="min-w-0 flex-1 truncate text-center">{(labels.length - 1 - i) % every === 0 ? l : ''}</span>)}
        </div>
      </div>
    </div>
  );
}

/** A small line of how a number changed, without axes. */
function Spark({ values, color }: { values: number[]; color?: string }) {
  const low = Math.min(...values), span = Math.max(...values) - low || 1;
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 100} ${95 - ((v - low) / span) * 85}`).join('L');
  return (
    <svg data-lk="spark" className={'mt-3 h-10 w-full tone-text-' + (color || 'primary')} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={`M${points}L100 100L0 100Z`} fill="currentColor" opacity="0.08" />
      <path d={'M' + points} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// A line's key shows its dashes too, so that color is never the only difference.
const Key = ({ line }: { line: boolean }) => line
  ? <svg width="20" height="8" aria-hidden="true"><path className="line" d="M0 4H20" /></svg>
  : <span className="fill inline-block size-3 rounded-[min(var(--lk-radius),0.125rem)]" aria-hidden="true" />;

function Stats({ stats, panel }: { stats: Stat[]; panel: Panel }) {
  if (stats.length === 0) return <p className="muted text-sm">{translate('dashboard.noData')}</p>;
  return (
    <dl className="grid grid-cols-2 gap-6 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
      {stats.map((s, i) => {
        const value = typeof s.value === 'number' ? <span title={full(s.value)}>{short(s.value)}</span> : text(s.value);
        const link = s.href ? to(s.href) : panel.resources.some((r) => r.name === s.screen) ? '#/' + s.screen : '';
        return <div data-lk="stat" key={i} className="min-w-0">
          <dt className="muted flex items-center gap-1.5 text-[13px] font-medium">{s.icon && <Icon name={s.icon} className="size-4 shrink-0" />}<span className="truncate">{s.label}</span></dt>
          <dd className="mt-1.5 text-[1.75rem] leading-tight font-semibold tracking-[-0.025em] tabular-nums">{link ? <a className="hover:underline" href={link}>{value}</a> : value}</dd>
          {s.note && <dd className={'mt-1 text-xs font-medium ' + (s.color ? 'tone-text-' + s.color : 'muted')}>{s.note}</dd>}
          {(s.chart?.length ?? 0) > 1 && <dd><Spark values={s.chart!} color={s.color} /></dd>}
        </div>;
      })}
    </dl>
  );
}

// Every bar carries its label and value as text, so nothing is hidden behind hovering.
function Bars({ labels, series, hrefs }: Chart) {
  const all = series.flatMap((s) => s.values);
  const low = Math.min(0, ...all), high = Math.max(0, ...all);
  const span = high - low || 1, zero = (-low / span) * 100, many = series.length > 1;
  const bar = (v: number, height: string) => {
    const width = (Math.abs(v) / span) * 100, down = v < 0;
    return <span className={'track relative block ' + height}><span data-lk="bar" className="fill absolute inset-y-0 rounded-full" style={{ width: width + '%', left: (down ? zero - width : zero) + '%' }} /></span>;
  };
  const line = (label: string, v: number) => <span className="mb-1 flex justify-between gap-3"><span className="bar-label min-w-0 truncate" title={label}>{label}</span><span className="font-semibold tabular-nums" title={full(v)}>{short(v)}</span></span>;
  return (
    <ul data-lk="bars" className={(many ? 'space-y-5' : 'space-y-3') + ' text-sm'}>
      {labels.map((label, i) => many
        ? <li key={i}><p className="mb-1 truncate font-semibold" title={label}>{label}</p><ul className="space-y-1">{series.map((s, k) => <li key={k} className={'bar-row series-' + k}>{line(s.label, s.values[i])}{bar(s.values[i], 'h-2')}</li>)}</ul></li>
        : <li key={i} className="bar-row">{hrefs?.[i]
          ? <a href={hrefs[i]} className="bar-link block">{line(label, series[0].values[i])}{bar(series[0].values[i], 'h-2.5')}</a>
          : <>{line(label, series[0].values[i])}{bar(series[0].values[i], 'h-2.5')}</>}</li>)}
    </ul>
  );
}

/** Round axis numbers that enclose every value and zero. */
export function ticks(values: number[]): number[] {
  const low = Math.min(0, ...values), high = Math.max(0, ...values);
  if (low === high) return [0, 1];
  const rough = (high - low) / 4, ten = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].find((s) => s * ten >= rough * (1 - 1e-9))! * ten;
  const first = Math.floor(low / step + 1e-9), last = Math.ceil(high / step - 1e-9);
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)));
}

function Line({ labels, series, label }: Chart & { label: string }) {
  const [at, setAt] = useState<number>();
  const plot = useRef<HTMLDivElement>(null);
  const axis = ticks(series.flatMap((s) => s.values));
  const low = axis[0], high = axis[axis.length - 1];
  const x = (i: number) => (labels.length === 1 ? 50 : (i / (labels.length - 1)) * 100);
  const y = (v: number) => 100 - ((v - low) / (high - low)) * 100;
  const path = (s: Series) => s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join('');
  const many = series.length > 1;
  const move = (e: PointerEvent) => {
    const box = plot.current!.getBoundingClientRect();
    const i = Math.round(((e.clientX - box.left) / box.width) * (labels.length - 1));
    setAt(Math.min(labels.length - 1, Math.max(0, i)));
  };
  const key = (e: KeyboardEvent) => {
    const last = labels.length - 1, now = Math.min(at ?? last, last);
    const next = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault(); setAt(Math.min(last, Math.max(0, next)));
  };
  const shown = at !== undefined && at < labels.length; // a refresh may bring fewer points
  const dot = shown ? at : labels.length - 1;
  const every = Math.max(1, Math.ceil(labels.length / 6));
  return (
    <div data-lk="line" className="flex gap-2 text-xs">
      <div className="muted relative h-48 w-10 shrink-0 text-right tabular-nums">
        {axis.map((v) => <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: y(v) + '%' }}>{short(v)}</span>)}
      </div>
      <div className="mr-3 min-w-0 flex-1">
        <div ref={plot} className="relative h-48 touch-pan-y" tabIndex={0} role="slider" aria-label={label}
          aria-valuemin={0} aria-valuemax={labels.length - 1} aria-valuenow={dot} aria-valuetext={`${labels[dot]}: ` + series.map((s) => (many ? s.label + ' ' : '') + full(s.values[dot])).join(', ')}
          onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(undefined)} onKeyDown={key} onFocus={() => setAt((i) => i ?? labels.length - 1)} onBlur={() => setAt(undefined)}>
          <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {axis.map((v) => <path key={v} className="grid-line" d={`M0 ${y(v)}H100`} />)}
            {!many && labels.length > 1 && <path className="area" d={`${path(series[0])}L100 ${y(0)}L0 ${y(0)}Z`} />}
            {labels.length > 1 && series.map((s, i) => <path key={i} className={'line series-' + i} d={path(s)} />).reverse()}
            {shown && <path className="cross" d={`M${x(dot)} 0V100`} />}
          </svg>
          {series.map((s, i) => <span key={i} className={'dot series-' + i} style={{ left: x(dot) + '%', top: y(s.values[dot]) + '%' }} />).reverse()}
          {shown && <div data-lk="tooltip" className="surface pointer-events-none absolute top-0 z-10 border px-2 py-1 whitespace-nowrap shadow"
            style={x(dot) > 50 ? { right: `calc(${100 - x(dot)}% + 8px)` } : { left: `calc(${x(dot)}% + 8px)` }}>
            {!many && <p className="text-sm font-semibold">{full(series[0].values[dot])}</p>}<p className="muted">{labels[dot]}</p>
            {many && series.map((s, i) => <p key={i} className={'flex items-center gap-2 series-' + i}><Key line />{s.label}<span className="ml-auto pl-2 font-semibold tabular-nums">{full(s.values[dot])}</span></p>)}
          </div>}
        </div>
        <div className="muted relative mt-2 h-4" aria-hidden="true">
          {labels.map((l, i) => (labels.length - 1 - i) % every === 0 && <span key={i} className={'absolute -translate-x-1/2 whitespace-nowrap' + ((labels.length - 1 - i) / every % 2 ? ' max-sm:hidden' : '')} style={{ left: x(i) + '%' }}>{l}</span>)}
        </div>
      </div>
    </div>
  );
}

const side = (c: { look?: { align?: string } }) => (c.look?.align === 'end' ? ' text-right' : c.look?.align === 'center' ? ' text-center' : '');

function List({ data, panel, screen }: { data: ListData; panel: Panel; screen?: string }) {
  const t = useT();
  if (data.rows.length === 0) return <p className="muted text-sm">{t('table.empty')}</p>;
  // Rows open their records when the screen is one this visitor may see.
  const opens = !!screen && panel.resources.some((r) => r.name === screen);
  const click = (e: React.MouseEvent, id: string) => {
    if (!opens || (e.target as Element).closest('a, button') || getSelection()?.toString()) return;
    location.hash = record(panel, screen, id);
  };
  return (
    <div className="-mx-2 overflow-x-auto"><table className="w-full text-left text-sm">
      <thead><tr className="border-b">{data.columns.map((c) => <th key={c.key} scope="col" className={'muted px-2 py-2 font-medium' + side(c)}>{c.label}</th>)}{opens && <th scope="col" className="w-8"><span className="sr-only">{t('dashboard.open')}</span></th>}</tr></thead>
      <tbody>{data.rows.map((row) => <tr key={row.id} data-opens={opens ? '' : undefined} className="table-row border-b last:border-0" onClick={(e) => click(e, row.id)}>
        {data.columns.map((c) => <td key={c.key} className={'px-2 py-2.5' + side(c)}><Cell column={c} row={row.cells} /></td>)}
        {opens && <td className="px-2 text-right"><a href={record(panel, screen, row.id)} data-lk="open" aria-label={t('dashboard.open')} className="muted inline-flex rounded-md p-1 hover:text-[var(--lk-text)]"><Icon name="right" className="size-4 rtl:rotate-180" /></a></td>}
      </tr>)}</tbody>
    </table></div>
  );
}
