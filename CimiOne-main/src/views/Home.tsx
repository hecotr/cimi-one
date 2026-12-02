import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowRight, Bookmark, Check, CircleUser, CornerDownRight, FileText, Folder, GitBranch, Radar, SlidersHorizontal, Target, Undo2,
} from 'lucide-react';
import { STAGES, getTask, useStore } from '../store';
import type { AwayRow, Chip, FocusItem, Msg, Route, Watch } from '../data/types';
import { Button, Card, CimiMark, Dot, StatusIcon, cn, statusLabel } from '../ui';
import { TopBar } from './Shell';
import { TaskWorkerLinks } from './Workers';
import { Composer } from './Composer';

export function Home({ active }: { active: boolean }) {
  const { state: s } = useStore();
  return (
    <div className={cn('min-h-0 min-w-0 flex-1 flex-col', active ? 'flex' : 'hidden')}>
      <TopBar
        left={
          <>
            <span className="text-[14px] font-semibold">工作台</span>
            <span className="text-[12.5px] tabular-nums text-ink-3">{STAGES[s.stage].day} {s.clock}</span>
          </>
        }
      />
      <Thread active={active} />
      {s.msgs.length > 0 && <Composer />}
    </div>
  );
}

/* ---------------- 本周概况 ---------------- */

export function Overview() {
  const { state: s, go } = useStore();
  const active = s.focus.filter((f) => f.status === 'active');
  const priorities = active.filter((f) => f.kind === 'focus');
  const self = active.filter((f) => f.kind === 'self');
  const watches = s.watches.filter((w) => w.status !== 'ended');
  const delegated = s.tasks.filter((t) => t.status !== 'cancelled' && t.status !== 'done');
  return (
    <div className="space-y-4">
      <OverviewSection title="当前重点" empty={!priorities.length}>
        {priorities.map((f) => <FocusRow key={f.id} f={f} />)}
      </OverviewSection>
      <OverviewSection title="本人事项" empty={!self.length}>
        {self.map((f) => <SelfRow key={f.id} f={f} />)}
      </OverviewSection>
      <OverviewSection title="已委托任务" empty={!delegated.length}>
        {delegated.map((t) => (
          <button key={t.id} onClick={() => go({ view: 'task', id: t.id })} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-fill">
            <StatusIcon status={t.status} size={14} />
            <span className="min-w-0 flex-1 break-words">{t.title}</span>
            <span className="shrink-0 text-[12px] text-ink-3">{statusLabel[t.status]}</span>
          </button>
        ))}
      </OverviewSection>
      <OverviewSection title="持续关注" empty={!watches.length}>
        {watches.map((w) => <WatchRow key={w.id} w={w} />)}
      </OverviewSection>
    </div>
  );
}

function OverviewSection({ title, empty, children }: { title: string; empty: boolean; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-1.5 font-medium">{title}</h3>
      {empty ? <p className="text-[12px] text-ink-3">暂无{title}</p> : <Card className="space-y-1 p-1">{children}</Card>}
    </section>
  );
}

function RowShell({ icon, title, meta, status, statusTone, actions, onClick, tint, children }: {
  icon: React.ReactNode; title: string; meta: string; status?: React.ReactNode; statusTone?: string; actions?: React.ReactNode; onClick?: () => void; tint?: string; children?: React.ReactNode;
}) {
  return (
    <div className="rounded-[9px] px-2.5">
      <div className="flex items-start gap-2 py-2">
        <span className={cn('inline-flex size-[22px] shrink-0 items-center justify-center rounded-[6px]', tint ?? 'bg-fill text-ink-2')}>{icon}</span>
        <div className="min-w-0 flex-1">
          {onClick ? <button className="break-words text-left font-medium hover:underline" onClick={onClick}>{title}</button> : <p className="break-words font-medium">{title}</p>}
          <p className="text-[12px] text-ink-3">{meta}</p>
          {status && <div className={cn('mt-1 text-[12px]', statusTone ?? 'text-ink-2')}>{status}</div>}
          {actions && <div className="mt-1 flex flex-wrap items-center gap-0.5">{actions}</div>}
        </div>
      </div>
      {children}
    </div>
  );
}

