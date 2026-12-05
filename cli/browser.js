// Tries a plugin in a real browser, inside Larakit's real UI. The server behind it is pretend.
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, relative, resolve, sep, extname, isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './chrome.js';
import { Page } from './page.js';

const { dir, manifest: m, examples, path, profile } = JSON.parse(process.argv[2]);
const say = (kind, text) => process.stdout.write('\n\u0001' + JSON.stringify([kind, text]) + '\n');
const message = (e) => (e && e.message !== undefined ? e.message : String(e));
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const names = { columns: m.columns ?? [], fields: m.fields ?? [], widgets: m.widgets ?? [], pages: m.pages ?? [] };

// ---- The pretend server
const empty = () => ({ mode: 'light', columns: [], fields: [], cells: [], values: {}, widgets: [], pages: [], page: {}, answers: {}, invalid: false, sent: undefined, requests: [], unsigned: [] });
let state = empty();
const panel = () => ({ protocol: 1, name: 'Plugin test', dates: 0, layout: { nav: 'side', topbar: 'on', width: 'full', form: 'dialog' },
  theme: { preset: 'ink', mode: state.mode, tokens: {}, light: {}, dark: {}, stylesheets: [] },
  plugins: [{ id: m.id, name: m.name, version: m.version, replaces: m.replaces ?? [], bars: m.bars ?? [], hooks: m.hooks ?? [], script: m.script ? `/vendor/larakit-${m.id}/${m.script}` : '', style: m.style ? `/vendor/larakit-${m.id}/${m.style}` : '' }],
  pages: state.pages, dashboard: state.widgets.map((w, i) => ({ name: 'w' + i, label: 'Widget ' + (i + 1), type: w.type, wide: false, poll: 0 })),
  resources: [{ name: 'posts', label: 'Posts', canCreate: true, columns: [{ key: 'title', label: 'Title', type: 'text', sortable: true, searchable: true }, ...state.columns],
    fields: [{ key: 'title', label: 'Title', type: 'text' }, ...state.fields], actions: [{ name: 'delete', label: 'Delete', confirm: '', danger: true }] },
    // Somewhere to go, so that a test really leaves a screen.
    { name: 'elsewhere', label: 'Elsewhere', canCreate: false, columns: [{ key: 'title', label: 'Title', type: 'text', sortable: false, searchable: false }], fields: [], actions: [] }] });

function answer(method, url, body, headers) {
  const route = url.pathname.slice('/admin/api'.length), id = `/plugins/${m.id}`;
  if (route === '/panel') return [200, panel()];
  if (route.startsWith('/dashboard/w')) return [200, state.widgets[+route.slice(12)]?.data ?? {}];
  if (route.startsWith(id + '/pages/')) return [200, state.page];
  if (route.startsWith(id + '/')) {
    const key = `${method} ${route.slice(id.length)}`;
    if (method !== 'GET' && !headers['x-xsrf-token']) state.unsigned.push(key);
    state.requests.push({ method, path: route.slice(id.length), query: Object.fromEntries(url.searchParams), body });
    if (!(key in state.answers)) return [503, { message: 'The test has no answer for this request.' }];
    const a = state.answers[key];
    return Array.isArray(a) ? a : [200, a];
  }
  if (route === '/elsewhere') return [200, { data: [], total: 0, page: 1, lastPage: 1 }];
  if (route === '/posts' && method === 'GET') return [200, { data: state.cells.map((cells, i) => ({ id: String(i + 1), cells, can: { update: true, actions: ['delete'] } })), total: state.cells.length, page: 1, lastPage: 1 }];
  if (method === 'GET' && route.startsWith('/posts/')) return [200, { id: '1', version: '1', values: state.values, can: { update: true, actions: [] } }];
  if (method === 'POST' && route.includes('/actions/')) return [200, { message: 'Done.' }];
  state.sent = body;
  if (state.invalid) return [422, { message: 'Invalid.', errors: Object.fromEntries(state.fields.map((f) => [f.key, ['This is not right.']])) }];
  return [200, { id: '1' }];
}

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const send = (status, body, type = 'application/json') => { res.writeHead(status, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store', ...(url.pathname === '/admin' ? { 'Set-Cookie': 'XSRF-TOKEN=test; Path=/' } : {}) }); res.end(body); };
  const file = (root, name) => {
    let full;
    try { full = resolve(root, decodeURIComponent(name)); } catch { return send(404, ''); }
    const rel = relative(root, full);
    if (rel.split(sep)[0] === '..' || isAbsolute(rel)) return send(404, '');
    try { send(200, readFileSync(full), types[extname(full)] ?? 'application/octet-stream'); } catch { send(404, ''); }
  };
  if (url.pathname === '/admin') return send(200, '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>Plugin test</title><link rel="stylesheet" href="/vendor/larakit/style.css"></head><body><div id="larakit" data-path="/admin"></div><script type="module" src="/vendor/larakit/app.js"></script></body></html>', 'text/html');
  if (url.pathname.startsWith('/vendor/larakit/')) return file(join(import.meta.dirname, 'ui'), url.pathname.slice(16));
  const own = `/vendor/larakit-${m.id}/`;
  if (url.pathname.startsWith(own)) return file(join(dir, 'assets'), url.pathname.slice(own.length));
  if (!url.pathname.startsWith('/admin/api/')) return send(404, '{}');
  let text = '';
  req.setEncoding('utf8').on('data', (t) => { text += t; }).on('end', () => {
    let body;
    try { body = text ? JSON.parse(text) : undefined; } catch { body = text; }
    const [status, data] = answer(req.method, url, body, req.headers);
    send(status, JSON.stringify(data));
  });
});

