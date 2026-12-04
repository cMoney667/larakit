// Steers one page of the browser, as a person would: real clicks and real keys.
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const keys = { Enter: ['Enter', 13, '\r'], Tab: ['Tab', 9], Escape: ['Escape', 27], Backspace: ['Backspace', 8], Delete: ['Delete', 46], Home: ['Home', 36], End: ['End', 35], PageUp: ['PageUp', 33], PageDown: ['PageDown', 34],
  ArrowLeft: ['ArrowLeft', 37], ArrowUp: ['ArrowUp', 38], ArrowRight: ['ArrowRight', 39], ArrowDown: ['ArrowDown', 40], ' ': ['Space', 32, ' '] };

export class Page {
  errors = [];
  outside = [];
  constructor(browser) {
    this.browser = browser;
    // Built code has short class names that say nothing.
    const note = (text) => { const t = text.replace(/^(Uncaught (\(in promise\) )?)?(?!\w*Error:)[\w$]{1,3}: /, ''); if (!this.errors.includes(t)) this.errors.push(t); };
    browser.on((method, p) => {
      if (method === 'Runtime.exceptionThrown') note((p.exceptionDetails.exception?.description ?? p.exceptionDetails.text).split('\n')[0]);
      else if (method === 'Runtime.consoleAPICalled' && p.type === 'error' && String(p.args[0]?.value).startsWith('Larakit plugin')) note((p.args[1]?.description ?? String(p.args[1]?.value)).split('\n')[0]);
      else if (method === 'Network.requestWillBeSent' && /^(https?|wss?):/.test(p.request.url) && !p.request.url.startsWith(this.origin)) { const u = new URL(p.request.url).origin; if (!this.outside.includes(u)) this.outside.push(u); }
      else if (method === 'Page.javascriptDialogOpening') browser.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
    });
  }
  async start(origin) {
    this.origin = origin;
    for (const d of ['Page', 'Runtime', 'Network', 'Accessibility']) await this.browser.send(d + '.enable');
  }
  /** Runs a function in the page and gives back what it returns. */
  async eval(fn, ...args) {
    const r = await this.browser.send('Runtime.evaluate', { expression: `(${fn})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description ?? r.exceptionDetails.text).split('\n')[0]);
    return r.result.value;
  }
  /** Waits until a function in the page gives something true. */
  async until(what, fn, ...args) {
    for (const end = Date.now() + 3000; ;) {
      const v = await this.eval(fn, ...args).catch((e) => { if (/SyntaxError|not a valid selector/.test(e.message)) throw e; });
      if (v) return v;
      if (Date.now() > end) throw new Error(`${what}${this.errors.length ? ' (' + this.errors[0] + ')' : ''}`);
      await pause(30);
    }
  }
  wait(selector) { return this.until(`nothing matches ${selector}`, (s) => !!document.querySelector(s), selector); }
  see(text) { return this.until(`"${text}" is not on the page`, (t) => document.body.innerText.includes(t), text); }
  count(selector) { return this.eval((s) => document.querySelectorAll(s).length, selector); }
  async text(selector) { await this.wait(selector); return this.eval((s) => document.querySelector(s).innerText.trim(), selector); }
  async value(selector) { await this.wait(selector); return this.eval((s) => document.querySelector(s).value, selector); }
  async attribute(selector, name) { await this.wait(selector); return this.eval((s, n) => document.querySelector(s).getAttribute(n), selector, name); }
  async click(selector) {
    await this.wait(selector);
    const [x, y] = await this.until(`${selector} can't be clicked: it is hidden, off or below something else`, (s) => {
      const el = document.querySelector(s);
      if (el.disabled) return;
      el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, top = r.width && r.height && document.elementFromPoint(x, y);
      return top && (el.contains(top) || top.contains(el)) ? [x, y] : undefined;
    }, selector);
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await this.browser.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 });
  }
  /** Puts a value in a field, in place of what it has. */
  async fill(selector, text) {
    await this.wait(selector);
    const direct = await this.eval((s, v) => {
      const el = document.querySelector(s);
      el.focus();
      if (el instanceof HTMLSelectElement || (el instanceof HTMLInputElement && ['range', 'color', 'date', 'time', 'month', 'week', 'datetime-local'].includes(el.type))) {
        const proto = el instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement;
        Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, v); // React listens to the event
        for (const e of ['input', 'change']) el.dispatchEvent(new Event(e, { bubbles: true }));
        return true;
      }
      if (el.select) el.select();
      else if (el.isContentEditable) getSelection().selectAllChildren(el);
      else throw new Error(s + ' can not be filled');
    }, selector, String(text));
    if (direct) return;
    if (text === '') return this.press('Backspace');
    await this.browser.send('Input.insertText', { text: String(text) });
  }
  /** Presses a key, such as Enter, ArrowDown or a. */
  async press(key) {
    if (!keys[key] && [...key].length !== 1) throw new Error(`"${key}" is not a key that can be pressed`);
    const [code, windowsVirtualKeyCode, text = [...key].length === 1 ? key : undefined] = keys[key] ?? [undefined, key.toUpperCase().charCodeAt(0)];
    await this.browser.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode, text });
    await this.browser.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode });
  }
  async goto(path, { width = 1280, height = 800 } = {}) {
    await this.browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    // Away first, so that the same address with another # loads anew too.
    await this.browser.send('Page.navigate', { url: 'about:blank' });
    await this.until('the page does not open', () => location.href === 'about:blank');
    this.errors = [];
    const r = await this.browser.send('Page.navigate', { url: this.origin + path });
    if (r.errorText) throw new Error(`the page does not open: ${r.errorText}`);
    await this.until('the panel does not start', () => document.querySelector('[data-lk=panel]') && true);
  }
  /** Waits until loading and drawing are over. */
  async settle() {
    await this.until('it does not finish loading', () => !document.querySelector('[aria-busy=true]'));
    await this.eval(() => new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 120)));
  }
}
