import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import test from 'node:test';
import { details, usage } from './help.js';
import { ask, createView, multiselect, select, stripAnsi, visibleLen } from './view.js';

function fakeStreams({ isTTY = false, columns = 80 } = {}) {
  const input = new PassThrough();
  const output = new PassThrough();
  input.isRaw = false;
  input.setRawMode = (mode) => { input.isRaw = Boolean(mode); };
  output.isTTY = isTTY;
  output.columns = columns;
  let captured = '';
  output.on('data', (chunk) => { captured += chunk.toString('utf8'); });
  return { input, output, text: () => captured };
}

function feed(input, keys, delayMs = 8) {
  keys.forEach((chunk, i) => {
    setTimeout(() => { input.write(chunk); }, delayMs * (i + 1));
  });
}

test('createView renders intro, steps, timeline, and ANSI-safe boxes', async () => {
  const chunks = [];
  const view = createView((chunk) => chunks.push(chunk), { stream: { isTTY: false, columns: 72 } });
  view.intro('Install', 'Laravel Go');
  view.heading('Plan');
  view.kv([['Backend', 'Go 1.24'], ['Frontend', 'React']]);
  view.kv('Mode', 'dev');
  view.changes([{ action: 'create', file: 'admin/admin.go', why: 'panel definition' }]);
  const detail = await view.step('Build panel', async () => 'done in 12ms');
  assert.equal(detail, 'done in 12ms');
  view.warn('Check migration');
  view.box('Summary', [
    'All files were written cleanly.',
    'Run go run . to start the server.',
  ], { tone: 'success' });
  view.outro('Panel ready.');

  const out = chunks.join('');
  assert.match(out, /\[LARAKIT\]\s+Install\s+Laravel Go/);
  assert.match(out, /◇\s+Plan/);
  assert.match(out, /│\s+Backend\s+Go 1\.24/);
  assert.match(out, /│\s+Mode\s+dev/);
  assert.match(out, /│\s+create\s+admin\/admin\.go\s+\(panel definition\)/);
  assert.match(out, /✓\s+Build panel\s+done in 12ms/);
  assert.match(out, /▲\s+Check migration/);
  assert.match(out, /╭|╮/);
  assert.match(out, /╰─+╯/);
  assert.match(out, /└\s+Panel ready\./);

  // Box borders stay flush on every row.
  const boxRows = out.split('\n').filter((l) => l.length > 1 && l.startsWith('│') && l.endsWith('│'));
  assert.ok(boxRows.length >= 2);
  const widths = new Set(boxRows.map((row) => visibleLen(row)));
  assert.equal(widths.size, 1);
});

test('createView.step logs failure badge and rethrows', async () => {
  const chunks = [];
  const view = createView((chunk) => chunks.push(chunk), { stream: { isTTY: false, columns: 80 } });
  await assert.rejects(
    () => view.step('Compile', async () => { throw new Error('syntax error at line 4'); }),
    /syntax error at line 4/,
  );
  const out = chunks.join('');
  assert.match(out, /✗\s+Compile\s+syntax error at line 4/);
});

