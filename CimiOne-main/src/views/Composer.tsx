import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUp, Paperclip, X } from 'lucide-react';
import type { ConversationReference } from '../data/types';
import { useStore } from '../store';
import { Button, cn } from '../ui';

function nextHint(s: ReturnType<typeof useStore>['state']) {
  if (!s.decisions.length) return null;
  const last = s.msgs.at(-1);
  if (last?.role === 'cimi' && last.choice && !last.choice.picked) return null;
  const lastUser = [...s.msgs].reverse().find((m) => m.role === 'user')?.text;
  const h = rawHint(s);
  return h === lastUser ? null : h;
}

function rawHint(s: ReturnType<typeof useStore>['state']) {
  if (s.stage >= 1 && !s.tasks.some((t) => t.kind === 'unify')) return '把蓝图里的产品名统一';
  const rev = s.tasks.find((t) => t.kind === 'revise');
  if (rev && (rev.status === 'review' || rev.status === 'running') && !rev.reviews.some((r) => r.result === 'changes')) return '补上授权到期的情况';
  return '今天我还要做什么？';
}

export function Composer({ placeholder, label, onSend, compact, actions, sendLabel = '发送' }: { placeholder?: string; label?: string; onSend?: (t: string) => void; compact?: boolean; actions?: ReactNode; sendLabel?: string }) {
  const { state: s, send, act } = useStore();
  const [localText, setLocalText] = useState('');
  const text = onSend ? localText : s.draft?.text ?? '';
  const focusRequest = !onSend ? s.draft?.n : undefined;
  const ta = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (focusRequest) ta.current?.focus();
  }, [focusRequest]);
  useEffect(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);
  const submit = (v = text) => {
    if (!v.trim()) return;
    if (onSend) {
      onSend(v.trim());
      setLocalText('');
    } else {
      send(v.trim(), true);
    }
  };
  const hint = !onSend && s.msgs.length > 0 ? nextHint(s) : null;
  return (
    <div className={cn('shrink-0', !compact && 'px-4 pb-4 sm:px-6')}>
      <div className={cn(!compact && 'mx-auto max-w-[720px]')}>
        {hint && !text && (
          <div className="mb-2 flex animate-fade items-center gap-2">
            <span className="text-[12px] text-ink-4">可以接着说</span>
            <button onClick={() => submit(hint)} className="inline-flex h-6 items-center gap-1 rounded-[7px] bg-white px-2 text-[12px] text-ink-2 shadow-ring transition-shadow hover:text-ink hover:shadow-raise">
              {hint}
            </button>
          </div>
        )}
        <div className="rounded-[14px] bg-white shadow-raise transition-shadow focus-within:shadow-[0_0_0_0.5px_rgb(0_0_0/0.14),0_4px_14px_-4px_rgb(0_0_0/0.12)]">
          <textarea
            ref={ta}
            rows={1}
            value={text}
            onChange={(e) => {
              const value = e.target.value;
              if (onSend) setLocalText(value);
              else act((d) => { d.draft = { ...d.draft, text: value, n: d.draft?.n ?? 0 }; });
            }}
            aria-label={label ?? placeholder ?? '主对话消息'}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }}
            placeholder={placeholder ?? '说说你想推进的事，或直接交代要交付的内容'}
            className="block w-full resize-none bg-transparent px-4 pt-3 text-[13.5px] leading-relaxed outline-none placeholder:text-ink-4"
          />
          <div className="flex items-end gap-1 px-2 pb-2 pt-1">
            {!onSend && <DraftReferences />}
            {actions}
            <button
              aria-label={sendLabel}
              title={sendLabel}
              disabled={!text.trim()}
              onClick={() => submit()}
              className="ml-auto inline-flex size-7 items-center justify-center rounded-[8px] bg-ink text-white transition-opacity disabled:opacity-20"
            >
              <ArrowUp size={15} strokeWidth={2.4} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DraftReferences() {
  const { state: s, act } = useStore();
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState('');
  const [linkInvalid, setLinkInvalid] = useState(false);
  const references = s.draft?.references ?? [];
  const append = (items: ConversationReference[]) => act((d) => {
    d.draft = { text: '', n: 0, ...d.draft, references: [...(d.draft?.references ?? []), ...items] };
  });
  return (
    <div className="min-w-0 flex-1">
      {references.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {references.map((reference, index) => (
            <li key={index} className="flex max-w-full items-center gap-1 rounded-md bg-fill px-1.5 py-0.5 text-[11.5px]">
              <span className="truncate" title={reference.title}>{reference.title}</span>
              <button type="button" className="shrink-0 rounded hover:bg-fill-2" aria-label={`移除 ${reference.title}`}
                onClick={() => act((d) => { if (d.draft) d.draft.references = d.draft.references?.filter((_, i) => i !== index); })}><X size={12} /></button>
            </li>
          ))}
        </ul>
      )}
      <Button type="button" size="sm" variant="ghost" icon={<Paperclip size={14} />} aria-expanded={open} onClick={() => setOpen(!open)}>添加资料</Button>
      {open && (
        <div className="mt-1 grid gap-2 rounded-lg bg-fill/70 p-2">
          <label className="grid gap-1 text-[12px]">添加文件<input type="file" multiple className="w-full min-w-0 text-[12px] file:mr-2 file:rounded file:border-0 file:bg-white file:px-2 file:py-1" onChange={(event) => {
            append(Array.from(event.target.files ?? [], (file) => ({ title: file.name })));
            event.currentTarget.value = '';
            setOpen(false);
          }} /></label>
          <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
            event.preventDefault();
            const url = URL.parse(link.trim());
            if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:')) {
              setLinkInvalid(true);
              return;
            }
            append([{ title: url.href, href: url.href }]);
            setLink('');
            setOpen(false);
          }}>
            <label className="grid min-w-32 flex-1 gap-1 text-[12px]">添加链接
              <input value={link} onChange={(event) => { setLink(event.target.value); setLinkInvalid(false); }} placeholder="https://…" className="min-w-0 rounded-md border border-line-2 bg-white px-2 py-1.5" />
            </label>
            <Button size="sm" type="submit" disabled={!link.trim()}>添加链接</Button>
          </form>
          {linkInvalid && <p className="text-[12px] text-fail">请输入以 https:// 或 http:// 开头的链接。</p>}
        </div>
      )}
    </div>
  );
}