function FocusRow({ f }: { f: FocusItem }) {
  const { state: s, act } = useStore();
  const ending = s.endingFocus === f.id;
  const [editing, setEditing] = useState(false);
  return (
    <RowShell icon={<Target size={12} />} tint="bg-cimi-soft text-cimi" title={f.title} meta={`本周重点 · ${f.due}`}
      status={projectNameShort(f.project)} statusTone="text-ink-3"
      actions={!ending && <>
        <Button size="sm" variant="ghost" onClick={() => setEditing(!editing)}>调整重点</Button>
        <Button size="sm" variant="ghost" onClick={() => act((d) => void (d.endingFocus = f.id))}>结束</Button>
      </>}>
      {editing && !ending && (
        <form className="mb-2 ml-7 flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          act((d) => {
            const item = d.focus.find((x) => x.id === f.id)!;
            item.due = String(fields.get('due')).trim() || item.due;
            item.priority = fields.get('priority') as FocusItem['priority'];
          });
          setEditing(false);
        }}>
          <label className="grid gap-1 text-xs">时间<input name="due" defaultValue={f.due} required className="w-32 rounded-md border border-line-2 px-2 py-1" /></label>
          <label className="grid gap-1 text-xs">优先级<select name="priority" defaultValue={f.priority ?? 'normal'} className="rounded-md border border-line-2 px-2 py-1"><option value="high">高</option><option value="normal">普通</option><option value="low">低</option></select></label>
          <Button size="sm" type="submit">保存</Button>
        </form>
      )}
      {ending && (
        <div className="mb-2 ml-8 flex animate-rise flex-wrap items-center gap-2 rounded-[9px] bg-fill/80 px-3 py-2">
          <span className="text-[12.5px] text-ink-2">结束后，关联的接口关注要继续吗？</span>
          <span className="ml-auto flex gap-1.5">
            <Button size="sm" variant="ghost" onClick={() => act((d) => void (d.endingFocus = null))}>取消</Button>
            <Button size="sm" onClick={() => act((d) => endFocus(d, f.id, false))}>一起结束</Button>
            <Button size="sm" variant="primary" onClick={() => act((d) => endFocus(d, f.id, true))}>继续关注</Button>
          </span>
        </div>
      )}
    </RowShell>
  );
}

const projectNameShort = (id: string) => (id === 'cimi-one' ? 'Cimi One' : id === 'cimi-harness' ? 'Cimi Harness' : '');

function endFocus(d: any, id: string, keepWatch: boolean) {
  const f = d.focus.find((x: FocusItem) => x.id === id);
  f.status = 'done';
  d.endingFocus = null;
  if (!keepWatch) d.watches.forEach((w: Watch) => { if (w.project === f.project) w.status = 'ended'; });
  else d.watches.forEach((w: Watch) => { if (w.project === f.project) w.until = '直到你结束'; });
  d.toast = { id: d.seq++, text: keepWatch ? '本周重点已结束，接口关注继续' : '本周重点和关注都已结束' };
}

function SelfRow({ f }: { f: FocusItem }) {
  const { state: s, act } = useStore();
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState('');
  const linked = f.taskIds.map((id) => getTask(s, id)).filter(Boolean);
  const save = () => {
    if (val.trim()) act((d) => { const x = d.focus.find((y) => y.id === f.id)!; x.progress.push(val.trim()); x.next = undefined; });
    setVal('');
    setEditing(false);
  };
  const status = linked.length
    ? <span className="flex items-center gap-1"><CornerDownRight size={12} className="text-ink-4" />已委托 Agent 一步 · {statusLabel[linked.at(-1)!.status]}</span>
    : f.progress.length ? `最新进展：${f.progress.at(-1)}` : f.next ? `下一步：${f.next}` : '还没有进展';
  return (
    <RowShell icon={<CircleUser size={13} />} title={f.title} meta={`由你推进 · ${f.due}`} status={status}
      actions={!editing && (
        <>
          <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>更新进展</Button>
          <Button size="sm" variant="ghost" onClick={() => act((d) => {
            d.route = { view: 'home' };
            d.draft = { text: '帮我整理评审讲稿需要的资料：蓝图各版本的关键变化和已确定的决定', focusId: f.id, n: d.seq++ };
          })}>交给 Agent 一步</Button>
          <Button size="sm" variant="ghost" icon={<Check size={13} />} onClick={() => act((d) => { d.focus.find((y) => y.id === f.id)!.status = 'done'; d.toast = { id: d.seq++, text: `「${f.title}」已完成` }; })}>完成</Button>
        </>
      )}>
      {editing && (
        <div className="mb-2 ml-8 flex animate-rise gap-1.5">
          <input autoFocus aria-label="本人事项进展" value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }}
            placeholder="例如：提纲写完了，还差演示部分" className="h-8 flex-1 rounded-[8px] bg-white px-2.5 text-[12.5px] shadow-[inset_0_0_0_1px_#e6e6ea] outline-none focus:shadow-[inset_0_0_0_1px_#c9c9cf]" />
          <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>取消</Button>
          <Button size="sm" variant="primary" onClick={save}>保存</Button>
        </div>
      )}
    </RowShell>
  );
}

