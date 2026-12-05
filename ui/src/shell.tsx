import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, fail, root, type Link, type Notification, type Panel } from './api';
import { Menu } from './filters';
import { t as translate, useT } from './i18n';
import { Icon } from './icons';
import { complain, say } from './notice';
import { bars, Guard, replaces, Slot, type Parts } from './plugins';
import type { useTheme } from './theme';
import { shown } from './cell';
import { Search, searchable } from './search';

type Theme = ReturnType<typeof useTheme>;
type Place = 'topbar' | 'side';

async function post(href: string) {
  const token = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='))?.slice(11);
  try {
    const r = await fetch(href, { method: 'POST', headers: { Accept: 'text/html, application/json', ...(token ? { 'X-XSRF-TOKEN': decodeURIComponent(token) } : {}) } });
    const data = r.headers.get('content-type')?.includes('json') ? await r.json() : {};
    if (!r.ok) throw new Error(data.message || translate('form.requestFailed', { status: r.status }));
    if (r.redirected) location.href = r.url;
    else if (data.message) say(data.message);
    else location.reload();
  } catch (e) { complain(fail(e)); }
}

/** A link to another site opens in a new tab. */
function Anchor({ link: l, className, children, title }: { link: Link; className: string; children: ReactNode; title?: string }) {
  if (l.post) return <button type="button" className={className} title={title} onClick={() => post(l.href)}>{children}</button>;
  const out = l.href.startsWith('https://') ? { target: '_blank', rel: 'noreferrer' } : {};
  return <a href={l.href} className={className} title={title} {...out}>{children}</a>;
}

const initials = (name: string) => name.trim().split(/\s+/).filter(Boolean).map((w) => [...w][0]).filter((_, i, all) => i === 0 || i === all.length - 1).join('').toUpperCase();

function Avatar({ panel }: { panel: Panel }) {
  const { name, avatar } = panel.user!, [bad, setBad] = useState(false);
  return avatar && !bad ? <img src={avatar} alt="" className="size-8 shrink-0 rounded-full object-cover" onError={() => setBad(true)} />
    : <span aria-hidden="true" className="avatar grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold">{initials(name)}</span>;
}

function Modes({ theme: [, choose, choice] }: { theme: Theme }) {
  const t = useT();
  return <div role="group" aria-label={t('theme.label')} data-lk="mode" className="grid grid-cols-3 gap-1">
    {([['light', t('theme.light'), 'sun'], ['dark', t('theme.dark'), 'moon'], ['system', t('theme.system'), 'screen']] as const).map(([m, label, icon]) =>
      <button key={m} type="button" data-name={m} title={label} aria-label={label} aria-pressed={choice === m} className="tool seg mx-0 w-full" onClick={() => choose(m)}><Icon name={icon} /></button>)}
  </div>;
}

function UserMenu({ panel, theme, place, rail }: { panel: Panel; theme: Theme; place: Place; rail: boolean }) {
  const t = useT();
  const user = panel.user!, wide = place === 'side' && !rail;
  return <Menu name="user" title={t('user.menu')} width={240} button={wide ? 'tool w-full justify-start gap-3 px-2' : 'avatar-btn rounded-full'} pad="p-2"
    label={<><Avatar panel={panel} />{wide && <span className="min-w-0 flex-1 text-left"><span className="block truncate text-sm font-semibold">{user.name}</span>{user.detail && <span className="muted block truncate text-xs">{user.detail}</span>}</span>}</>}>
    <div className="border-b px-2 pb-3"><p className="truncate text-sm font-semibold">{user.name}</p>{user.detail && <p className="muted truncate text-xs">{user.detail}</p>}</div>
    {panel.theme.mode === 'system' && <div className="border-b py-2"><Modes theme={theme} /></div>}
    {(panel.userMenu ?? []).length > 0 && <ul className="pt-2">{panel.userMenu!.map((l) => <li key={l.label}><Anchor link={l} className="menu-item">{l.icon && <Icon name={l.icon} className="muted size-5" />}{l.label}</Anchor></li>)}</ul>}
  </Menu>;
}

const ago = (at: string) => shown(at, { format: 'since' });