// ---- The screens that show a component
const props = (p) => (p ? { props: p } : {});
const screens = {
  column: (name, list) => {
    // One column per set of props, one row per value.
    const sets = [...new Set(list.map((e) => JSON.stringify(e.props ?? {})))];
    state.columns = sets.map((s, i) => ({ key: sets.length === 1 ? name : name + i, label: name, type: `${m.id}/${name}`, sortable: false, searchable: false, props: JSON.parse(s) }));
    state.cells = list.map((e, i) => ({ title: `Row ${i + 1}`, ...e.row, ...Object.fromEntries(state.columns.map((c) => [c.key, e.value])) }));
    return ['/admin#/posts', '[data-lk=row]', '[data-lk=cell]:not([data-name=title])'];
  },
  field: (name, list) => {
    state.fields = list.map(({ props: p }, i) => ({ key: list.length === 1 ? name : name + i, label: `${name} ${i + 1}`, type: `${m.id}/${name}`, ...props(p) }));
    state.values = { title: 'Title', ...Object.fromEntries(state.fields.map((f, i) => [f.key, list[i].value])) };
    state.cells = [{ title: 'Row 1' }];
    return ['/admin#/posts', '[data-lk=edit]', '[data-lk=field]:not([data-name=title])', true];
  },
  widget: (name, list) => {
    state.widgets = list.map((data) => ({ type: `${m.id}/${name}`, data }));
    return ['/admin#/', '[data-lk=widget]', '[data-lk=widget]'];
  },
  page: (name, [{ data, path: sub }]) => {
    state.pages = [{ type: `${m.id}/${name}`, label: name }];
    state.page = data ?? {};
    return [`/admin#/${m.id}/${name}${sub ? '/' + sub : ''}`, '[data-lk=title]', 'main'];
  },
};

let page;
async function show([address, ready, area, form], size) {
  await page.goto(address, size);
  // A replaced part may not have Larakit's marks.
  if (ready && !m.replaces?.length) await page.wait(ready);
  await page.settle();
  if (form) { await page.click(m.replaces?.includes('table') ? '[data-lk=new]' : ready); await page.wait('dialog[data-lk=form]'); await page.settle(); }
  return area;
}

/** What is hard to read in an area, as text. Runs in the page. */
const unreadable = (area) => {
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const light = ([r, g, b]) => { const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const found = new Map();
  for (const root of document.querySelectorAll(area)) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const words = walk.currentNode.data.trim(), el = walk.currentNode.parentElement, style = getComputedStyle(el);
      if (!words || ['SCRIPT', 'STYLE', 'OPTION'].includes(el.tagName) || el.closest('[disabled],[aria-disabled=true],svg,[data-lk=label],[data-lk=error]') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.getBoundingClientRect().width < 2) continue;
      const layers = [];
      let picture = false;
      for (let e = el; e; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.backgroundImage !== 'none' || +s.opacity < 1 || s.mixBlendMode !== 'normal') { picture = true; break; } // can't be judged
        const c = rgba(s.backgroundColor);
        if (c[3]) layers.push(c);
        if (c[3] === 1) break;
      }
      if (picture) continue;
      const back = layers.reduceRight((b, l) => over(l, b), [255, 255, 255, 1]), front = over(rgba(style.color), back);
      const [a, b] = [light(back), light(front)].sort((x, y) => y - x), ratio = (a + 0.05) / (b + 0.05);
      const size = parseFloat(style.fontSize), big = size >= 24 || (size >= 18.66 && +style.fontWeight >= 700) || !/[\p{L}\p{N}]/u.test(words);
      if (ratio < (big ? 3 : 4.5)) found.set(words.slice(0, 30), ratio.toFixed(1));
    }
  }
  return [...found].slice(0, 3).map(([t, r]) => `"${t}" (${r} : 1)`);
};
const wide = () => [...document.querySelectorAll('dialog[open]'), document.documentElement].some((el) => el.scrollWidth > el.clientWidth + 1);
const twice = () => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); return [...new Set(ids.filter((id, i) => id && ids.indexOf(id) !== i))]; };

