import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

const work = mkdtempSync(join(tmpdir(), 'larakit-'));
after(() => rmSync(work, { recursive: true }));
const cli = (cwd, ...args) => {
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'plugin', ...args], { cwd, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
};
let n = 0;
const make = (change) => {
  const id = `p${n++}`;
  assert.equal(cli(work, 'new', id).code, 0);
  const dir = join(work, `larakit-${id}`);
  change?.(dir);
  return cli(dir, 'test', '--skip', 'go,rust,browser');
};
const js = (body) => (dir) => writeFileSync(join(dir, 'assets/plugin.js'), body);
const json = (change) => (dir) => {
  const path = join(dir, 'larakit.json'), m = JSON.parse(readFileSync(path));
  change(m);
  writeFileSync(path, JSON.stringify(m));
};
const start = (body) => `export default ({ React, column, field, widget, page, replace, api }) => {
  const h = React.createElement, good = () => h('input', { id: 'larakit-test', 'aria-invalid': true, 'aria-describedby': 'larakit-error' });
  ${body}
};`;
const part = (p, page = 'good') => start(`column('color', good); widget('hello', good); page('hello', ${page}); field('color', good); ${p}`);

const replaces = (name, body) => (dir) => {
  json((m) => { m.replaces = [name]; })(dir);
  js(part(`replace('${name}', ${body});`))(dir);
};

test('a new plugin passes', () => {
  const { code, out } = make();
  assert.equal(code, 0, out);
  assert.match(out, /skip {2}go, as you asked/);
  assert.doesNotMatch(out, /FAIL|warn/);
});