function Bell({ poll }: { poll: number }) {
  const t = useT();
  const [list, setList] = useState<Notification[]>(), [unread, setUnread] = useState(0), [problem, setProblem] = useState('');
  const take = (a: { data: Notification[]; unread: number }) => { setList(a.data); setUnread(a.unread); setProblem(''); };
  const asked = useRef(0);
  // An older answer must not undo a newer one.
  const ask = (work: Promise<{ data: Notification[]; unread: number }>) => {
    const mine = ++asked.current;
    return work.then((a) => { if (mine === asked.current) take(a); }, (e) => { if (mine === asked.current) setProblem(fail(e)); });
  };
  const load = () => ask(api('/notifications'));
  const read = (body: object) => ask(api('/notifications/read', 'POST', body));
  useEffect(() => {
    load();
    if (!poll) return;
    const t = setInterval(() => { if (!document.hidden) load(); }, poll * 1000);
    return () => clearInterval(t);
  }, [poll]);
  const line = (n: Notification) => <>
    <span className={'grid size-9 shrink-0 place-items-center rounded-full ' + (n.color && ['gray', 'primary', 'info', 'success', 'warning', 'danger'].includes(n.color) ? 'tone-' + n.color : 'tone-gray')}><Icon name={n.icon || 'bell'} className="size-5" /></span>
    <span className="min-w-0 flex-1"><span className={'block text-sm break-words ' + (n.read ? '' : 'font-semibold')}>{n.title}{!n.read && <span className="sr-only"> {t('notifications.unreadTag')}</span>}</span>{n.body && <span className="muted block text-sm break-words">{n.body}</span>}<span className="muted block text-xs">{ago(n.at)}</span></span>
    {!n.read && <span aria-hidden="true" className="unread mt-2 size-2 shrink-0 rounded-full" />}
  </>;
  return <Menu name="notifications" title={unread ? t('notifications.unread', { count: unread }) : t('notifications.title')} width={380} button="tool relative" pad="p-0" onOpen={load}
    label={<><Icon name="bell" />{unread > 0 && <span data-lk="unread" className="count">{unread > 99 ? '99+' : unread}</span>}</>}>
    <div className="flex items-center gap-3 border-b px-4 py-3"><p className="mr-auto font-semibold">{t('notifications.title')}</p>{unread > 0 && <button type="button" data-lk="read-all" className="text-sm underline" onClick={() => read({ all: true })}>{t('notifications.markAll')}</button>}</div>
    {problem && <p role="alert" className="danger px-4 py-3 text-sm">{problem}</p>}
    {list?.length === 0 ? <div className="px-4 py-10 text-center"><Icon name="bell" className="muted mx-auto mb-2 size-8" /><p className="text-sm font-semibold">{t('notifications.empty')}</p><p className="muted text-sm">{t('notifications.emptyHint')}</p></div>
      : <ul data-lk="notification-list" className="divide-y">{list?.map((n) => {
        const seen = () => { if (!n.read) read({ ids: [n.id] }); }, look = 'menu-line flex w-full items-start gap-3 px-4 py-3 text-left';
        return <li key={n.id} data-lk="notification" data-unread={!n.read || undefined}>{n.href ? <a href={n.href} className={look} onClick={seen} {...(n.href.startsWith('https://') ? { target: '_blank', rel: 'noreferrer' } : {})}>{line(n)}</a>
          : n.read ? <div className={look}>{line(n)}</div> : <button type="button" className={look} title={t('notifications.markOne')} onClick={seen}>{line(n)}</button>}</li>;
      })}</ul>}
  </Menu>;
}

/** The buttons of plugins and the panel, the bell and the user menu. */
function Tools({ panel, theme, place, rail = false }: { panel: Panel; theme: Theme; place: Place; rail?: boolean }) {
  const t = useT();
  const [mode, choose] = theme;
  const buttons = <>
    {searchable(panel) && <Search panel={panel} wide={place === 'topbar'} />}
    {bars().map(([type, Part]) => <div key={type} data-lk="bar" data-name={type}><Guard fallback={null}><Part place={place} /></Guard></div>)}
    {panel.links?.map((l) => <Anchor key={l.label} link={l} className="tool" title={l.icon ? l.label : undefined}>{l.icon ? <><Icon name={l.icon} /><span className="sr-only">{l.label}</span></> : l.label}</Anchor>)}
    {!panel.user && panel.theme.mode === 'system' && <button type="button" data-lk="mode" className="tool" title={mode === 'dark' ? t('theme.toLight') : t('theme.toDark')} aria-label={mode === 'dark' ? t('theme.toLight') : t('theme.toDark')} onClick={() => choose(mode === 'dark' ? 'light' : 'dark')}><Icon name={mode === 'dark' ? 'sun' : 'moon'} /></button>}
    {panel.notifications && <Bell poll={panel.notifications.poll} />}
  </>;
  const user = panel.user && <UserMenu panel={panel} theme={theme} place={place} rail={rail} />;
  if (place === 'side') return <div data-lk="tools" className={'mt-auto flex flex-col gap-1 border-t p-3 ' + (rail ? 'items-center' : '')}><div className={'flex flex-wrap gap-1 empty:hidden ' + (rail ? 'flex-col items-center' : 'items-center')}>{buttons}</div>{user}</div>;
  return <div data-lk="tools" className="flex shrink-0 items-center gap-1 sm:gap-2">{buttons}{user}</div>;
}