const named = new Set(['button', 'link', 'textbox', 'searchbox', 'combobox', 'checkbox', 'radio', 'switch', 'slider', 'spinbutton', 'ColorWell', 'image', 'listbox', 'menuitem', 'tab']);
async function nameless() {
  const { nodes } = await page.browser.send('Accessibility.getFullAXTree');
  return [...new Set(nodes.filter((n) => !n.ignored && named.has(n.role?.value) && !n.name?.value?.trim()).map((n) => (n.role.value === 'ColorWell' ? 'color input' : n.role.value)))];
}

/** Opens a screen on a computer and a phone, light and dark, and says what is wrong. */
async function check(title, prepare, extra) {
  const problems = new Map(), note = (kind, text) => problems.set(text, kind);
  try {
    for (const [mode, size] of [['light', { width: 1280, height: 800 }], ['dark', { width: 375, height: 667 }]]) {
      state = Object.assign(empty(), { mode, answers: { ...examples.api } });
      const area = await show(prepare(), size);
      if (await page.eval(wide)) note('warn', `it is too wide for a ${size.width === 375 ? 'phone' : 'computer'}, so the page scrolls sideways`);
      if (area) for (const t of await page.eval(unreadable, area)) note('warn', `${t} is hard to read in ${mode} mode`);
      for (const id of await page.eval(twice)) note('warn', `the id "${id}" is there twice`);
      for (const r of await nameless()) note('warn', `a ${r} has no name, so screen readers can't tell what it is`);
      if (extra) await extra(note);
      // Leaving must not break anything either.
      await page.eval(() => { location.hash = '#/elsewhere'; });
      await page.wait('[data-lk=main][data-name=elsewhere]');
      await page.settle();
      for (const e of page.errors) note('fail', `it breaks: ${e}`);
      for (const r of state.unsigned) note('fail', `${r} has no CSRF token, so a real panel refuses it. Use api()`);
    }
  } catch (e) { note('fail', [...new Set([message(e), ...page.errors])].join(', ')); }
  if (!problems.size) say('ok', `browser: ${title}`);
  for (const [text, kind] of problems) say(kind, `browser: ${title}: ${text}`);
}

const values = [null, '', 'text', 'Ünïcode <b>', '12', 0, -1.5, 1e9, true].map((value) => ({ value }));
const texts = ['', 'text', 'Ünïcode <b>', '12', '-1.5'].map((value) => ({ value }));
async function field(note) {
  const n = state.fields.length;
  for (let i = 0; i < n; i++) {
    const id = 'f-' + state.fields[i].key;
    const r = await page.eval((id) => {
      const el = document.getElementById(id);
      if (!el) return 'nothing has the id it was given, so the label is not connected';
      const inside = [el, ...el.querySelectorAll('*')].find((x) => (x.focus(), document.activeElement === x));
      return inside ? '' : 'the keyboard can\'t reach it';
    }, id);
    if (r) return note('fail', r);
  }
  state.invalid = true;
  await page.eval(() => document.querySelector('dialog form').requestSubmit());
  await page.wait('[data-lk=error]');
  await page.settle();
  // A field that nobody touched must not change what is saved, and fields are text.
  for (const f of state.fields) if (f.key in (state.sent ?? {}) && typeof state.sent[f.key] !== 'string') note('fail', 'it saves something that is not text');
}

