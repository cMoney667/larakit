import { createContext, useContext, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Cell } from './cell';
import { Guard, Slot, widget as component, type Parts } from './plugins';
import { DateFilter, query, useDates } from './dates';
import { api, text, fail, type Chart, type ListData, type Panel, type Point, type Series, type Stat, type Widget } from './api';

const full = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });
const short = (n: number) => (Math.abs(n) < 10000 ? full(n) : n.toLocaleString(undefined, { notation: 'compact', maximumFractionDigits: 1 }));

const PanelContext = createContext<Panel | null>(null);
const QueryContext = createContext('');

function WidgetBox({ name }: { name: string }) {
  const panel = useContext(PanelContext), widget = panel?.dashboard.find((w) => w.name === name);
  return panel && widget ? <Box widget={widget} panel={panel} /> : null;
}

function Widgets({ widgets, Widget }: Parts['dashboard']) {
  return <div data-lk="dashboard" className="grid gap-4 lg:grid-cols-2">{widgets.map((w) => <Widget key={w.name} name={w.name} />)}</div>;
}

export function Dashboard({ panel }: { panel: Panel }) {
  const [choice, choose] = useDates(panel.dates);
  const widgets = panel.dashboard.map(({ name, label, type, wide }) => ({ name, label, type, wide }));
  return (
    <PanelContext value={panel}><QueryContext value={panel.dates ? query(choice) : ''}>
      <div data-lk="toolbar" className="mb-6 flex flex-wrap items-center gap-3">
        <h1 data-lk="title" className="mr-auto text-2xl font-bold">Dashboard</h1>
        {panel.dates > 0 && <DateFilter days={panel.dates} choice={choice} onChange={choose} />}
      </div>
      <Slot part="dashboard" own={Widgets} props={{ widgets, Widget: WidgetBox }} />
    </QueryContext></PanelContext>
  );
}