function Brand({ panel, mode, rail }: { panel: Pick<Panel, 'name' | 'logo' | 'logoDark'>; mode: string; rail?: boolean }) {
  const logo = mode === 'dark' ? panel.logoDark || panel.logo : panel.logo;
  return <a href="#/" data-lk="brand" title={rail ? panel.name : undefined} className="flex min-w-0 items-center text-lg font-bold">{rail ? <span className="avatar grid size-9 place-items-center rounded-lg text-sm">{[...panel.name][0]}<span className="sr-only">{panel.name}</span></span> : logo ? <img src={logo} alt={panel.name} className="h-8 max-w-full" /> : <span className="truncate">{panel.name}</span>}</a>;
}

function Nav({ name, items, layout, mode, rail = false, logo, logoDark, collapsible }: Parts['nav']) {
  const top = layout === 'top', groups = [...new Set(items.map((i) => i.group ?? ''))].sort((a, b) => Number(a !== '') - Number(b !== ''));
  const brand = <Brand panel={{ name, logo: logo ?? '', logoDark: logoDark ?? '' }} mode={mode} rail={rail} />;
  // Groups folded away, remembered by the browser. The narrow menu and the top menu show every group.
  const [folded, setFolded] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(foldedKey) ?? '[]'); } catch { return []; } });
  const folds = !!collapsible && !top && !rail;
  const fold = (g: string) => {
    const now = folded.includes(g) ? folded.filter((x) => x !== g) : [...folded, g];
    setFolded(now);
    try { localStorage.setItem(foldedKey, JSON.stringify(now)); } catch { /* It is forgotten, nothing else. */ }
  };
  return <nav data-lk="nav" aria-label={translate('nav.main')} className={top ? 'flex min-w-0 flex-1 items-center gap-4' : 'flex min-h-0 flex-col'}>
    <div className={top ? 'max-w-40 shrink-0' : 'flex h-14 shrink-0 items-center ' + (rail ? 'justify-center' : 'px-5')}>{brand}</div>
    <div className={top ? 'flex min-w-0 items-center gap-1 overflow-x-auto p-1' : 'min-h-0 flex-1 overflow-y-auto p-3'}>
      {groups.map((g, n) => <Fragment key={g}>
        {g && !top && (rail ? n > 0 && <div className="mx-2 my-3 border-t" /> : folds
          ? <button type="button" data-lk="nav-group" aria-expanded={!folded.includes(g)} className={'nav-group muted flex w-full items-center gap-1 rounded-md px-3 pb-1.5 text-left text-[11px] font-semibold uppercase tracking-[0.06em] ' + (n ? 'pt-5' : 'pt-1')} onClick={() => fold(g)}>
            <span className="flex-1">{g}</span><Icon name="down" className={'size-3.5 transition-transform motion-reduce:transition-none ' + (folded.includes(g) ? '-rotate-90' : '')} /></button>
          : <p data-lk="nav-group" className={'muted px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] ' + (n ? 'pt-5' : 'pt-1')}>{g}</p>)}
        {items.filter((i) => (i.group ?? '') === g && !(folds && g && folded.includes(g))).map((i) => <a data-lk="nav-item" data-name={i.name} key={i.name} href={i.href} title={rail ? i.label : undefined} aria-current={i.current ? 'page' : undefined} className={'navlink flex items-center gap-2.5 text-sm font-medium whitespace-nowrap aria-[current]:font-semibold ' + (rail ? 'mb-0.5 justify-center p-2.5' : top ? 'px-3 py-1.5' : 'mb-0.5 px-3 py-1.5')}>
          {i.icon ? <Icon name={i.icon} className="size-4.5" /> : rail ? <span aria-hidden="true" className="grid size-4.5 place-items-center font-semibold">{[...i.label][0]}</span> : null}<span className={rail ? 'sr-only' : 'truncate'}>{i.label}</span>
          {i.badge ? <span data-lk="nav-badge" className={'badge tone-gray shrink-0 px-1.5 text-xs font-semibold tabular-nums ' + (rail ? 'sr-only' : 'ml-auto')}>{i.badge > 999 ? '999+' : i.badge}</span> : null}</a>)}
      </Fragment>)}
    </div>
  </nav>;
}

const Bar = ({ start, Tools }: Parts['topbar']) => <div data-lk="topbar" className="flex h-14 items-center gap-3 border-b px-4 sm:px-6"><div className="mr-auto flex min-w-0 items-center gap-2">{start}</div><Tools /></div>;

const key = `larakit:${root.dataset.path}:rail`, foldedKey = `larakit:${root.dataset.path}:folded`;
const narrow = matchMedia('(width < 48rem)');

