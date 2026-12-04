// Loads a plugin's script the way a panel does, without a browser, and renders what it brings.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, relative, resolve, sep } from 'node:path';
import vm from 'node:vm';

const { React, renderToStaticMarkup } = createRequire(import.meta.url)('./react.cjs');
const { dir, script, want, examples } = JSON.parse(process.argv[2]);
const say = (kind, text) => process.stdout.write('\n\u0001' + JSON.stringify([kind, text]) + '\n');
const message = (e) => (e && e.message !== undefined ? e.message : String(e));
// This is not a browser. What needs one can't be judged here.
const browser = (e) => e?.name === 'ReferenceError' && /^(window|document|navigator|location|history|localStorage|sessionStorage|matchMedia|customElements|HTML\w*Element|Element|Node|CSS|getComputedStyle|requestAnimationFrame|cancelAnimationFrame|fetch|Image|MutationObserver|ResizeObserver|IntersectionObserver|EventSource|WebSocket|screen|self|addEventListener) is not defined/.exec(message(e))?.[1];

const context = vm.createContext({ console: { log() {}, info() {}, debug() {}, warn() {}, error() {} }, URL, URLSearchParams, TextEncoder, TextDecoder, AbortController, Event, EventTarget,
  setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask, structuredClone, atob, btoa });
