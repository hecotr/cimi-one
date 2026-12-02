import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Check, ChevronLeft, ChevronRight, FileText, Folder, Search, SquareCheck,
} from 'lucide-react';
import { STAGES, inboxItems, useStore } from '../store';
import type { Route } from '../data/types';
import { PROJECTS } from '../data/seed';
import { Button, CimiMark, Dot, Kbd, cn } from '../ui';

export function Sidebar() {
  const { state: s, go } = useStore();
  return (
    <aside aria-label="Cimi One 原型控制" className="relative z-20 flex shrink-0 items-center gap-2 px-1 pb-2 min-[980px]:w-[152px] min-[980px]:flex-col min-[980px]:items-stretch min-[980px]:px-2 min-[980px]:pt-2">
      <button onClick={() => go({ view: 'home' })} className="flex shrink-0 items-center gap-1.5 rounded-md px-1.5 py-1.5 text-left hover:bg-fill" aria-label="返回工作台">
        <CimiMark size={20} />
        <span className="text-[13px] font-semibold">Cimi One</span>
      </button>
      <a href="./" data-design-scenario className="rounded-md px-2 py-1.5 text-[12px] text-ink-2 hover:bg-fill">返回个人工作空间</a>
      <button type="button" data-design-review aria-haspopup="dialog" className="rounded-md px-2 py-1.5 text-left text-[12px] text-ink-2 hover:bg-fill">设计对照</button>
      <div className="ml-auto flex min-w-0 items-center gap-1 min-[980px]:ml-0 min-[980px]:mt-auto min-[980px]:flex-col min-[980px]:items-stretch">
        {!s.setupHidden && <SetupEntry />}
        <ClockCard />
      </div>
    </aside>
  );
}

