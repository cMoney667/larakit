import { list, text, type Field, type Resource } from './api';
import { Cell, shown, withLabels } from './cell';
import { useContext } from 'react';
import { fileUrl, RecordId, type Val } from './field';
import { useT } from './i18n';
import { Icon } from './icons';
import { RichView } from './rich';
import { Labels } from './select';

const choosing = (f: Field) => ['select', 'radio', 'checkboxes', 'buttons'].includes(f.type);

/** A field of a record that is only shown: its label, and its value as a person reads it. */
export function Entry({ resource, field: f, value, cells }: { resource: Resource; field: Field; value: Val; cells?: Record<string, unknown> }) {
  const t = useT(), record = useContext(RecordId);
  const l = f.look ?? {}, all = list(value), url = `/${resource.name}/options/${f.key}`;
  // A column of the same name knows how the value looks, such as money or a colored badge.
  const column = cells && resource.columns.find((c) => c.key === f.key && c.type !== 'image' && !c.props);
  let body: React.ReactNode;
  if (f.type === 'checkbox' || f.type === 'toggle') {
    const on = value === 'true';
    body = <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className={'grid size-5 place-items-center rounded-full ' + (on ? 'tone-success' : 'tone-gray')}>
      <Icon name={on ? 'check' : 'x'} className="size-3" strokeWidth={2.5} /></span>{on ? t('table.yes') : t('table.no')}</span>;
  } else if (!all.length) {
    body = <span data-lk="placeholder" className="muted">—</span>;
  } else if (f.type === 'file') {
    body = <ul className="flex flex-wrap gap-3">{all.map((p) => <li key={p}>{f.file?.image
      ? <a href={fileUrl(resource.name, f.key, p, record)} target="_blank" rel="noopener"><img src={fileUrl(resource.name, f.key, p, record)} alt="" className="picture size-24 border object-cover" /></a>
      : <a href={fileUrl(resource.name, f.key, p, record)} target="_blank" rel="noopener" className="underline">{p.split('/').pop()}</a>}</li>)}</ul>;
  } else if (column) {
    body = <Cell column={withLabels(resource, column)} row={cells!} />;
  } else if (choosing(f)) {
    const colors = l.colors;
    body = colors ? <span className="flex flex-wrap gap-1.5">{all.map((v) => <span key={v} className={'badge px-2 py-1 text-xs ' + (colors[v] ? 'tone-' + colors[v] : '')}><Labels url={url} options={f.options} settings={f.select} value={[v]} /></span>)}</span>
      : <Labels url={url} options={f.options} settings={f.select} value={all} />;
  } else if (f.type === 'date' || f.type === 'datetime' || f.type === 'time') {
    body = shown(f.type === 'time' ? `1970-01-01T${text(value)}` : text(value), { format: f.type });
  } else if (f.type === 'rich') {
    body = <RichView html={text(value)} />;
  } else if (f.type === 'textarea') {
    body = <p className="whitespace-pre-wrap">{text(value)}</p>;
  } else if (l.input === 'color') {
    body = <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="swatch size-5 border" style={{ backgroundColor: text(value) }} /><code>{text(value)}</code></span>;
  } else if (l.input === 'password') {
    body = '••••••••';
  } else {
    body = [l.prefix, text(value), l.suffix].filter(Boolean).join(' ');
  }
  return <div data-lk="entry" data-name={f.key} className="min-w-0">
    <div data-lk="label" className="muted text-sm font-medium">{f.label}</div>
    <div data-lk="value" className="mt-1 break-words">{body}</div>
  </div>;
}

/** What a record is called: the first column that holds text, such as an order's number. */
export function titleOf(resource: Resource, cells: Record<string, unknown> | undefined, id: string) {
  const c = resource.columns.find((x) => (x.type === 'text' || x.type === 'badge') && !x.props && text(cells?.[x.key]) !== '');
  return c ? (withLabels(resource, c).look?.labels?.[text(cells![c.key])] ?? shown(cells![c.key], c.look)) : `#${id}`;
}

/** One of a screen's records, such as Order for Orders. Labels in other languages stay as they are. */
export function one(label: string) {
  if (/ies$/.test(label)) return label.slice(0, -3) + 'y';
  if (/(ss|us|is)$/.test(label) || !/[a-z]s$/.test(label)) return label;
  return label.slice(0, /(ches|shes|xes|sses)$/.test(label) ? -2 : -1);
}
