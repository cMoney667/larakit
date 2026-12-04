import { useEffect, useState } from 'react';
import { api, fail, type MenuPage } from './api';
import { Guard, page as component } from './plugins';

/** A page that a plugin brings. Larakit loads its data and shows what goes wrong. */
export function PluginPage({ page: { type, label }, path }: { page: MenuPage & { type: string }; path: string }) {
  const [data, setData] = useState<Record<string, unknown>>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    const stop = new AbortController();
    const [plugin, name] = type.split('/');
    setBusy(true);
    api<Record<string, unknown>>(`/plugins/${plugin}/pages/${name}`, 'GET', undefined, stop.signal)
      .then((d) => { setData(d); setError(''); setBusy(false); })
      .catch((e) => { if (!stop.signal.aborted) { setError(fail(e)); setBusy(false); } });
    return () => stop.abort();
  }, [type, again]);
  const Part = component(type);
  const problem = <p className="danger">This plugin does not work right now.</p>;
  const reload = () => setAgain((n) => n + 1);
  return (
    <div aria-busy={busy}>
      <div data-lk="toolbar" className="mb-6 flex flex-wrap items-center gap-3"><h1 data-lk="title" className="mr-auto text-2xl font-bold">{label}</h1></div>
      {error && <p role="alert" data-lk="error" className="danger mb-3 text-sm">{error} <button className="underline" onClick={reload}>Try again</button></p>}
      {!Part ? problem : data === undefined ? busy && <p className="muted">Loading…</p>
        : <Guard key={path} fallback={problem}><Part data={data} path={path} href={(p) => '#/' + type + (p ? '/' + p : '')} reload={reload} /></Guard>}
    </div>
  );
}