function WatchRow({ w }: { w: Watch }) {
  const { state: s, openSheet } = useStore();
  const alert = s.alerts.find((a) => a.watchId === w.id && a.state === 'new');
  const blocked = w.status === 'blocked';
  return (
    <RowShell icon={<Radar size={12} />} title={w.title} meta="持续关注"
      tint={blocked ? 'bg-fail-soft text-fail' : alert ? 'bg-wait-soft text-wait-ink' : undefined}
      onClick={() => openSheet(alert ? { kind: 'alert', id: alert.id } : { kind: 'watch', id: w.id })}
      statusTone={blocked ? 'text-[#b8292f]' : alert ? 'text-wait-ink' : 'text-ink-2'}
      status={blocked ? `检查受阻 · 最后成功 ${w.lastOk}` : alert ? `有变化 · ${alert.title}` : w.status === 'paused' ? '已暂停' : `${w.lastOk} 检查 · 没有变化`}
      actions={blocked ? <Button size="sm" variant="primary" onClick={() => openSheet({ kind: 'watch', id: w.id })}>重新授权</Button>
        : alert ? <Button size="sm" variant="primary" onClick={() => openSheet({ kind: 'alert', id: alert.id })}>查看差异</Button>
        : undefined}
    />
  );
}

/* ---------------- 对话 ---------------- */

const SUGGESTIONS = [
  { label: '安排本周', text: '周五评审是本周重点，讲稿我自己写。产品名就定为 Cimi One，帮我留意关联方案的接口变化。' },
  { label: '看看今天', text: '今天我还要做什么？' },
  { label: '委托一项交付', text: '帮我调研三种 Multi Agent 实现，输出对比文档' },
];