const modules = new Map();
const open = (path) => {
  if (!modules.has(path)) modules.set(path, new vm.SourceTextModule(readFileSync(path, 'utf8'), { context, identifier: path }));
  return modules.get(path);
};
const link = (specifier, from) => {
  if (!/^\.\.?\//.test(specifier)) throw new Error(`"${specifier}" can't be imported in a browser. React comes from the panel, bundle the rest.`);
  const path = resolve(dirname(from.identifier), specifier);
  if (relative(dir, path).split(sep)[0] === '..') throw new Error(`"${specifier}" is outside of assets.`);
  return open(path);
};

const found = { column: new Map(), field: new Map(), widget: new Map(), page: new Map(), bar: new Map(), replace: new Map() };
let starting = true;
const add = (place) => (name, component) => {
  if (!starting) return;
  if (found[place].has(name)) say('warn', `${script}: the ${place} "${name}" is added twice`);
  found[place].set(name, component);
};

async function load() {
  const module = open(resolve(dir, script));
  await module.link(link);
  await module.evaluate();
  if (typeof module.namespace.default !== 'function') throw new Error('its default export must be a function');
  await module.namespace.default({ version: 1, React, column: add('column'), field: add('field'), widget: add('widget'), page: add('page'), bar: add('bar'), replace: add('replace'),
    api: () => new Promise(() => {}) }); // there is no server to ask
}

try {
  await Promise.race([load(), new Promise((_, no) => setTimeout(() => no(new Error('it took over 10 seconds to start')), 10000))]);
} catch (e) {
  const global = browser(e);
  if (global) say('skip', `${script}: it uses ${global} while it starts, so only a browser can test it`);
  else say('fail', `${script}: ${message(e)}`);
  process.exit(0);
}
starting = false;

const label = (place, name) => (place === 'replace' ? `the replaced ${name}` : `the ${place} "${name}"`);
let complete = true;
const wrong = (text) => { complete = false; say('fail', `${script}: ${text}`); };
for (const place of Object.keys(found)) {
  for (const name of want[place]) if (!found[place].has(name)) wrong(`larakit.json lists ${label(place, name)}, but the script does not add it`);
  for (const [name, part] of found[place]) {
    if (!want[place].includes(name)) wrong(`the script adds ${label(place, name)}, but larakit.json does not list it`);
    else if (typeof part !== 'function' && !part?.$$typeof) wrong(`${label(place, name)} is not a component`);
  }
}
if (!complete) process.exit(0);
say('ok', `${script} starts`);

// What a panel may hand to a component.
const values = [null, '', 'text', 'Ünïcode <b>', '12', 0, -1.5, 1e9, true];
const texts = ['', 'text', 'Ünïcode <b>', '12', '-1.5'];
// Small stand-ins for what the panel hands to replaced parts.
const h = React.createElement, none = () => {};
const Field = ({ name }) => h('i', { 'data-seen': name }), Widget = Field;
const Cell = ({ column, row }) => h('i', null, String(row.cells[column]));
const row = (id, update) => ({ id, cells: { title: 'Ünïcode <b>', status: null }, can: { update, actions: update ? ['delete'] : [] } });
const table = { resource: 'posts', columns: [{ key: 'title', label: 'Title', type: 'text', sortable: true }, { key: 'status', label: 'Status', type: 'badge', sortable: false }],
  rows: [row('1', true), row('2', false)], loading: false, actions: [{ name: 'delete', label: 'Delete', confirm: '', danger: true }], sort: '', onSort: none, onEdit: none, onAction: none, Cell };
const form = { resource: 'posts', id: null, fields: ['title', 'status'].map((key) => ({ key, label: key, type: 'text' })), Field };
const nav = { name: 'Panel', items: ['dashboard', 'posts'].map((name) => ({ name, label: name, href: '#/' + name, current: name === 'posts' })), layout: 'side', mode: 'light', onMode: none };
const dashboard = { widgets: ['one', 'two'].map((name) => ({ name, label: name, type: 'stats', wide: false })), Widget };
const samples = {
  nav: [nav, { ...nav, layout: 'top', mode: 'dark', onMode: undefined }, { ...nav, items: [] }],
  table: [table, { ...table, sort: '-title' }, { ...table, rows: [], loading: true }, { ...table, rows: [], columns: [], actions: [] }],
  form: [form, { ...form, id: '1' }, { ...form, fields: [] }],
  topbar: [{ start: h('button', { 'data-seen': 'start' }), Tools: () => h('i', { 'data-seen': 'tools' }) }],
  dashboard: [dashboard, { ...dashboard, widgets: [] }],
};
const seen = (props) => [...(props.start ? ['start', 'tools'] : []).map((n) => [n, `data-seen="${n}"`]), ...(props.fields ?? []).map((f) => f.key), ...(props.widgets ?? []).map((w) => w.name)].map((n) => [n, `data-seen="${n}"`]).concat((props.items ?? []).map((i) => [i.name, `href="${i.href}"`]));
const inputs = {
  replace: (name) => samples[name].flatMap((props) => [props, { ...props, resource: props.resource && 'other' }])
    .map((props) => ({ ...props, Default: () => h('div', null, ...seen(props).map(([n]) => h('a', { key: n, 'data-seen': n, href: '#/' + n }))) })),
  column: (name) => [...values.map((value) => ({ value })), ...(examples.columns?.[name] ?? [])]
    .map(({ value, row, props }) => ({ value, row: row ?? { [name]: value }, props: props ?? {} })),
  field: (name) => [...texts.map((value) => ({ value })), ...(examples.fields?.[name] ?? [])]
    .flatMap(({ value, props }) => [false, true].map((invalid) => ({ id: 'larakit-test', value, props: props ?? {}, invalid, onChange() {}, describedBy: invalid ? 'larakit-error' : undefined }))),
  widget: (name) => (examples.widgets?.[name] ?? []).map((data) => ({ data })),
  bar: () => ['topbar', 'side'].map((place) => ({ place })),
  page: (name) => (examples.pages?.[name] ?? []).map(({ data, path }) => ({ data, path: path ?? '', href: (p) => '#/test/' + name + (p ? '/' + p : ''), reload: none })),
};

for (const place of Object.keys(found)) for (const name of want[place]) {
  const title = place === 'replace' ? `replaced ${name}` : `${place} "${name}"`, all = inputs[place](name);
  if (!all.length) { say('skip', `${title}: add what its server code answers to larakit.test.json`); continue; }
  const problems = new Map();
  for (const input of all) {
    const note = (kind, text) => { if (!problems.has(text)) problems.set(text, [kind, input]); };
    try {
      const html = renderToStaticMarkup(React.createElement(found[place].get(name), input));
      if (place === 'replace') for (const [n, mark] of seen(input)) if (!html.includes(mark)) note('warn', `it leaves out ${n}`);
      if (place === 'field') {
        const has = (key, value) => new RegExp(`\\s${key}="([^"]*\\s)?${value}(\\s[^"]*)?"`).test(html);
        if (!has('id', input.id)) note('fail', 'nothing has the id it was given, so the label is not connected');
        if (input.invalid && !has('aria-invalid', 'true')) note('warn', 'it does not set aria-invalid');
        if (input.invalid && !has('aria-describedby', input.describedBy)) note('warn', 'it does not set aria-describedby, so screen readers miss the error');
      }
    } catch (e) {
      const global = browser(e);
      if (global) note('skip', `it uses ${global} while it draws, so only a browser can test it`);
      else note('fail', `it breaks: ${message(e)}`);
    }
  }
  if (!problems.size) say('ok', title);
  for (const [text, [kind, input]] of problems) say(kind, `${title}: ${text}${place === 'replace' ? '' : ` (with ${JSON.stringify(place === 'widget' || place === 'page' ? input.data : input.value)})`}`);
}
process.exit(0);