/** Everything around a page. */
export function Shell({ panel, theme, items, name, children }: { panel: Panel; theme: Theme; items: Parts['nav']['items']; name: string; children: ReactNode }) {
  const [mode, choose] = theme, top = panel.layout.nav === 'top', bar = panel.layout.topbar !== 'off';
  const t = useT();
  const [small, setSmall] = useState(narrow.matches), [open, setOpen] = useState(false);
  const [kept, setKept] = useState(() => { try { return localStorage.getItem(key) === '1'; } catch { return false; } });
  const opener = useRef<HTMLButtonElement>(null), side = useRef<HTMLElement>(null);
  useEffect(() => {
    const change = () => { setSmall(narrow.matches); setOpen(false); }, shut = () => setOpen(false);
    narrow.addEventListener('change', change); addEventListener('hashchange', shut);
    return () => { narrow.removeEventListener('change', change); removeEventListener('hashchange', shut); };
  }, []);
  const drawer = small && open;
  useEffect(() => {
    if (!drawer) return;
    side.current?.querySelector<HTMLElement>('a, button')?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('keydown', esc);
    return () => { removeEventListener('keydown', esc); opener.current?.focus(); };
  }, [drawer]);
  // A plugin's menu does not know about the narrow form.
  const free = !replaces('nav'), rail = !small && free && kept;
  const turn = () => { setKept(!kept); try { localStorage.setItem(key, kept ? '' : '1'); } catch { /* It is forgotten, nothing else. */ } };
  const nav = (layout: 'side' | 'top') => <Slot part="nav" own={Nav} props={{ name: panel.name, items, layout, mode, onMode: panel.theme.mode === 'system' ? () => choose(mode === 'dark' ? 'light' : 'dark') : undefined, rail, logo: panel.logo, logoDark: panel.logoDark, collapsible: panel.layout.groups === 'collapsible' }} />;
  const toggle = small ? <button ref={opener} type="button" data-lk="menu" className="tool -ms-2" aria-label={t('nav.open')} aria-expanded={open} onClick={() => setOpen(true)}><Icon name="menu" /></button>
    : free && <button type="button" data-lk="rail" className="tool" title={rail ? t('nav.widen') : t('nav.narrow')} aria-label={rail ? t('nav.widen') : t('nav.narrow')} aria-expanded={!rail} onClick={turn}><Icon name="side" /></button>;
  // While a person types in a field, the tools must not start anew.
  const ToolsHere = useStable(() => <Tools panel={panel} theme={theme} place="topbar" />);
  const main = <main data-lk="main" data-name={name} className={'w-full min-w-0 p-4 sm:p-8 ' + (panel.layout.width === 'narrow' ? 'mx-auto max-w-5xl' : '')}>{children}</main>;
  if (top && !small) return <div data-lk="panel" data-nav="top" data-topbar={panel.layout.topbar} data-width={panel.layout.width} className="min-h-screen">
    <header className="surface-fill sticky top-0 z-20"><Slot part="topbar" own={Bar} props={{ start: nav('top'), Tools: ToolsHere }} /></header>{main}
  </div>;
  const start = <>{toggle}{small && <Brand panel={panel} mode={mode} />}</>;
  return <div data-lk="panel" data-nav={panel.layout.nav} data-topbar={panel.layout.topbar} data-width={panel.layout.width} className="min-h-screen md:flex">
    {drawer && <div aria-hidden="true" className="fixed inset-0 z-30 bg-black/50" onClick={() => setOpen(false)} />}
    <aside ref={side} data-lk="side" data-rail={rail || undefined} role={drawer ? 'dialog' : undefined} aria-modal={drawer || undefined} aria-label={drawer ? t('nav.main') : undefined} inert={small && !open}
      className={'surface-fill z-40 flex h-dvh shrink-0 flex-col border-e ' + (small ? 'fixed inset-y-0 start-0 w-72 max-w-[85vw] transition-transform motion-reduce:transition-none ' + (open ? '' : '-translate-x-full rtl:translate-x-full') : 'sticky top-0 ' + (rail ? 'w-18' : 'w-64'))}>
      <div className="flex min-h-0 flex-1 flex-col *:min-h-0">{nav('side')}</div>
      {!bar && !small && free && <div className={'flex px-3 pb-2 ' + (rail ? 'justify-center' : '')}>{toggle}</div>}
      {!bar && <Tools panel={panel} theme={theme} place="side" rail={rail} />}
    </aside>
    <div className="min-w-0 flex-1" inert={drawer}>
      {bar ? <header className="surface-fill sticky top-0 z-20"><Slot part="topbar" own={Bar} props={{ start, Tools: ToolsHere }} /></header>
        : small && <header data-lk="topbar" className="surface-fill sticky top-0 z-20 flex h-14 items-center gap-2 border-b px-4">{start}</header>}
      {main}
    </div>
  </div>;
}

/** A component that always draws the newest content and never starts anew. */
function useStable(draw: () => ReactNode) {
  const now = useRef(draw);
  now.current = draw;
  return useState(() => () => <>{now.current()}</>)[0];
}
