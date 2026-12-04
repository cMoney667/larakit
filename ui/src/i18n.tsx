import { createContext, useContext, type ReactNode } from 'react';
import en from '../locales/en.json';

export type Dir = 'ltr' | 'rtl';
export type Messages = Record<string, string>;

type State = { locale: string; bcp47: string; dir: Dir; messages: Messages };

const fallback: Messages = en;
const RTL = new Set(['ar', 'ckb', 'fa', 'he', 'ur']);

export const toBcp47 = (code: string) => (code || 'en').replace(/_/g, '-');

let current: State = { locale: 'en', bcp47: 'en', dir: 'ltr', messages: {} };

export function setI18n(locale = 'en', dir?: Dir, messages: Messages = {}) {
  const clean = locale || 'en';
  const resolvedDir: Dir = dir === 'rtl' || dir === 'ltr' ? dir : RTL.has(clean.split(/[-_]/)[0]) ? 'rtl' : 'ltr';
  const bcp47 = toBcp47(clean);
  current = { locale: clean, bcp47, dir: resolvedDir, messages };
  if (typeof document !== 'undefined') {
    document.documentElement.lang = bcp47;
    document.documentElement.dir = resolvedDir;
  }
}

export function t(key: string, vars?: Record<string, string | number>): string {
  const raw = current.messages[key] ?? fallback[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

export function intlLocale(): string | undefined {
  return current.bcp47 || undefined;
}

const I18nContext = createContext<State>(current);

export function I18nProvider({ locale = 'en', dir, messages = {}, children }: { locale?: string; dir?: Dir; messages?: Messages; children: ReactNode }) {
  setI18n(locale, dir, messages);
  return <I18nContext value={current}>{children}</I18nContext>;
}

export function useI18n() {
  return useContext(I18nContext);
}

export function useT() {
  useContext(I18nContext);
  return t;
}