function Thread({ active }: { active: boolean }) {
  const { state: s, send, act } = useStore();
  const ref = useRef<HTMLDivElement>(null);
  const last = s.msgs.at(-1)?.id;
  const reading = useRef({ top: 0, atBottom: true, last: undefined as string | undefined });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    const previous = reading.current;
    el.scrollTop = previous.atBottom && previous.last !== last ? el.scrollHeight : previous.top;
    reading.current = { ...previous, top: el.scrollTop, last };
  }, [active, last]);
  useEffect(() => {
    if (!active || !s.highlight) return;
    document.getElementById(`msg-${s.highlight}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const to = setTimeout(() => act((d) => void (d.highlight = null)), 2400);
    return () => clearTimeout(to);
  }, [active, s.highlight, act]);

  if (!s.msgs.length)
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 pb-6 pt-5 sm:px-6 sm:pb-10">
        <div className="my-auto flex w-full flex-col items-center">
          <CimiMark size={36} className="rounded-[10px]" />
          <h1 className="mt-5 text-center text-[22px] font-semibold tracking-[-0.02em]">早上好，这周想先推进什么？</h1>
          <p className="mt-2 text-center text-[13px] text-ink-3">说出重点、分工或要交付的东西。需要 Agent 动手的，会出现在任务面板里。</p>
          <div className="mt-7 w-full max-w-[640px]">
            <Composer compact />
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {SUGGESTIONS.map((x) => (
                <Card key={x.label} as="button" onClick={() => send(x.text)} className="group flex flex-col p-3 text-left sm:min-h-[96px]">
                  <span className="flex items-center text-[12px] font-medium text-ink-3">
                    {x.label}
                    <ArrowRight size={13} className="ml-auto text-ink-4 transition-colors group-hover:text-ink" />
                  </span>
                  <span className="mt-1.5 text-[12.5px] leading-relaxed text-ink-2 group-hover:text-ink">{x.text}</span>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    );

  return (
    <div ref={ref} aria-label="主对话历史" onScroll={(e) => {
      if (!active) return;
      const el = e.currentTarget;
      reading.current.top = el.scrollTop;
      reading.current.atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
    }} className="scroll-thin min-h-0 flex-1 overflow-y-auto [mask-image:linear-gradient(to_bottom,transparent,black_28px)]">
      <div className="mx-auto max-w-[720px] space-y-6 px-6 pb-8 pt-5">
        {s.msgs.map((m) => <Message key={m.id} m={m} />)}
      </div>
    </div>
  );
}

function Message({ m }: { m: Msg }) {
  const { state: s } = useStore();
  if (m.role === 'day')
    return (
      <div className="flex items-center gap-3 pt-2">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[11.5px] font-medium text-ink-3">{m.text}</span>
        <span className="h-px flex-1 bg-line" />
      </div>
    );
  if (m.role === 'away') return <AwayCard m={m} />;
  if (m.role === 'user')
    return (
      <div id={`msg-${m.id}`} className="flex animate-rise flex-col items-end">
        <div className={cn('max-w-[82%] whitespace-pre-wrap break-words rounded-[16px] bg-fill px-3.5 py-2 text-[13.5px] leading-relaxed text-ink transition-shadow', s.highlight === m.id && 'shadow-[0_0_0_2px_var(--color-cimi)]')}>{m.text}</div>
        {!!m.references?.length && (
          <ul className="mt-1 max-w-[82%] space-y-0.5 text-right text-[12px] text-ink-2">
            {m.references.map((reference, index) => (
              <li key={index} className="break-all">
                {reference.href ? <a href={reference.href} target="_blank" rel="noreferrer" className="underline">{reference.title}</a> : reference.title}
              </li>
            ))}
          </ul>
        )}
        {m.chips && <div className="mt-1.5 flex flex-wrap justify-end gap-1.5">{m.chips.map((c, i) => <ChipView key={i} c={c} />)}</div>}
      </div>
    );
  return (
    <div id={`msg-${m.id}`} className="flex animate-rise gap-3">
      <CimiMark size={22} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <div className="text-[13.5px] leading-relaxed text-ink">{m.text}</div>
        {m.bullets && (
          <ul className="mt-2 space-y-1">
            {m.bullets.map((b, i) => (
              <li key={i} className="flex gap-2 text-[13px] text-ink-2"><span className="mt-[9px] size-1 shrink-0 rounded-full bg-ink-4" />{b}</li>
            ))}
          </ul>
        )}
        {m.records && <Records items={m.records} />}
        {m.choice && <ChoiceCard m={m} />}
        {m.chips && <div className="mt-2.5 flex flex-wrap gap-1.5">{m.chips.map((c, i) => <ChipView key={i} c={c} />)}</div>}
        {m.taskId && <TaskCard id={m.taskId} />}
        {m.cta && <CtaButton label={m.cta.label} to={m.cta.to} />}
      </div>
    </div>
  );
}

const chipIcon = {
  target: <FileText size={12} />, scope: <SlidersHorizontal size={12} />, decision: <Bookmark size={12} />, project: <Folder size={12} />,
  version: <GitBranch size={12} />, watch: <Radar size={12} />, focus: <Target size={12} />, self: <CircleUser size={12} />,
};

export function ChipView({ c }: { c: Chip }) {
  const { go, openSheet } = useStore();
  const click = c.sheet ? () => openSheet(c.sheet!) : c.to ? () => go(c.to!) : undefined;
  const Comp = click ? 'button' : 'span';
  return (
    <Comp
      onClick={click}
      className={cn(
        'inline-flex h-6 max-w-full items-center gap-1.5 rounded-[7px] px-2 text-[12px]',
        c.icon === 'decision' ? 'bg-cimi-soft text-[#5b3fd6]' : 'bg-fill text-ink-2',
        click && 'transition-colors hover:bg-fill-2',
        click && c.icon === 'decision' && 'hover:bg-[#ebe5ff]',
      )}
    >
      <span className="shrink-0 opacity-70">{chipIcon[c.icon]}</span>
      <span className="shrink-0 opacity-80">{c.label}</span>
      {c.value && <span className="truncate font-medium">{c.value}</span>}
    </Comp>
  );
}

const recIcon = { focus: <Target size={12} />, self: <CircleUser size={12} />, watch: <Radar size={12} />, decision: <Bookmark size={12} /> };

function Records({ items }: { items: NonNullable<Extract<Msg, { role: 'cimi' }>['records']> }) {
  const { state: s, openSheet, act } = useStore();
  const tone = { focus: 'bg-fill text-ink-2', self: 'bg-fill text-ink-2', watch: 'bg-fill text-ink-2', decision: 'bg-cimi-soft text-[#5b3fd6]' };
  const kind = { focus: '本周重点', self: '你来做', watch: '持续关注', decision: '项目决定' };
  const click = (k: keyof typeof kind) => {
    if (k === 'decision' && s.decisions[0]) return openSheet({ kind: 'decision', id: s.decisions[0].id });
    if (k === 'watch' && s.watches[0]) return openSheet({ kind: 'watch', id: s.watches[0].id });
    act((d) => void (d.workTab = 'overview'));
  };
  return (
    <div className="mt-2.5 flex flex-wrap gap-1.5">
      {items.map((r, i) => (
        <button key={i} onClick={() => click(r.kind)} title={r.meta} className={cn('inline-flex h-6 items-center gap-1.5 rounded-[7px] px-2 text-[12px] transition-colors hover:brightness-[0.97]', tone[r.kind])}>
          <span className="opacity-70">{recIcon[r.kind]}</span>
          <span className="opacity-75">{kind[r.kind]}</span>
          <span className="font-medium">{r.label}</span>
        </button>
      ))}
    </div>
  );
}

function ChoiceCard({ m }: { m: Extract<Msg, { role: 'cimi' }> }) {
  const { pick } = useStore();
  const c = m.choice!;
  return (
    <div className="mt-3 overflow-hidden rounded-[12px] bg-white shadow-card">
      <div className="flex items-center gap-2 px-3.5 pt-3 text-[12px]">
        {!c.picked ? <><Dot tone="wait" /><span className="font-medium text-wait-ink">需要你选</span></> : <><Dot tone="done" /><span className="font-medium text-done">已选定</span></>}
        <span className="text-ink-3">· 选定后再执行，不会两份都改</span>
      </div>
      <div className="p-1.5">
        {c.options.map((o, i) => {
          const picked = c.picked === o.id;
          return (
            <button
              key={o.id}
              disabled={!!c.picked}
              onClick={() => pick(m.id, o.id, c.payload)}
              className={cn('flex w-full items-center gap-3 rounded-[9px] px-2.5 py-2 text-left transition-colors', !c.picked && 'hover:bg-fill/80', c.picked && !picked && 'opacity-40')}
            >
              <span className={cn('inline-flex size-5 items-center justify-center rounded-[6px] text-[11px] font-semibold tabular-nums', picked ? 'bg-ink text-white' : 'bg-fill text-ink-3')}>
                {picked ? <Check size={11} strokeWidth={3} /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] text-ink">{o.title}</span>
                <span className="block text-[12px] text-ink-3">{o.meta}</span>
              </span>
              {!c.picked && <ArrowRight size={14} className="ml-auto text-ink-4" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CtaButton({ label, to }: { label: string; to: Route }) {
  const { state: s, go } = useStore();
  const t = to.view === 'task' ? getTask(s, to.id) : undefined;
  if (t && t.status !== 'review')
    return (
      <button onClick={() => go(to)} className="mt-2 inline-flex items-center gap-1.5 text-[12px] text-ink-3 hover:text-ink">
        <StatusIcon status={t.status} size={12} />{t.status === 'done' ? '已验收' : statusLabel[t.status]}
      </button>
    );
  return <Button size="sm" className="mt-2.5" onClick={() => go(to)} icon={<StatusIcon status="review" size={13} />}>{label}</Button>;
}

export function TaskCard({ id }: { id: string }) {
  const { state: s, go } = useStore();
  const t = getTask(s, id);
  if (!t) return null;
  const active = t.stages.find((x) => x.state === 'active');
  const doneN = t.stages.filter((x) => x.state === 'done').length;
  return (
    <Card className="mt-3">
      <button onClick={() => go({ view: 'task', id })} className="group flex w-full items-center gap-3 rounded-lg px-3.5 py-3 text-left hover:bg-fill/60">
      <StatusIcon status={t.status} size={16} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium">{t.title}</span>
        <span className="mt-0.5 block truncate text-[12px] text-ink-3">
          {t.status === 'running' && active ? <><span className="shimmer-text">{active.label}</span> · {doneN}/{t.stages.length}</> : t.status === 'review' ? '等你验收 · 打开查看交付物和自检结果' : statusLabel[t.status]}
        </span>
      </span>
        <span className="text-[12px] text-ink-3 transition-colors group-hover:text-ink">打开</span>
      </button>
      <TaskWorkerLinks task={t} className="border-t border-line px-2.5 py-1.5" />
    </Card>
  );
}

function AwayCard({ m }: { m: Extract<Msg, { role: 'away' }> }) {
  const { state: s, go, openSheet } = useStore();
  const isLatest = [...s.msgs].reverse().find((x) => x.role === 'away')?.id === m.id;
  const [folded, setFolded] = useState<boolean | null>(null);
  const isFolded = folded ?? !isLatest;
  const resolved = (r: AwayRow) => {
    if ('sheet' in r.to) {
      const sh = r.to.sheet;
      if (sh.kind === 'watch') return s.watches.find((w) => w.id === sh.id)?.status !== 'blocked' && r.tone === 'fail';
      if (sh.kind === 'alert') return s.alerts.find((a) => a.id === sh.id)?.state !== 'new';
      return false;
    }
    if (r.to.view === 'task') { const id = r.to.id; return getTask(s, id)?.status !== 'review'; }
    return false;
  };
  const rows = m.rows.map((r) => ({ r, done: (r.tone === 'wait' || r.tone === 'fail') && resolved(r) }));
  const open = rows.filter((x) => !x.done && (x.r.tone === 'wait' || x.r.tone === 'fail'));
  const anyFail = open.some((x) => x.r.tone === 'fail');
  if (isFolded)
    return (
      <button onClick={() => setFolded(false)} className="flex items-center gap-2 rounded-[8px] px-1 text-[12px] text-ink-3 hover:text-ink-2">
        <Undo2 size={12} /> {m.text} · {m.rows.length} 项更新{open.length ? ` · ${open.length} 项待处理` : ''}
      </button>
    );
  return (
    <div className="animate-rise overflow-hidden rounded-[12px] bg-white shadow-card">
      <div className="flex items-center gap-2 px-3.5 pb-1 pt-3">
        <span className="text-[13px] font-medium">{m.text}</span>
        <span className="ml-auto flex items-center gap-3 text-[12px] text-ink-3">
          {open.length > 0 && <span className="flex items-center gap-1.5"><Dot tone={anyFail ? 'fail' : 'wait'} />{open.length} 需要你</span>}
          {m.rows.length - open.length > 0 && <span className="flex items-center gap-1.5"><Dot tone="done" />{m.rows.length - open.length} 已就绪</span>}
        </span>
      </div>
      <div className="px-1.5 pb-1">
        {rows.map(({ r, done }, i) => (
          <div key={i} className="flex items-center gap-3 rounded-[9px] px-2 py-2">
            <StatusIcon status={done ? 'done' : r.tone === 'wait' ? 'review' : r.tone === 'fail' ? 'failed' : r.tone === 'run' ? 'running' : 'done'} size={14} />
            <span className="min-w-0 flex-1">
              <span className={cn('block truncate text-[13px]', done ? 'text-ink-2' : 'text-ink')}>{r.title}</span>
              <span className="block truncate text-[12px] text-ink-3">{done ? '已处理' : r.note}</span>
            </span>
            <Button size="sm" variant={!done && (r.tone === 'wait' || r.tone === 'fail') ? 'secondary' : 'ghost'} onClick={() => ('sheet' in r.to ? openSheet(r.to.sheet) : go(r.to))}>
              {done ? '查看' : r.action}
            </Button>
          </div>
        ))}
      </div>
      <div className="flex justify-end border-t border-line px-2 py-1.5">
        <Button size="sm" variant="quiet" icon={<Check size={13} />} onClick={() => setFolded(true)}>知道了</Button>
      </div>
    </div>
  );
}