test('ask supports bordered text input, editing, validation retry, secret masking, and confirm', async () => {
  const chunks = [];
  const view = createView((chunk) => chunks.push(chunk), { stream: { isTTY: false, columns: 80 } });

  // Text with validation error then left-arrow + backspace + valid entry.
  {
    const { input, output, text } = fakeStreams({ isTTY: false });
    feed(input, ['\r', 'b', 'a', 'X', 'd', '\x1b[D', '\x7f', '\r']);
    const answer = await ask(view, {
      question: 'Panel path',
      placeholder: '/admin',
      check: (v) => (v.length >= 2 ? null : 'Too short'),
      input,
      output,
    });
    assert.equal(answer, 'bad');
    const out = stripAnsi(text());
    assert.match(out, /╭─+╮/);
    assert.match(out, /Too short/);
    const answered = chunks.join('');
    assert.match(answered, /✓\s+Panel path\n│\s+bad/);
  }

  // Secret input masks characters and leaves secret out of rendered frames.
  {
    const { input, output, text } = fakeStreams({ isTTY: false });
    feed(input, ['s', 'e', 'c', '\r']);
    const secret = await ask(view, {
      question: 'Admin password',
      kind: 'secret',
      fallback: 'random',
      input,
      output,
    });
    assert.equal(secret, 'sec');
    assert.doesNotMatch(stripAnsi(text()), /sec/);
    assert.match(stripAnsi(text()), /•••/);
    assert.match(chunks.join(''), /•••/);
  }

  // Confirm toggles on 'y' and rejects on Ctrl+C.
  {
    const { input, output } = fakeStreams({ isTTY: false });
    feed(input, ['y', '\r']);
    const ok = await ask(view, {
      question: 'Enable roles?',
      kind: 'confirm',
      fallback: false,
      input,
      output,
    });
    assert.equal(ok, true);
  }
  {
    const { input, output, text } = fakeStreams({ isTTY: false });
    feed(input, ['\x03']);
    await assert.rejects(
      () => ask(view, { question: 'Abort test', input, output }),
      (e) => e.cancelled === true,
    );
    assert.match(stripAnsi(text()), /Cancelled/);
  }
});

test('select moves cursor with arrows, clips wide hints flush, and returns chosen value', async () => {
  const chunks = [];
  const view = createView((chunk) => chunks.push(chunk), { stream: { isTTY: false, columns: 80 } });
  const { input, output, text } = fakeStreams({ isTTY: false, columns: 80 });
  feed(input, ['\x1b[B', '\x1b[B', '\x1b[A', '\r']);
  const chosen = await select(view, {
    question: 'Choose backend',
    options: [
      { value: 'go', label: 'Go', hint: 'fast native binary with an extra long hint that should clip cleanly inside the border' },
      { value: 'rust', label: 'Rust', hint: 'typed crate' },
      { value: 'both', label: 'Go & Rust', hint: 'dual backend' },
    ],
    input,
    output,
  });
  assert.equal(chosen, 'rust');
  const rendered = stripAnsi(text());
  assert.match(rendered, /❯ ● Go/);
  const rows = rendered.split('\n').filter((l) => l.startsWith('│') && l.endsWith('│'));
  assert.ok(rows.length >= 4);
  assert.equal(new Set(rows.map((r) => visibleLen(r))).size, 1);
  assert.match(chunks.join(''), /✓\s+Choose backend\n│\s+Rust/);
});

test('multiselect toggles options, enforces required, clips wide hints flush, and returns array', async () => {
  const chunks = [];
  const view = createView((chunk) => chunks.push(chunk), { stream: { isTTY: false, columns: 80 } });
  const { input, output, text } = fakeStreams({ isTTY: false, columns: 80 });
  // Press enter with nothing selected -> triggers required error; toggle first & third -> confirm.
  feed(input, ['\r', ' ', '\x1b[B', '\x1b[B', ' ', '\r']);
  const chosen = await multiselect(view, {
    question: 'Pick parts',
    required: true,
    options: [
      { value: 'button', label: 'button', hint: 'Panel buttons with a long description intended to test box border clipping' },
      { value: 'modal', label: 'modal', hint: 'Dialogs' },
      { value: 'toast', label: 'toast', hint: 'Toasts' },
    ],
    input,
    output,
  });
  assert.deepEqual(chosen, ['button', 'toast']);
  const rendered = stripAnsi(text());
  assert.match(rendered, /Select at least one option\./);
  const rows = rendered.split('\n').filter((l) => l.startsWith('│') && l.endsWith('│'));
  assert.ok(rows.length >= 4);
  assert.equal(new Set(rows.map((r) => visibleLen(r))).size, 1);
  assert.match(chunks.join(''), /✓\s+Pick parts\n│\s+button, toast/);
});

test('help usage and command details format cleanly', () => {
  const u = usage('0.5.2');
  assert.match(u, /\[LARAKIT\]\s+Larakit CLI v0\.5\.2/);
  assert.match(u, /Setup & Health/);
  assert.match(u, /Customization & AI/);
  assert.match(u, /Quickstart/);
  const d = details('install');
  assert.match(d, /\[LARAKIT\]\s+install/);
  assert.match(d, /larakit install/);
});