for (const [title, want, change] of [
  ['broken JSON', /can't be read/, (d) => writeFileSync(join(d, 'larakit.json'), '{')],
  ['id', /id must be lowercase/, json((m) => { m.id = 'A/b'; })],
  ['protocol', /protocol must be 1/, json((m) => { m.protocol = 2; })],
  ['typo', /"colums" is not a known name/, json((m) => { m.colums = []; })],
  ['file', /assets\/gone.js is missing/, json((m) => { m.script = 'gone.js'; })],
  ['path', /must be the name of a file/, json((m) => { m.style = '../larakit.json'; })],
  ['no script', /but no script/, json((m) => { delete m.script; })],
  ['not added', /lists the widget "more", but/, json((m) => { m.widgets.push('more'); })],
  ['not listed', /adds the column "color", but/, json((m) => { m.columns = []; })],
  ['unknown part', /"footer" in replaces is not a part/, json((m) => { m.replaces = ['footer']; })],
  ['part not listed', /adds the replaced nav, but/, js(part('replace("nav", good);'))],
  ['part not added', /lists the replaced nav, but/, json((m) => { m.replaces = ['nav']; })],
  ['part breaks', /replaced table: it breaks/, replaces('table', '({ rows }) => h("b", null, rows[0].id)')],
  ['page not listed', /adds the page "more", but/, js(part('page("more", good);'))],
  ['page not added', /lists the page "more", but/, json((m) => { m.pages.push('more'); })],
  ['page breaks', /page "hello": it breaks/, (d) => writeFileSync(join(d, 'larakit.test.json'), '{"pages":{"hello":[{"data":{}}]}}') || js(part('', '({ data }) => h("p", null, data.none.x)'))(d)],
  ['syntax', /plugin.js: /, js('export default (')],
  ['no default', /default export/, js('export const a = 1;')],
  ['import', /"react" can't be imported/, js('import "react"; export default () => {};')],
  ['Node module', /"node:fs" can't be imported/, js('import "node:fs"; export default () => {};')],
  ['outside', /outside of assets/, js('import "../x.js"; export default () => {};')],
  ['Node global', /process is not defined/, js('export default () => process.exit();')],
  ['throws', /plugin.js: oops/, js('export default () => { throw new Error("oops"); };')],
  ['not a component', /is not a component/, js(part('column("color", 5);'))],
  ['never ready', /over 10 seconds/, js('export default () => new Promise(() => {});')],
  ['endless loop', /took too long/, js('export default () => { for (;;); };')],
  ['endless drawing', /took too long/, js(part('column("color", () => { for (;;); });'))],
  ['column breaks on null', /column "color": it breaks: .*\(with null\)/s, js(part('column("color", ({ value }) => h("b", null, value.length));'))],
  ['label', /label is not connected/, js(part('field("color", () => h("input"));'))],
  ['widget example', /widget "hello": it breaks/, js(part('widget("hello", ({ data }) => h("p", null, data.none.x));'))],
]) test(`found: ${title}`, () => {
  const { code, out } = make(change);
  assert.equal(code, 1, out);
  assert.match(out, want);
});

for (const [title, want, change] of [
  ['needs a browser to start', /uses document while it starts/, js('document.title; export default () => {};')],
  ['needs a browser to draw', /uses window while it draws/, js(part('column("color", () => h("b", null, window.x));'))],
  ['field left out', /replaced form: it leaves out status/, replaces('form', '({ Field }) => h(Field, { name: "title" })')],
  ['menu item left out', /replaced nav: it leaves out posts/, replaces('nav', () => null)],
  ['accessibility', /does not set aria-invalid/, js(part('field("color", ({ id }) => h("input", { id }));'))],
  ['no example', /add what its server code answers/, (d) => writeFileSync(join(d, 'larakit.test.json'), '{}')],
  ['other site', /another site/, (d) => writeFileSync(join(d, 'assets/plugin.css'), '@import "https://example.com/a.css";')],
]) test(`pointed out: ${title}`, () => {
  const { code, out } = make(change);
  assert.equal(code, 0, out);
  assert.match(out, want);
});

test('hooks work', () => {
  const { code, out } = make(js(part('column("color", () => { const [n] = React.useState(1); React.useEffect(() => document.title); return n; });')));
  assert.equal(code, 0, out);
  assert.match(out, /ok {4}column "color"/);
});

test('replaced parts can be wrapped', () => {
  for (const name of ['nav', 'table', 'form', 'dashboard']) {
    const { code, out } = make(replaces(name, '({ Default, ...props }) => h("div", null, h(Default, props))'));
    assert.equal(code, 0, out);
    assert.match(out, new RegExp(`ok {4}replaced ${name}`));
    assert.doesNotMatch(out, /warn/);
  }
});

test('a language without code fails', () => {
  assert.equal(cli(work, 'new', 'only', '--lang', 'go').code, 0);
  const dir = join(work, 'larakit-only');
  json((m) => { m.languages = ['rust']; })(dir);
  const { code, out } = cli(dir, 'test');
  assert.equal(code, 1);
  assert.match(out, /Cargo.toml is missing/);
  assert.match(out, /go.mod is here/);
});

test('a plugin inside a Go application is tested with it', () => {
  assert.equal(cli(work, 'new', 'inside', '--lang', 'go').code, 0);
  const app = join(work, 'app'), dir = join(app, 'admin', 'reports');
  mkdirSync(join(app, 'admin'), { recursive: true });
  writeFileSync(join(app, 'go.mod'), 'module example.com/app\n\ngo 1.21\n');
  renameSync(join(work, 'larakit-inside'), dir);
  for (const f of readdirSync(dir)) if (/\.(go|mod|sum)$/.test(f)) rmSync(join(dir, f));
  writeFileSync(join(dir, 'reports.go'), 'package reports\n\ntype Plugin struct{}\n\nfunc (Plugin) Check() error { return nil }\n');
  writeFileSync(join(dir, 'reports_test.go'), 'package reports\n\nimport "testing"\n\nfunc TestPlugin(t *testing.T) {\n\tif err := (Plugin{}).Check(); err != nil {\n\t\tt.Fatal(err)\n\t}\n}\n');
  const { code, out } = cli(dir, 'test', '--skip', 'browser');
  assert.equal(code, 0, out);
  assert.match(out, /ok {4}go: the plugin is part of the application in \.\.\/\.\./);
  assert.match(out, /ok {4}go test -count=1 \.\/admin\/reports\/\.\.\./);
  assert.doesNotMatch(out, /FAIL|warn/);
});

test('new refuses what it can not make', () => {
  for (const args of [['../x'], ['1a'], ['a--b'], ['ok', '--lang', 'php'], ['ok', '--module', 'x y'], ['ok', '--local', work], ['ok', '--skip', 'go'], ['only']]) {
    assert.equal(cli(work, 'new', ...args).code, 2, args.join(' '));
  }
});

test('lang list and lang publish follow Laravel vendor conventions', () => {
  const run = (cwd, ...args) => {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, 'larakit.js'), 'lang', ...args], { cwd, encoding: 'utf8' });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  const listed = run(work, 'list');
  assert.equal(listed.code, 0, listed.out);
  assert.match(listed.out, /64 supported languages/);
  assert.match(listed.out, /\bar\*/);
  assert.match(listed.out, /\bpt_BR\b/);

  const app = join(work, 'lang-app');
  mkdirSync(app);
  const pub = run(app, 'publish', 'tr', 'pt-br');
  assert.equal(pub.code, 0, pub.out);
  const trFile = join(app, 'lang/vendor/larakit/tr.json');
  const brFile = join(app, 'lang/vendor/larakit/pt_BR.json');
  assert.equal(JSON.parse(readFileSync(trFile, 'utf8'))['nav.logout'], 'Oturumu kapat');
  assert.ok(JSON.parse(readFileSync(brFile, 'utf8'))['nav.dashboard']);

  // Existing files are preserved unless --force is passed.
  writeFileSync(trFile, '{"nav.dashboard":"Custom"}\n');
  const skip = run(app, 'publish', 'tr');
  assert.equal(skip.code, 0, skip.out);
  assert.match(skip.out, /Skipped existing/);
  assert.equal(JSON.parse(readFileSync(trFile, 'utf8'))['nav.dashboard'], 'Custom');

  const forced = run(app, 'publish', 'tr', '--force');
  assert.equal(forced.code, 0, forced.out);
  assert.equal(JSON.parse(readFileSync(trFile, 'utf8'))['form.save'], 'Kaydet');
});
