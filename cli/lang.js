import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const localesDir = join(import.meta.dirname, 'locales');
const RTL = new Set(['ar', 'ckb', 'fa', 'he', 'ur']);

export function availableLocales() {
  return readdirSync(localesDir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5))
    .sort();
}

export function normalizeLocale(input, list = availableLocales()) {
  const norm = String(input ?? '').trim().replaceAll('-', '_').toLowerCase();
  return list.find((c) => c.toLowerCase() === norm);
}

export function listLocales() {
  const list = availableLocales();
  console.log(`${list.length} supported languages (* = RTL):\n`);
  console.log(list.map((c) => (RTL.has(c) ? `${c}*` : c)).join('  '));
}

export function publishLocales(cwd, requested, { dir, all, force } = {}) {
  const list = availableLocales();
  let chosen;
  if (all) {
    chosen = list;
  } else {
    if (!requested.length) {
      throw new Error('Specify one or more locales (such as "larakit lang publish tr") or pass --all.');
    }
    chosen = [];
    for (const raw of requested) {
      const code = normalizeLocale(raw, list);
      if (!code) {
        throw new Error(`Unknown locale "${raw}". Run "larakit lang list" to see all ${list.length} supported languages.`);
      }
      if (!chosen.includes(code)) chosen.push(code);
    }
  }

  const outDir = resolve(cwd, dir || join('lang', 'vendor', 'larakit'));
  mkdirSync(outDir, { recursive: true });
  const display = relative(cwd, outDir) || '.';
  const written = [];
  const skipped = [];

  for (const code of chosen) {
    const src = join(localesDir, `${code}.json`);
    const dest = join(outDir, `${code}.json`);
    if (existsSync(dest) && !force) {
      skipped.push(code);
      continue;
    }
    copyFileSync(src, dest);
    written.push(code);
  }

  if (written.length) {
    console.log(`Published ${written.length} locale file${written.length === 1 ? '' : 's'} to ${display}: ${written.join(', ')}`);
  }
  if (skipped.length) {
    console.log(`Skipped existing (pass --force to overwrite): ${skipped.join(', ')}`);
  }
}