async function own() {
  const file = join(dir, 'larakit.browser.mjs');
  if (!existsSync(file)) return;
  const tests = [];
  try { (await import(pathToFileURL(file))).default?.((name, run) => tests.push([name, run])); }
  catch (e) { return say('fail', `larakit.browser.mjs: ${message(e)}`); }
  if (!tests.length) return say('warn', 'larakit.browser.mjs has no tests');
  for (const [name, run] of tests) {
    state = empty();
    state.answers = { ...examples.api };
    const open = (place) => async (component, example = {}, { width, height, mode = 'light' } = {}) => {
      if (!names[place + 's'].includes(component)) throw new Error(`larakit.json lists no ${place} "${component}"`);
      const { answers } = state;
      state = Object.assign(empty(), { mode, answers });
      await show(screens[place](component, [example]), { width, height });
    };
    const tools = { column: open('column'), field: open('field'), widget: open('widget'), page: open('page'),
      /** What the plugin's server answers, such as answer('POST /thanks', { message: 'Hi' }) or with a status. */
      answer: (route, body, status = 200) => { state.answers[route] = [status, body]; },
      requests: () => state.requests,
      /** Presses Save and gives back the values that were sent. */
      save: async () => { state.sent = undefined; await page.click('[data-lk=save]'); for (const end = Date.now() + 3000; state.sent === undefined;) { if (Date.now() > end) throw new Error('nothing was saved'); await new Promise((r) => setTimeout(r, 20)); } return state.sent; },
    };
    for (const f of ['eval', 'wait', 'see', 'count', 'text', 'value', 'attribute', 'click', 'fill', 'press']) tools[f] = (...a) => page[f](...a);
    let timer;
    try {
      page.errors = [];
      await Promise.race([run(tools), new Promise((_, no) => { timer = setTimeout(() => no(new Error('it took over 20 seconds')), 20000); })]);
      await page.eval(() => new Promise((r) => setTimeout(r, 100))); // errors come a moment later
      if (page.errors.length) throw new Error(page.errors.join(', '));
      say('ok', `browser test: ${name}`);
    } catch (e) { say('fail', `browser test: ${name}: ${message(e)}`); if (/over 20 seconds|the browser stopped/.test(message(e))) return; }
    finally { clearTimeout(timer); }
  }
}

let browser;
try {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const limit = new Promise((_, no) => setTimeout(() => no(new Error('the browser does not answer')), 20000).unref());
  browser = await Promise.race([launch(path, profile), limit]);
  page = new Page(browser);
  await page.start(`http://127.0.0.1:${server.address().port}`);
  await page.goto('/admin');
  await page.settle();
  const broken = await page.eval(() => document.querySelector('[data-lk=plugin-problem]')?.innerText);
  if (broken) say('fail', `browser: ${m.script} does not start: ${page.errors.join(', ') || 'no reason was given'}`);
  else {
    if (page.errors.length) say('fail', `browser: ${page.errors.join(', ')}`);
    for (const n of names.columns) await check(`column "${n}"`, () => screens.column(n, [...values, ...(examples.columns?.[n] ?? [])]));
    for (const n of names.fields) await check(`field "${n}"`, () => screens.field(n, [...texts, ...(examples.fields?.[n] ?? [])]), field);
    for (const n of names.widgets) {
      const list = examples.widgets?.[n] ?? [];
      if (list.length) await check(`widget "${n}"`, () => screens.widget(n, list));
    }
    for (const n of names.pages) for (const e of examples.pages?.[n] ?? []) await check(`page "${n}${e.path ? '/' + e.path : ''}"`, () => screens.page(n, [e]));
    if (m.bars?.length) await check('bars', () => ['/admin#/elsewhere', '[data-lk=bar]', '[data-lk=bar]']);
    for (const part of m.replaces ?? []) await check(`replaced ${part}`, () => {
      state.cells = [{ title: 'Row 1' }, { title: 'Row 2' }];
      state.values = { title: 'Title', note: 'Note' };
      state.fields = [{ key: 'note', label: 'Note', type: 'textarea' }];
      state.widgets = [{ type: 'stats', data: { stats: [{ label: 'Posts', value: 3, note: '', screen: '' }] } }];
      return ['form', 'field', 'section', 'tabs', 'modal'].includes(part) ? ['/admin#/posts', '[data-lk=new]', 'dialog', true]
        : ['dashboard', 'widget', 'stat'].includes(part) ? ['/admin#/', '', 'body']
        : ['/admin#/posts', '', 'body'];
    });
    await own();
    for (const site of page.outside) say('warn', `browser: it asks ${site}, which many applications block`);
  }
} catch (e) { say('fail', `browser: ${message(e)}`); }
await browser?.close();
process.exit(0);
