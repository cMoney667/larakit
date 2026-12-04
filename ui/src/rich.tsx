import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons';
import { useT } from './i18n';

const ALLOWED_TAGS = new Set(['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'a', 'hr', 'div', 'span']);
const SAFE_HREF = /^(https?:|mailto:|\/|#)/i;

const DEFAULT_TOOLBAR = ['bold', 'italic', 'underline', 'strike', 'h2', 'h3', 'bulletList', 'orderedList', 'quote', 'code', 'link', 'undo', 'redo', 'clear'];

/** Sanitizes rich HTML strictly to safe prose tags and safe URLs. */
export function sanitizeHtml(html: string): string {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return html.replace(/<[^>]+>/g, '');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const clean = (node: Node): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.textContent ?? '');
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const el = node as Element, tag = el.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object' || tag === 'embed' || tag === 'svg' || tag === 'form') return null;
    const frag = document.createDocumentFragment();
    for (const child of [...el.childNodes]) {
      const next = clean(child);
      if (next) frag.appendChild(next);
    }
    if (!ALLOWED_TAGS.has(tag)) return frag;
    const out = document.createElement(tag);
    if (tag === 'a') {
      const href = (el.getAttribute('href') ?? '').trim();
      if (SAFE_HREF.test(href)) {
        out.setAttribute('href', href);
        if (/^https?:/i.test(href)) {
          out.setAttribute('target', '_blank');
          out.setAttribute('rel', 'noopener noreferrer');
        }
      }
    }
    out.appendChild(frag);
    return out;
  };
  const wrap = document.createElement('div');
  for (const child of [...doc.body.childNodes]) {
    const next = clean(child);
    if (next) wrap.appendChild(next);
  }
  return wrap.innerHTML;
}

type ToolDef = { id: string; labelKey: string; icon: string; run: () => void };

/** Built-in accessible rich text editor with sanitization and configurable toolbar. */
export function RichEditor({ id, value, set, invalid, describedBy, required, readOnly, placeholder, toolbar }: {
  id: string; value: string; set: (v: string) => void; invalid: boolean; describedBy?: string; required?: boolean; readOnly?: boolean; placeholder?: string; toolbar?: string[];
}) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);
  const last = useRef(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || focused) return;
    if (el.innerHTML !== value) {
      const safe = sanitizeHtml(value);
      el.innerHTML = safe;
      last.current = safe;
    }
  }, [value, focused]);

  const emit = () => {
    const el = ref.current;
    if (!el) return;
    const textOnly = (el.textContent ?? '').trim();
    const raw = textOnly || /<(img|hr|br|li|pre|blockquote)/i.test(el.innerHTML) ? el.innerHTML : '';
    const next = raw ? sanitizeHtml(raw) : '';
    if (next !== last.current) {
      last.current = next;
      set(next);
    }
  };

  const exec = (cmd: string, arg?: string) => {
    if (readOnly) return;
    ref.current?.focus();
    document.execCommand(cmd, false, arg);
    emit();
  };

  const toggleBlock = (tag: string) => {
    if (readOnly) return;
    ref.current?.focus();
    const current = document.queryCommandValue('formatBlock').toLowerCase();
    document.execCommand('formatBlock', false, current === tag ? '<p>' : `<${tag}>`);
    emit();
  };

  const insertLink = () => {
    if (readOnly) return;
    const url = prompt(t('rich.linkPrompt'), 'https://');
    if (url === null) return;
    const trimmed = url.trim();
    if (!trimmed) exec('unlink');
    else if (SAFE_HREF.test(trimmed)) exec('createLink', trimmed);
  };

  const tools: Record<string, ToolDef> = {
    bold: { id: 'bold', labelKey: 'rich.bold', icon: 'bold', run: () => exec('bold') },
    italic: { id: 'italic', labelKey: 'rich.italic', icon: 'italic', run: () => exec('italic') },
    underline: { id: 'underline', labelKey: 'rich.underline', icon: 'underline', run: () => exec('underline') },
    strike: { id: 'strike', labelKey: 'rich.strike', icon: 'strike', run: () => exec('strikeThrough') },
    h2: { id: 'h2', labelKey: 'rich.h2', icon: 'h2', run: () => toggleBlock('h2') },
    h3: { id: 'h3', labelKey: 'rich.h3', icon: 'h3', run: () => toggleBlock('h3') },
    bulletList: { id: 'bulletList', labelKey: 'rich.bulletList', icon: 'list', run: () => exec('insertUnorderedList') },
    orderedList: { id: 'orderedList', labelKey: 'rich.orderedList', icon: 'list-ordered', run: () => exec('insertOrderedList') },
    quote: { id: 'quote', labelKey: 'rich.quote', icon: 'quote', run: () => toggleBlock('blockquote') },
    code: { id: 'code', labelKey: 'rich.code', icon: 'code', run: () => toggleBlock('pre') },
    link: { id: 'link', labelKey: 'rich.link', icon: 'link', run: insertLink },
    undo: { id: 'undo', labelKey: 'rich.undo', icon: 'undo', run: () => exec('undo') },
    redo: { id: 'redo', labelKey: 'rich.redo', icon: 'redo', run: () => exec('redo') },
    clear: { id: 'clear', labelKey: 'rich.clear', icon: 'remove-formatting', run: () => exec('removeFormat') },
  };

  const activeTools = (toolbar?.length ? toolbar : DEFAULT_TOOLBAR).map((name) => tools[name]).filter(Boolean);

  return (
    <div data-lk="rich-editor" className="rich-editor input !p-0" aria-invalid={invalid || undefined}>
      {!readOnly && (
        <div role="toolbar" aria-label={t('rich.bold')} className="rich-toolbar flex flex-wrap items-center gap-0.5 border-b px-2 py-1.5">
          {activeTools.map((tool) => (
            <button key={tool.id} type="button" data-lk={'rich-' + tool.id} title={t(tool.labelKey)} aria-label={t(tool.labelKey)}
              className="rich-btn" onMouseDown={(e) => e.preventDefault()} onClick={tool.run}>
              <Icon name={tool.icon} className="size-4" />
            </button>
          ))}
        </div>
      )}
      <div
        ref={ref}
        id={id}
        role="textbox"
        aria-multiline="true"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        aria-required={required || undefined}
        contentEditable={!readOnly}
        suppressContentEditableWarning
        data-placeholder={placeholder}
        className="rich-body rich-content min-h-36 max-h-96 overflow-y-auto px-3.5 py-2.5 text-sm focus:outline-none"
        onFocus={() => setFocused(true)}
        onBlur={() => { setFocused(false); emit(); }}
        onInput={emit}
        onPaste={(e) => {
          e.preventDefault();
          const html = e.clipboardData.getData('text/html');
          if (html) {
            document.execCommand('insertHTML', false, sanitizeHtml(html));
          } else {
            document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
          }
          emit();
        }}
      />
    </div>
  );
}

/** Read-only view of rich editor HTML. */
export function RichView({ html }: { html: string }) {
  return <div data-lk="rich-view" className="rich-content text-sm" dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />;
}