function SetupEntry() {
  const { state: s, act } = useStore();
  const steps = [
    { id: 'kb', label: '连接企业知识库' },
    { id: 'feishu', label: '连接飞书空间' },
    { id: 'vdi', label: '连接本地 VDI' },
    { id: 'hub', label: '从 Agent Hub 引入常用 Agent' },
    { id: 'quiet', label: '设置免打扰时段' },
  ];
  const done = s.setupDone.length;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!s.setupOpen) return;
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) act((d) => void (d.setupOpen = false)); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [s.setupOpen, act]);
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => act((d) => void (d.setupOpen = !d.setupOpen))}
        className="w-full shrink-0 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-fill"
      >
        <div className="flex items-center text-[12.5px] text-ink-2">
          完成设置
          <span className="ml-auto hidden tabular-nums text-ink-3 min-[980px]:inline">{done}/{steps.length}</span>
        </div>
        <div className="mt-1.5 hidden h-1 overflow-hidden rounded-full bg-fill-2 min-[980px]:block">
          <div className="h-full rounded-full bg-run transition-all" style={{ width: `${(done / steps.length) * 100}%` }} />
        </div>
      </button>
      {s.setupOpen && (
        <div className="absolute right-0 top-full z-30 mt-2 w-[min(272px,90vw)] animate-rise rounded-xl bg-white p-1.5 shadow-pop min-[980px]:bottom-full min-[980px]:left-0 min-[980px]:top-auto min-[980px]:mb-2">
          <div className="px-2.5 pb-1 pt-2 text-[13px] font-medium">完成设置</div>
          <div className="px-2.5 pb-2 text-[12px] text-ink-3">都可以跳过，用到时 Cimi 会再提醒你。</div>
          {steps.map((st) => {
            const ok = s.setupDone.includes(st.id);
            return (
              <div key={st.id} className="flex h-9 items-center gap-2.5 rounded-[8px] px-2.5 hover:bg-fill/70">
                <span className={cn('inline-flex size-4 items-center justify-center rounded-full', ok ? 'bg-ink text-white' : 'shadow-[inset_0_0_0_1.5px_var(--color-ink-4)]')}>
                  {ok && <Check size={10} strokeWidth={3} />}
                </span>
                <span className={cn('text-[12.5px]', ok ? 'text-ink-3 line-through decoration-ink-4' : 'text-ink')}>{st.label}</span>
                {!ok && (
                  <button
                    onClick={() => act((d) => { d.setupDone.push(st.id); if (d.setupDone.length === 5) { d.setupHidden = true; d.setupOpen = false; } })}
                    className="ml-auto text-[12px] font-medium text-ink-2 hover:text-ink"
                  >
                    {st.id === 'hub' ? '添加' : '设置'}
                  </button>
                )}
              </div>
            );
          })}
          <div className="mt-1 flex justify-end border-t border-line px-1 pt-1.5">
            <Button size="sm" variant="ghost" onClick={() => act((d) => { d.setupHidden = true; d.setupOpen = false; })}>全部跳过</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function ClockCard() {
  const { state: s, setStage } = useStore();
  const st = STAGES[s.stage];
  return (
    <div className="rounded-[11px] bg-white p-1 shadow-ring min-[980px]:p-2.5">
      <div className="flex items-center gap-1">
        <span className="caps hidden min-[980px]:inline">走查时间</span>
        <span className="whitespace-nowrap pl-1 text-[11.5px] text-ink-2 min-[980px]:hidden">{st.label}</span>
        <div className="ml-auto flex">
          <button aria-label="上一时段" disabled={s.stage === 0} onClick={() => setStage(s.stage - 1)} className="inline-flex size-6 items-center justify-center rounded-[6px] text-ink-3 hover:bg-fill hover:text-ink disabled:opacity-30">
            <ChevronLeft size={14} />
          </button>
          <button aria-label="下一时段" disabled={s.stage === STAGES.length - 1} onClick={() => setStage(s.stage + 1)} className="inline-flex size-6 items-center justify-center rounded-[6px] text-ink-3 hover:bg-fill hover:text-ink disabled:opacity-30">
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
      <div className="mt-0.5 hidden items-baseline gap-1.5 min-[980px]:flex">
        <span className="text-[13px] font-medium">{st.label}</span>
        <span className="text-[12px] tabular-nums text-ink-3">{s.clock}</span>
      </div>
      <div className="mt-1 hidden text-[12px] leading-snug text-ink-3 min-[980px]:block">{st.hint}</div>
      <div className="mt-2 hidden gap-1 min-[980px]:flex">
        {STAGES.map((x, i) => (
          <button key={x.key} aria-label={x.label} onClick={() => setStage(i)} className={cn('h-1 flex-1 rounded-full transition-colors', i <= s.stage ? 'bg-ink' : 'bg-fill-2 hover:bg-ink-4')} />
        ))}
      </div>
    </div>
  );
}

export function TopBar({ left, right }: { left: ReactNode; right?: ReactNode }) {
  const { act } = useStore();
  return (
    <header className="flex h-12 shrink-0 items-center gap-1.5 border-b border-line px-3 sm:gap-3 sm:px-5">
      <div className="flex min-w-0 flex-1 items-center gap-2">{left}</div>
      <div className="flex items-center gap-1.5">
        {right}
        <button onClick={() => act((d) => void (d.palette = true))} aria-label="查找" className="flex h-8 shrink-0 items-center gap-1.5 rounded-md px-1.5 text-ink-2 hover:bg-fill">
          <Search size={15} /><span className="hidden sm:inline">查找</span>
        </button>
      </div>
    </header>
  );
}

export function Crumbs({ items }: { items: { label: string; to?: Route }[] }) {
  const { go } = useStore();
  return (
    <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
      {items.map((it, i) => (
        <span key={i} className="flex min-w-0 items-center gap-1.5">
          {i > 0 && <span className="text-ink-4">/</span>}
          {it.to ? (
            <button onClick={() => go(it.to!)} className="truncate text-ink-3 hover:text-ink">{it.label}</button>
          ) : (
            <span className="truncate font-medium text-ink">{it.label}</span>
          )}
        </span>
      ))}
    </div>
  );
}

export function InboxList() {
  const { state: s, go, openSheet, act } = useStore();
  const items = inboxItems(s);
  const choices = s.msgs.filter((m) => m.role === 'cimi' && m.choice && !m.choice.picked);
  return (
    <div>
      <h2 className="mb-2.5 text-[14px] font-semibold">需要你处理 <span className="ml-1 text-xs font-normal text-ink-3">{items.length + choices.length}</span></h2>
      {items.length + choices.length === 0 && <p className="text-[12px] text-ink-3">没有需要你处理的事。</p>}
      {choices.map((message) => (
        <div key={message.id} className="mb-2 flex items-center gap-2 rounded-lg border border-line p-2.5">
          <Dot tone="wait" />
          <span className="min-w-0 flex-1 break-words text-[12.5px]">{message.text}</span>
          <Button size="sm" onClick={() => act((d) => { d.route = { view: 'home' }; d.highlight = message.id; })}>去选择</Button>
        </div>
      ))}
      {items.map((item) => (
        <div key={item.key} className="mb-2 flex items-center gap-2 rounded-lg border border-line p-2.5">
          <Dot tone={item.tone} />
          <div className="min-w-0 flex-1">
            <div className="break-words text-[12.5px] font-medium">{item.title}</div>
            <div className="break-words text-[12px] text-ink-3">{item.kind} · {item.note}</div>
          </div>
          <Button size="sm" onClick={() => ('sheet' in item ? openSheet(item.sheet) : go(item.route))}>{item.action}</Button>
        </div>
      ))}
    </div>
  );
}

export function Toast() {
  const { state: s } = useStore();
  if (!s.toast) return null;
  return (
    <div key={s.toast.id} className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-rise">
      <div className="flex items-center gap-2 rounded-[10px] bg-ink px-3.5 py-2 text-[12.5px] text-white shadow-pop">
        <SquareCheck size={14} className="text-white/70" />
        {s.toast.text}
      </div>
    </div>
  );
}

export function Palette() {
  const { state: s, act, go } = useStore();
  const open = s.palette;
  const [q, setQ] = useState('');
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); act((d) => void (d.palette = !d.palette)); }
      if (e.key === 'Escape') act((d) => { d.palette = false; d.sheet = null; d.setupOpen = false; });
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [act]);
  if (!open) return null;
  const all: { label: string; note: string; icon: ReactNode; to: Route }[] = [
    ...s.tasks.map((t) => ({ label: t.title, note: '任务', icon: <SquareCheck size={14} />, to: { view: 'task', id: t.id } as Route })),
    ...s.artifacts.map((a) => ({ label: a.title, note: '产物', icon: <FileText size={14} />, to: { view: 'artifact', id: a.id } as Route })),
    ...PROJECTS.map((p) => ({ label: p.name, note: '项目', icon: <Folder size={14} />, to: { view: 'project', id: p.id } as Route })),

  ];
  const list = all.filter((x) => x.label.toLowerCase().includes(q.toLowerCase())).slice(0, 8);
  const close = () => { act((d) => void (d.palette = false)); setQ(''); };
  return (
    <div className="fixed inset-0 z-50 flex justify-center bg-black/10 px-3 pt-[14vh] animate-fade" onMouseDown={close}>
      <div className="h-fit w-full max-w-[520px] animate-rise overflow-hidden rounded-[14px] bg-white shadow-pop" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex h-12 items-center gap-2.5 border-b border-line px-4">
          <Search size={15} className="text-ink-3" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索任务、产物、项目或页面" className="flex-1 bg-transparent text-[14px] outline-none placeholder:text-ink-4"
            onKeyDown={(e) => { if (e.key === 'Enter' && list[0]) { go(list[0].to); close(); } }} />
          <Kbd>Esc</Kbd>
        </div>
        <div className="p-1.5">
          {list.map((x, i) => (
            <button key={i} onClick={() => { go(x.to); close(); }} className={cn('flex h-9 w-full items-center gap-2.5 rounded-[8px] px-2.5 text-left text-[13px] hover:bg-fill', i === 0 && 'bg-fill/70')}>
              <span className="text-ink-3">{x.icon}</span>
              <span className="truncate">{x.label}</span>
              <span className="ml-auto text-[12px] text-ink-4">{x.note}</span>
            </button>
          ))}
          {list.length === 0 && <div className="px-3 py-6 text-center text-[12.5px] text-ink-3">没有找到匹配的内容</div>}
        </div>
      </div>
    </div>
  );
}
