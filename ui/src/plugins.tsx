import * as React from 'react';
import { api as request, type Action, type Button, type Layout, type Place, type Panel, type Row } from './api';
import { t } from './i18n';

export type Props = Record<string, unknown>;
export type ColumnProps = { value: unknown; row: Record<string, unknown>; props: Props };
export type FieldProps = { id: string; value: string; onChange: (value: string) => void; invalid: boolean; describedBy?: string; props: Props };
export type WidgetProps = { data: Record<string, unknown> };
/** `path` is what follows the page in the address, `href` makes a link to such a path. */
export type PageProps = { data: Record<string, unknown>; path: string; href: (path?: string) => string; reload: () => void };
export type BarProps = { place: 'topbar' | 'side' };
export type Request = { method?: string; body?: unknown; signal?: AbortSignal };

/** The parts of the UI that a plugin can replace, and what each gets. This is public API: only add to it. */
export type Parts = {
  nav: { name: string; items: { name: string; label: string; href: string; current: boolean; icon?: string; group?: string; badge?: number }[]; layout: Layout['nav']; mode: 'light' | 'dark'; onMode?: () => void; rail?: boolean; logo?: string; logoDark?: string;
    /** Whether a click on a group's heading folds it away. */
    collapsible?: boolean };
  /** `start` is the menu or the button that opens it, `Tools` the buttons, the bell and the user menu. */
  topbar: { start: React.ReactNode; Tools: React.ComponentType };
  table: { resource: string; columns: { key: string; label: string; type: string; sortable: boolean; align?: 'center' | 'end'; noWrap?: boolean }[]; rows: Row[]; loading: boolean; actions: Action[]; sort: string;
    onSort: (key: string) => void; onEdit: (id: string) => void; onView?: (id: string) => void; onAction: (id: string, action: string) => void; Cell: React.ComponentType<{ column: string; row: Row }>;
    /** The pages of each record, in the ⋮ menu: `onPage` opens one. */
    pages?: { name: string; label: string; icon?: string }[]; onPage?: (id: string, page: string) => void;
    /** The chosen ids. `row.can.bulk` says whether a row can be chosen. Without bulk actions nothing can. */
    selected: string[]; onSelect: (ids: string[]) => void; empty: { heading: string; description: string }; striped: boolean; iconActions?: boolean;
    /** How the View and Edit buttons look. */
    viewButton?: Button; editButton?: Button };
  form: { resource: string; id: string | null; fields: { key: string; label: string; type: string }[]; Field: React.ComponentType<{ name: string }>;
    /** Where the fields are: `{field}` or a group with `items`. Only what is shown. `wrong` are the fields with an error. */
    layout: { columns: number; items: Place[]; spans: Record<string, number>; wrong: string[] } };
  dashboard: { widgets: { name: string; label: string; type: string; wide: boolean }[]; Widget: React.ComponentType<{ name: string }> };
  loading: { kind: 'panel' | 'table' | 'form' | 'widget' | 'page' | 'inline'; widgetType?: string; columns?: number };
  empty: { heading: string; description: string; resource?: string };
};
export type Part = keyof Parts;
type Replacement<P extends Part> = React.ComponentType<Parts[P] & { Default: React.ComponentType<Parts[P]> }>;
const replaced = new Map<Part, Replacement<never>>();

/** Draws a part of the UI: a plugin's, or Larakit's own when there is none or it breaks. */
export function Slot<P extends Part>({ part, own: Own, props }: { part: P; own: React.ComponentType<Parts[P]>; props: Parts[P] }) {
  const Theirs = replaced.get(part) as React.ComponentType<object> | undefined;
  return Theirs ? <Guard fallback={<Own {...props} />}><Theirs {...{ ...props, Default: Own }} /></Guard> : <Own {...props} />;
}

/** What a plugin's script gets. This is public API: only add to it. */
export type Api = {
  version: 1;
  React: typeof React;
  column: (name: string, component: React.ComponentType<ColumnProps>) => void;
  field: (name: string, component: React.ComponentType<FieldProps>) => void;
  widget: (name: string, component: React.ComponentType<WidgetProps>) => void;
  page: (name: string, component: React.ComponentType<PageProps>) => void;
  /** A button, or anything small, in the topbar. Without a topbar it is below the side menu. */
  bar: (name: string, component: React.ComponentType<BarProps>) => void;
  replace: <P extends Part>(part: P, component: Replacement<P>) => void;
  /** Asks one of the plugin's own routes, such as `/hello`. Fails with `status`, `message` and `errors`. */
  api: (path: string, request?: Request) => Promise<unknown>;
};

const parts = { column: new Map<string, React.ComponentType<ColumnProps>>(), field: new Map<string, React.ComponentType<FieldProps>>(), widget: new Map<string, React.ComponentType<WidgetProps>>(), page: new Map<string, React.ComponentType<PageProps>>(), bar: new Map<string, React.ComponentType<BarProps>>() };
export const bars = () => [...parts.bar];
export const replaces = (part: Part) => replaced.has(part);
export const column = (type: string) => parts.column.get(type);
export const field = (type: string) => parts.field.get(type);
export const widget = (type: string) => parts.widget.get(type);
export const page = (type: string) => parts.page.get(type);

const limit = <T,>(work: Promise<T>) => Promise.race([work, new Promise<never>((_, no) => setTimeout(() => no(new Error(t('page.tooLong'))), 10000))]);

/** Loads every plugin. One that fails is named in the answer, and the panel works without it. */
export async function load(panel: Panel): Promise<string[]> {
  const failed: string[] = [];
  await Promise.all(panel.plugins.map(async (p) => {
    if (p.style) {
      const link = document.createElement('link');
      link.rel = 'stylesheet'; link.href = p.style; link.dataset.plugin = p.id;
      document.head.appendChild(link);
    }
    if (!p.script) return;
    const own = <T,>(map: Map<string, T>) => (name: string, component: T) => { map.set(p.id + '/' + name, component); };
    const api: Api = { version: 1, React, column: own(parts.column), field: own(parts.field), widget: own(parts.widget), page: own(parts.page), bar: own(parts.bar),
      api: async (path, { method, body, signal } = {}) => {
        // A path such as /../../posts would leave the plugin's own routes.
        if (!path.startsWith('/') || !new URL('http://x/plugins/' + p.id + path).pathname.startsWith('/plugins/' + p.id + '/')) throw new Error('A path starts with / and stays below the plugin.');
        return request('/plugins/' + p.id + path, method, body, signal);
      },
      replace: (part, component) => {
        if (!p.replaces.includes(part)) throw new Error(`larakit.json does not list "${part}" in replaces.`);
        replaced.set(part, component as Replacement<never>);
      } };
    try {
      const start = async () => (await import(/* @vite-ignore */ p.script)).default(api);
      await limit(start());
    } catch (e) { console.error(`Larakit plugin ${p.id}:`, e); failed.push(p.name); }
  }));
  return failed;
}

/** Shows `fallback` when a plugin's component breaks, so the page around it stays. */
export class Guard extends React.Component<{ fallback: React.ReactNode; children: React.ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(e: unknown) { console.error('Larakit plugin component:', e); }
  render() { return this.state.broken ? this.props.fallback : this.props.children; }
}
