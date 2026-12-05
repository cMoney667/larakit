import { t } from './i18n';

export type Look = { format?: 'date' | 'datetime' | 'time' | 'since' | 'number' | 'money'; decimals?: number; currency?: string; cents?: boolean; prefix?: string; suffix?: string; limit?: number; align?: 'center' | 'end'; noWrap?: boolean; copyable?: boolean; description?: boolean; toggleable?: boolean; hidden?: boolean; round?: boolean; size?: number; tooltip?: string; placeholder?: string; colors?: Record<string, string>; labels?: Record<string, string> };
export type Column = { key: string; label: string; type: string; props?: Record<string, unknown>; look?: Look; sortable: boolean; searchable: boolean };
export type Choice = { value: string | number | boolean; label: string; group?: string; description?: string; disabled?: boolean };
export type Choosing = { multiple?: boolean; searchable?: boolean; native?: boolean; clearable?: boolean; remote?: boolean; maxItems?: number; placeholder?: string; create?: { fields: Field[] } };
export type FileSettings = { accept?: string[]; maxSize: number; multiple?: boolean; maxFiles?: number; image?: boolean };
export type Field = { key: string; label: string; type: string; file?: FileSettings; props?: Record<string, unknown>; options?: Choice[]; select?: Choosing; default?: unknown; look?: FieldLook; visibleWhen?: Condition[]; requiredWhen?: Condition[]; disabledWhen?: Condition[]; hiddenOn?: string[]; disabledOn?: string[] };
/** Without values: the field has any. Runs here, so changing a field never asks the server. The server still validates. */
export type Condition = { field: string; values?: string[]; not?: boolean };
export type FieldLook = { helper?: string; hint?: string; placeholder?: string; prefix?: string; suffix?: string; hiddenLabel?: boolean; inlineLabel?: boolean; labelAbove?: boolean; autofocus?: boolean; readOnly?: boolean; required?: boolean; input?: string; inputMode?: string; autocomplete?: string; autocapitalize?: string; mask?: string; datalist?: string[]; revealable?: boolean; copyable?: boolean; step?: unknown; min?: unknown; max?: unknown; minLength?: number; maxLength?: number; rows?: number; autosize?: boolean; seconds?: boolean; inline?: boolean; grouped?: boolean; selectAll?: boolean; columns?: number; colors?: Record<string, string>; onColor?: string; offColor?: string; span?: number; toolbar?: string[] };
export type Place = { field: string } | Group;
export type Group = { type: 'section' | 'fieldset' | 'grid' | 'tabs' | 'tab'; heading?: string; description?: string; columns?: number; span?: number; collapsible?: boolean; collapsed?: boolean; aside?: boolean; compact?: boolean; visibleWhen?: Condition[]; items: Place[] };
export type FormLayout = { columns?: number; width?: 'sm' | 'md' | 'lg' | 'xl' | 'full'; items: Place[] };
export type Action = { name: string; label: string; confirm: string; danger: boolean; icon?: string; form?: Field[]; color?: string; iconOnly?: boolean; place?: 'menu' | 'row' };
/** How a row's View or Edit button looks. */
export type Button = { label?: string; icon?: string; color?: string; iconOnly?: boolean; noIcon?: boolean; inMenu?: boolean };
export type Link = { label: string; href: string; icon: string; post: boolean };
export type Notification = { id: string; title: string; body: string; icon: string; color: string; href: string; at: string; read: boolean };
export type Resource = { name: string; label: string; icon?: string; group?: string; badge?: boolean; pages?: MenuPage[]; globalSearch?: boolean; columns: Column[]; fields: Field[]; actions: Action[]; canCreate: boolean; form?: FormLayout; view?: boolean; headerActions?: Action[];
  filters?: Field[]; bulk?: Action[]; sort?: string; perPage?: number; perPages?: number[]; table?: { striped?: boolean; iconActions?: boolean; viewButton?: Button; editButton?: Button; textButtons?: boolean; poll?: number; empty?: string; emptyDescription?: string } };
