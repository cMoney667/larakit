// Finds a Chrome-like browser on this computer and drives it. No package is needed.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { delimiter, join } from 'node:path';

/** The path of a browser, or undefined. LARAKIT_BROWSER comes first. */
export function find(env = process.env, platform = process.platform) {
  if (env.LARAKIT_BROWSER) return env.LARAKIT_BROWSER;
  const mac = ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser'], win = ['Google\\Chrome\\Application\\chrome.exe', 'Microsoft\\Edge\\Application\\msedge.exe', 'Chromium\\Application\\chrome.exe'];
  const linux = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser'];
  const all = platform === 'darwin' ? ['/Applications', join(env.HOME ?? '', 'Applications')].flatMap((d) => mac.map((n) => `${d}/${n}.app/Contents/MacOS/${n}`))
    : platform === 'win32' ? [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).flatMap((d) => win.map((n) => d + '\\' + n))
    : (env.PATH ?? '').split(delimiter).flatMap((d) => linux.map((n) => join(d, n)));
  return all.find((p) => existsSync(p));
}

/** Starts the browser with an empty profile. It can reach this computer only. */
export async function launch(path, profile) {
  const args = ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync',
    '--disable-background-networking', '--disable-component-update', '--use-mock-keychain', '--password-store=basic', '--mute-audio', '--hide-scrollbars', '--lang=en-US',
    '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'];
  // The browser refuses to run as root with its sandbox, as in many containers.
  if (process.getuid?.() === 0) args.push('--no-sandbox');
  const child = spawn(path, [...args, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
  let last = 0, rest = '', stderr = '', over;
  const waiting = new Map(), listeners = new Set();
  const stop = (why) => { over ??= why; for (const { no } of waiting.values()) no(new Error(over)); waiting.clear(); };
  child.stderr.setEncoding('utf8').on('data', (t) => { stderr = (stderr + t).slice(-2000); });
  child.on('error', (e) => stop(`the browser does not start: ${e.message}`));
  child.on('exit', (code) => stop(`the browser stopped (${code})\n${stderr.trim()}`));
  child.stdio[3].on('error', () => {});
  child.stdio[4].setEncoding('utf8').on('data', (t) => {
    const parts = (rest + t).split('\0');
    rest = parts.pop();
    for (const p of parts) {
      const m = JSON.parse(p), job = waiting.get(m.id);
      if (!job) { if (m.method) for (const f of listeners) f(m); continue; }
      waiting.delete(m.id);
      if (m.error) job.no(new Error(`${job.method}: ${m.error.message}`)); else job.yes(m.result);
    }
  });
  const send = (method, params = {}, sessionId) => new Promise((yes, no) => {
    if (over) return no(new Error(over));
    waiting.set(++last, { yes, no, method });
    child.stdio[3].write(JSON.stringify({ id: last, method, params, sessionId }) + '\0');
  });
  const close = () => new Promise((done) => {
    if (child.exitCode !== null || child.signalCode !== null || over) return done();
    const timer = setTimeout(() => child.kill('SIGKILL'), 3000);
    child.on('exit', () => { clearTimeout(timer); done(); });
    send('Browser.close').catch(() => {});
  });
  const { targetInfos } = await send('Target.getTargets');
  let target = targetInfos.find((t) => t.type === 'page')?.targetId;
  target ??= (await send('Target.createTarget', { url: 'about:blank' })).targetId;
  const { sessionId } = await send('Target.attachToTarget', { targetId: target, flatten: true });
  return { close, send: (method, params) => send(method, params, sessionId), on: (f) => listeners.add((m) => m.sessionId === sessionId && f(m.method, m.params)) };
}