function Box({ widget, panel }: { widget: Widget; panel: Panel }) {
  const [data, setData] = useState<unknown>();
  const [error, setError] = useState('');
  const [again, setAgain] = useState(0);
  const query = useContext(QueryContext);
  const [answered, setAnswered] = useState(query); // the dates that the data is for
  const old = answered !== query;
  useEffect(() => {
    const stop = new AbortController();
    let timer = 0;
    // The next request is planned after the last one ends, so slow answers never pile up.
    const load = async () => {
      if (!document.hidden) {
        try {
          const fresh = await api('/dashboard/' + widget.name + query, 'GET', undefined, stop.signal);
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
  }, [widget.name, widget.poll, again, query]);
  const id = 'w-' + widget.name;
  return (
    <section data-lk="widget" data-name={widget.name} data-type={widget.type} aria-labelledby={id} aria-busy={old || (data === undefined && !error)}
      className={'surface min-w-0 border p-5 ' + (widget.wide ? 'lg:col-span-2' : '')}>
      <h2 id={id} data-lk="title" className="mb-4 font-semibold">{widget.label}</h2>
      {error && <p role="alert" data-lk="error" className="danger mb-3 text-sm">{error} <button className="underline" onClick={() => { setError(''); setAgain((n) => n + 1); }}>Try again</button></p>}
      {data === undefined ? !error && <p className="muted text-sm">Loading…</p> : <div className={old ? 'opacity-50' : ''}><Content widget={widget} data={data} panel={panel} /></div>}
    </section>
  );
}

function Content({ widget, data, panel }: { widget: Widget; data: unknown; panel: Panel }) {
  if (widget.type === 'stats') return <Stats stats={(data as { stats: Stat[] }).stats} panel={panel} />;
  if (widget.type === 'list') return <List data={data as ListData} />;
  if (widget.type.includes('/')) {
    const Part = component(widget.type);
    const problem = <p className="danger text-sm">This plugin does not work right now.</p>;
    return Part ? <Guard fallback={problem}><Part data={data as Record<string, unknown>} /></Guard> : problem;
  }
  const chart = 'points' in (data as object)
    ? { labels: (data as { points: Point[] }).points.map((p) => p.label), series: [{ label: widget.label, values: (data as { points: Point[] }).points.map((p) => p.value) }] }
    : (data as Chart);
  if (chart.labels.length === 0 || chart.series.length === 0) return <p className="muted text-sm">No data yet.</p>;
  return (
    <>
      {chart.series.length > 1 && <ul data-lk="legend" className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {chart.series.map((s, i) => <li key={i} className={'flex items-center gap-2 series-' + i}><Key line={widget.type === 'line'} />{s.label}</li>)}
      </ul>}
      {widget.type === 'bar' ? <Bars {...chart} /> : <Line {...chart} label={widget.label} />}
      {widget.type === 'line' && <details className="mt-3 text-sm">
        <summary className="muted">Show as table</summary>
        <div className="overflow-x-auto"><table className="mt-2 w-full text-left"><thead><tr className="border-b"><th scope="col" className="py-1">Label</th>{chart.series.map((s, i) => <th key={i} scope="col" className="py-1 pl-4 text-right">{chart.series.length > 1 ? s.label : 'Value'}</th>)}</tr></thead>
          <tbody>{chart.labels.map((l, i) => <tr key={i}><td className="py-1">{l}</td>{chart.series.map((s, k) => <td key={k} className="py-1 pl-4 text-right tabular-nums">{full(s.values[i])}</td>)}</tr>)}</tbody></table></div>
      </details>}
    </>
  );
}

// A line's key shows its dashes too, so that color is never the only difference.
const Key = ({ line }: { line: boolean }) => line
  ? <svg width="20" height="8" aria-hidden="true"><path className="line" d="M0 4H20" /></svg>
  : <span className="fill inline-block size-3 rounded-[min(var(--lk-radius),0.125rem)]" aria-hidden="true" />;

function Stats({ stats, panel }: { stats: Stat[]; panel: Panel }) {
  if (stats.length === 0) return <p className="muted text-sm">No data yet.</p>;
  return (
    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
      {stats.map((s, i) => {
        const value = typeof s.value === 'number' ? <span title={full(s.value)}>{short(s.value)}</span> : text(s.value);
        const linked = panel.resources.some((r) => r.name === s.screen);
        return <div data-lk="stat" key={i}>
          <dt className="muted text-sm">{s.label}</dt>
          <dd className="text-3xl font-semibold">{linked ? <a className="hover:underline" href={'#/' + s.screen}>{value}</a> : value}</dd>
          {s.note && <dd className="muted text-sm">{s.note}</dd>}
        </div>;
      })}
    </dl>
  );
}

// Every bar carries its label and value as text, so nothing is hidden behind hovering.
function Bars({ labels, series }: Chart) {
  const all = series.flatMap((s) => s.values);
  const low = Math.min(0, ...all), high = Math.max(0, ...all);
  const span = high - low || 1, zero = (-low / span) * 100, many = series.length > 1;
  const bar = (v: number, height: string) => {
    const width = (Math.abs(v) / span) * 100, down = v < 0;
    return <span className={'track relative block ' + height}><span data-lk="bar" className={'fill absolute inset-y-0 ' + (down ? 'rounded-l-[min(var(--lk-radius),0.25rem)]' : 'rounded-r-[min(var(--lk-radius),0.25rem)]')} style={{ width: width + '%', left: (down ? zero - width : zero) + '%' }} /></span>;
  };
  const line = (label: string, v: number) => <span className="mb-1 flex justify-between gap-3"><span className="min-w-0 truncate" title={label}>{label}</span><span className="font-semibold tabular-nums" title={full(v)}>{short(v)}</span></span>;
  return (
    <ul data-lk="bars" className={(many ? 'space-y-5' : 'space-y-3') + ' text-sm'}>
      {labels.map((label, i) => many
        ? <li key={i}><p className="mb-1 truncate font-semibold" title={label}>{label}</p><ul className="space-y-1">{series.map((s, k) => <li key={k} className={'bar-row series-' + k}>{line(s.label, s.values[i])}{bar(s.values[i], 'h-2')}</li>)}</ul></li>
        : <li key={i} className="bar-row">{line(label, series[0].values[i])}{bar(series[0].values[i], 'h-4')}</li>)}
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

function List({ data }: { data: ListData }) {
  if (data.rows.length === 0) return <p className="muted text-sm">Nothing found.</p>;
  return (
    <div className="overflow-x-auto"><table className="w-full text-left text-sm">
      <thead><tr className="border-b">{data.columns.map((c) => <th key={c.key} scope="col" className={'muted py-2 pr-4 font-medium last:pr-0' + side(c)}>{c.label}</th>)}</tr></thead>
      <tbody>{data.rows.map((row) => <tr key={row.id} className="border-b last:border-0">{data.columns.map((c) => <td key={c.key} className={'py-2.5 pr-4 last:pr-0' + side(c)}><Cell column={c} row={row.cells} /></td>)}</tr>)}</tbody>
    </table></div>
  );
}