export type Tokens = Record<string, string>;
export type Theme = { preset: string; mode: 'system' | 'light' | 'dark'; tokens: Tokens; light: Tokens; dark: Tokens; stylesheets: string[] };
export type Layout = { nav: 'side' | 'top'; topbar?: 'on' | 'off'; width: 'full' | 'narrow'; form: 'dialog' | 'drawer' | 'page'; groups?: 'fixed' | 'collapsible'; loadingDelay?: number };
export type Panel = { logo?: string; logoDark?: string; icons?: Record<string, string>; locale?: string; dir?: 'ltr' | 'rtl'; messages?: Record<string, string>; user?: { name: string; detail: string; avatar: string } | null; userMenu?: Link[]; links?: Link[]; notifications?: { poll: number } | null; protocol: number; name: string; theme: Theme; layout: Layout; dates: number; dashboard: Widget[]; pages: MenuPage[]; roles?: { icon: string } | null; preview?: { role: string; label: string } | null; plugins: { id: string; name: string; version: string; script: string; style: string; replaces: string[]; bars?: string[] }[]; resources: Resource[] };
/** A page in the menu: a plugin's, with a type, or the panel's own, with a name, widgets and actions. */
export type MenuPage = { type?: string; name?: string; label: string; icon?: string; group?: string; description?: string; actions?: Action[]; widgets?: Widget[]; form?: { fields: Field[]; items?: Place[]; columns?: number; canSave: boolean } };
export type Widget = { name: string; label: string; type: string; wide: boolean; poll: number; screen?: string; links?: { label: string; href: string }[] };
export type Stat = { label: string; value: unknown; note: string; screen: string; href?: string; icon?: string; color?: string; chart?: number[] };
export type Point = { label: string; value: number; href?: string };
export type Series = { label: string; values: number[] };
export type Chart = { labels: string[]; series: Series[]; hrefs?: string[] };
export type ListData = { columns: { key: string; label: string; type: string; props?: Record<string, unknown> | null; look?: Look }[]; rows: { id: string; cells: Record<string, unknown> }[] };
export type Row = { id: string; cells: Record<string, unknown>; can: { update: boolean; actions: string[]; bulk?: string[] } };
export type Page = { data: Row[]; total: number; page: number; lastPage: number };
export type RecordData = { id: string; version: string; values: Record<string, unknown> };

export const text = (v: unknown) => (v === null || v === undefined ? '' : String(v));
/** One value or several, as a list of texts. */
export const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : v === undefined || v === null || v === '' ? [] : [String(v)]);
export const fail = (e: unknown) => (e instanceof Error ? e.message : t('page.wentWrong'));

export class ApiError extends Error {
  constructor(public status: number, message: string, public errors: Record<string, string[]> = {}, public data?: unknown) { super(message); }
}
export const root = document.getElementById('larakit')!;
export const base = (root?.dataset.path ?? '') + '/api';

let delayMs = (() => {
  const n = Number(root?.dataset?.loadingDelay ?? 150);
  return Number.isFinite(n) && n >= 0 ? n : 150;
})();

// The role this tab looks at the panel as. It stays with the tab, and the server decides if it counts.
const asKey = 'larakit.as:' + base;
export const previewing = () => { try { return sessionStorage.getItem(asKey) ?? ''; } catch { return ''; } };
export const keepPreview = (role: string) => { try { if (role) sessionStorage.setItem(asKey, role); else sessionStorage.removeItem(asKey); } catch { /* No preview, then. */ } };
/** Starts or ends a preview, then opens the panel again at an address. */
export function preview(role: string, at: string) {
  keepPreview(role);
  history.replaceState(null, '', at);
  location.reload();
}

/** How long (in ms) before a loading placeholder appears. Fast responses show nothing. */
export const loadingDelay = () => delayMs;
export function setLoadingDelay(ms?: number) {
  if (typeof ms === 'number' && Number.isFinite(ms) && ms >= 0) delayMs = ms;
}

export async function api<T>(path: string, method = 'GET', body?: unknown, signal?: AbortSignal, version?: string): Promise<T> {
  const send = () => {
    const token = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='))?.slice(11);
    const headers: Record<string, string> = { Accept: 'application/json' };
    const form = body instanceof FormData;
    if (body !== undefined && !form) headers['Content-Type'] = 'application/json';
    if (version) headers['X-Larakit-Version'] = version;
    const as = previewing();
    if (as) headers['X-Larakit-As'] = as;
    if (token && method !== 'GET') headers['X-XSRF-TOKEN'] = decodeURIComponent(token);
    return fetch(base + path, { method, headers, signal, body: body === undefined ? undefined : form ? body : JSON.stringify(body) });
  };
  let res = await send();
  // An old token: any answer brings a new one, then it is tried once more.
  if (res.status === 419) {
    await fetch(base + '/panel', { headers: { Accept: 'application/json' }, signal }).catch(() => {});
    res = await send();
  }
  // A login page that the application sent us to is not an answer.
  if (res.redirected && !(res.headers.get('content-type') ?? '').includes('json')) throw new ApiError(401, t('page.signedOut'));
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 || res.status === 419) throw new ApiError(401, t('page.signedOut'), {}, data);
  if (!res.ok) throw new ApiError(res.status, data.message || t('form.requestFailed', { status: res.status }), data.errors, data);
  // Something changed, so the numbers in the menu may have too.
  if (method !== 'GET') dispatchEvent(new Event(changed));
  return data as T;
}

/** The event after a request that changed something. */
export const changed = 'larakit:changed';

/** Where to sign in again, when the server said. */
export const loginOf = (e: unknown) => (e instanceof ApiError && e.status === 401 && typeof (e.data as { login?: unknown })?.login === 'string' ? (e.data as { login: string }).login : '');
