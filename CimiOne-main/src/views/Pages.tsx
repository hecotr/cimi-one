import { useState, type ReactNode } from 'react';
import {
  Bookmark, Bot, CalendarClock, Cloud, FileText, Folder, GitBranch, HardDrive, Library, Monitor, Plus, Radar, Sparkles, Trash2,
} from 'lucide-react';
import { useStore } from '../store';
import type { Memory, Route } from '../data/types';
import { PROJECTS, projectName } from '../data/seed';
import { Badge, Button, Card, Dot, EmptyState, Segmented, StatusIcon, Toggle, cn, statusLabel } from '../ui';
import { Crumbs, TopBar } from './Shell';
import { envLabel } from './Workers';

function Page({ title, note, action, children, crumbs, embedded }: { title: string; note?: string; action?: ReactNode; children: ReactNode; crumbs?: ReactNode; embedded?: boolean }) {
  if (embedded) return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[14px] font-semibold">{title}</h2>{action}
      </div>
      {children}
    </div>
  );
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <TopBar left={crumbs ?? null} />
      <div className="scroll-thin flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[820px] px-8 pb-16 pt-6">
          <div className="flex flex-wrap items-end gap-4">
            <div className="min-w-0 flex-1">
              <h1 className="text-[22px] font-semibold tracking-[-0.02em]">{title}</h1>
              {note && <p className="mt-1.5 text-[13px] text-ink-3">{note}</p>}
            </div>
            {action}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

const Block = ({ title, count, action, children, className }: { title: string; count?: number; action?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={cn('mt-8', className)}>
    <div className="mb-2.5 flex items-center gap-2">
      <h2 className="text-[13px] font-semibold">{title}</h2>
      {count !== undefined && <span className="text-[12px] tabular-nums text-ink-3">{count}</span>}
      {action && <span className="ml-auto">{action}</span>}
    </div>
    {children}
  </section>
);

function ListCard({ children }: { children: ReactNode }) {
  return <Card className="overflow-hidden [&>*+*]:border-t [&>*+*]:border-line">{children}</Card>;
}

function Row({ icon, title, note, right, onClick, tint }: { icon: ReactNode; title: ReactNode; note?: ReactNode; right?: ReactNode; onClick?: () => void; tint?: string }) {
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp onClick={onClick} className={cn('flex w-full items-center gap-3 px-4 py-3 text-left', onClick && 'transition-colors hover:bg-fill/50')}>
      <span className={cn('inline-flex size-7 shrink-0 items-center justify-center rounded-[8px]', tint ?? 'bg-fill text-ink-2')}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] text-ink">{title}</span>
        {note && <span className="mt-0.5 block truncate text-[12px] text-ink-3">{note}</span>}
      </span>
      {right && <span className="flex shrink-0 items-center gap-2">{right}</span>}
    </Comp>
  );
}

/* ---------- 项目 ---------- */

export function ProjectView({ id }: { id: string }) {
  const { state: s, go, openSheet } = useStore();
  const p = PROJECTS.find((x) => x.id === id)!;
  const tasks = s.tasks.filter((t) => t.project === id);
  const arts = s.artifacts.filter((a) => a.project === id);
  const decs = s.decisions.filter((d) => d.project === id);
  const res = s.resources.filter((r) => r.projects.includes(id));
  const focus = s.focus.filter((f) => f.project === id && f.status === 'active');
  const timeline: { time: string; text: string; to?: Route; sheet?: { kind: 'watch'; id: string }; kind: 'task' | 'version' | 'decision' | 'blocked' | 'change' }[] = [
    ...decs.map((d) => ({ time: d.time, text: `确定「${d.content}」`, kind: 'decision' as const })),
    ...arts.flatMap((a) => a.versions.filter((v) => v.status === 'accepted' || (v.status === 'superseded' && !/稿/.test(v.label))).map((v) => ({ time: v.time, text: `《${a.title}》${v.label} 验收通过`, to: { view: 'artifact', id: a.id, version: v.id } as Route, kind: 'version' as const }))),
    ...tasks.filter((t) => t.status !== 'done').map((t) => ({ time: t.updatedAt, text: `任务「${t.title}」${statusLabel[t.status]}`, to: { view: 'task', id: t.id } as Route, kind: 'task' as const })),
    ...s.watches.filter((w) => w.project === id).flatMap((w) => w.history
      .filter((h, i, arr) => (h.result === 'blocked' && arr[i - 1]?.result !== 'blocked') || h.result === 'change' || /重新授权/.test(h.note))
      .map((h) => ({
        time: h.time,
        text: h.result === 'blocked' ? `接口关注检查受阻 · ${h.note.split('，')[0]}` : h.result === 'change' ? `接口关注发现变化 · ${h.note}` : '接口关注恢复检查 · 重新授权后补查无变化',
        kind: (h.result === 'blocked' ? 'blocked' : h.result === 'change' ? 'change' : 'version') as 'blocked' | 'change' | 'version',
        sheet: { kind: 'watch', id: w.id } as const,
      }))),
  ].sort((a, b) => timeKey(a.time) - timeKey(b.time));
  return (
    <Page
      title={p.name}
      note={`${p.note} · 由 Cimi 根据你的任务、资料和决定自动整理`}
      crumbs={<Crumbs items={[{ label: '项目' }, { label: p.name }]} />}
    >
      {focus.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {focus.map((f) => <Badge key={f.id} tone={f.kind === 'focus' ? 'cimi' : 'neutral'} className="h-6 px-2">{f.kind === 'focus' ? '本周重点' : '由你推进'} · {f.title}</Badge>)}
        </div>
      )}
      <div className="mt-6 grid grid-cols-3 gap-3">
        <Stat label="当前有效产物" value={arts.filter((a) => a.versions.some((v) => v.status === 'accepted')).length} />
        <Stat label="进行中 / 待验收" value={`${tasks.filter((t) => t.status === 'running').length} / ${tasks.filter((t) => t.status === 'review').length}`} />
        <Stat label="已确认决定" value={decs.length} />
      </div>

      <Block title="决定" count={decs.length}>
        {decs.length === 0 ? <div className="text-[12.5px] text-ink-3">还没有记录的决定。在对话里明确说出来，Cimi 会记到这里并保留原话。</div> : (
          <ListCard>
            {decs.map((d) => (
              <Row key={d.id} icon={<Bookmark size={14} />} tint="bg-cimi-soft text-cimi" title={d.content} note={`${d.topic} · 原话「${d.quote}」· ${d.time}`}
                onClick={() => openSheet({ kind: 'decision', id: d.id })} right={<Badge tone="done">已确认</Badge>} />
            ))}
          </ListCard>
        )}
      </Block>

      <Block title="产物" count={arts.length}>
        <ListCard>
          {arts.map((a) => {
            const cur = [...a.versions].reverse().find((v) => v.status === 'accepted');
            const pending = a.versions.find((v) => v.status === 'review');
            return (
              <Row key={a.id} icon={<FileText size={14} />} title={a.title} note={`${a.kind} · ${cur ? `当前有效 ${cur.label}` : '尚无验收版本'} · 共 ${a.versions.length} 个版本`}
                onClick={() => go({ view: 'artifact', id: a.id })} right={pending ? <Badge tone="wait" dot>{pending.label} 待验收</Badge> : cur ? <Badge tone="done">{cur.label}</Badge> : <Badge>草稿</Badge>} />
            );
          })}
        </ListCard>
      </Block>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(180px,280px)]">
        <Block title="时间线">
          <div className="relative pl-4">
            <span className="absolute bottom-2 left-[3.5px] top-2 w-px bg-line-2" />
            {timeline.map((e, i) => (
              <button key={i} onClick={() => (e.to ? go(e.to) : e.sheet && openSheet(e.sheet))} className="relative flex w-full items-baseline gap-3 py-1.5 text-left">
                <span className={cn('absolute -left-4 top-[11px] size-2 rounded-full ring-[3px] ring-panel', e.kind === 'decision' ? 'bg-cimi' : e.kind === 'version' ? 'bg-done' : e.kind === 'blocked' ? 'bg-fail' : 'bg-wait')} />
                <span className="w-[86px] shrink-0 text-[12px] tabular-nums text-ink-3">{e.time}</span>
                <span className={cn('text-[13px] hover:text-ink', e.kind === 'blocked' ? 'text-[#b8292f]' : 'text-ink-2')}>{e.text}</span>
              </button>
            ))}
          </div>
        </Block>
        <Block title="关联资源">
          <div className="space-y-1.5">
            {res.map((r) => (
              <div key={r.id} className="flex items-center gap-2 text-[12.5px]">
                <Dot tone={r.status === 'ok' ? 'done' : 'fail'} />
                <span className="truncate text-ink-2">{r.name}</span>
              </div>
            ))}
          </div>
        </Block>
      </div>
    </Page>
  );
}

const DAYS = ['上周', '周一', '周二', '周三', '周四', '周五'];
const timeKey = (t: string) => {
  const d = t.startsWith('上周') ? 0 : Math.max(0, DAYS.indexOf(t.slice(0, 2)));
  const m = t.match(/(\d+):(\d+)/);
  return d * 1440 + (m ? Number(m[1]) * 60 + Number(m[2]) : 0);
};

const Stat = ({ label, value }: { label: string; value: ReactNode }) => (
  <Card className="px-4 py-3">
    <div className="text-[12px] text-ink-3">{label}</div>
    <div className="mt-1 text-[20px] font-semibold tabular-nums tracking-[-0.02em]">{value}</div>
  </Card>
);

/* ---------- 我的工作 ---------- */

export function WorkPage() {
  const { state: s, go } = useStore();
  const [tab, setTab] = useState<'tasks' | 'artifacts'>('tasks');
  return (
    <Page title="我的工作" note="所有任务和产物，按项目自动归类">
      <div className="mt-6"><Segmented value={tab} onChange={setTab} options={[{ value: 'tasks', label: '任务', count: s.tasks.length }, { value: 'artifacts', label: '产物', count: s.artifacts.length }]} /></div>
      <div className="mt-4">
        {tab === 'tasks' ? (
          <ListCard>
            {s.tasks.map((t) => (
              <Row key={t.id} icon={<StatusIcon status={t.status} />} tint="bg-transparent" title={t.title}
                note={`${projectName(t.project)} · ${envLabel(t.env)} · 更新于 ${t.updatedAt}`} onClick={() => go({ view: 'task', id: t.id })}
                right={<span className={cn('text-[12px]', t.status === 'review' ? 'text-wait-ink' : 'text-ink-3')}>{statusLabel[t.status]}</span>} />
            ))}
          </ListCard>
        ) : (
          <ListCard>
            {s.artifacts.map((a) => (
              <Row key={a.id} icon={<FileText size={14} />} title={a.title} note={`${projectName(a.project)} · ${a.kind} · ${a.versions.length} 个版本`}
                onClick={() => go({ view: 'artifact', id: a.id })} right={<span className="text-[12px] text-ink-3">{a.versions.at(-1)?.time}</span>} />
            ))}
          </ListCard>
        )}
      </div>
    </Page>
  );
}

/* ---------- 知识与记忆 ---------- */

const basisLabel: Record<Memory['basis'], [string, 'neutral' | 'wait' | 'done']> = { stated: ['你说过', 'neutral'], inferred: ['推断', 'wait'], verified: ['有来源', 'done'] };

export function MemoryPage({ embedded }: { embedded?: boolean }) {
  const { state: s, act } = useStore();
  const groups = ['全部', '个人偏好', '工作方式', '项目知识', '执行经验'] as const;
  const [g, setG] = useState<(typeof groups)[number]>('全部');
  const [editing, setEditing] = useState<string | null>(null);
  const [val, setVal] = useState('');
  const list = s.memories.filter((m) => g === '全部' || m.group === g);
  return (
    <Page embedded={embedded} title="知识与记忆" note="Cimi 记住的关于你和项目的信息。不准确的可以直接改、停用或删除，后续任务会用改正后的内容。">
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Segmented value={g} onChange={setG} options={groups.map((x) => ({ value: x, label: x, count: x === '全部' ? s.memories.length : s.memories.filter((m) => m.group === x).length }))} />
      </div>
      {[{ title: '个人记忆', items: list.filter((m) => m.group !== '项目知识') }, ...PROJECTS.map((project) => ({
        title: `项目记忆 · ${project.name}`, items: list.filter((m) => m.group === '项目知识' && m.scope === project.name),
      }))].filter((section) => section.items.length > 0).map((section) => (
      <details key={section.title} open className="mt-3 rounded-xl border border-line bg-white">
        <summary className="cursor-pointer px-3 py-2 text-[12.5px] font-medium">{section.title}</summary>
        {section.items.map((m) => (
          <div key={m.id} className="group flex items-start gap-2 border-t border-line px-3 py-3">
            <div className="min-w-0 flex-1">
              {editing === m.id ? (
                <input autoFocus value={val} onChange={(e) => setVal(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { act((d) => { const x = d.memories.find((y) => y.id === m.id)!; x.text = val; x.basis = 'stated'; x.source = '你刚刚改正'; }); setEditing(null); } if (e.key === 'Escape') setEditing(null); }}
                  onBlur={() => setEditing(null)}
                  className="h-7 w-full rounded-[7px] bg-white px-2 text-[13px] shadow-[inset_0_0_0_1px_#d6d6dc] outline-none" />
              ) : (
                <button onClick={() => { setEditing(m.id); setVal(m.text); }} className={cn('text-left text-[13px]', m.enabled ? 'text-ink' : 'text-ink-4 line-through decoration-ink-4')}>{m.text}</button>
              )}
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-ink-3">
                <Badge tone={basisLabel[m.basis][1]}>{basisLabel[m.basis][0]}</Badge>
                <MemorySource memory={m} />
                <span className="text-ink-4">·</span>
                <span>适用 {m.scope}</span>
              </div>
            </div>
            <button aria-label="删除" onClick={() => act((d) => { d.memories = d.memories.filter((x) => x.id !== m.id); d.toast = { id: d.seq++, text: '已删除，后续任务不会再使用' }; })}
              className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-[8px] text-ink-3 hover:bg-fill hover:text-fail">
              <Trash2 size={14} />
            </button>
            <span className="mt-1.5"><Toggle label="参与后续任务" on={m.enabled} onChange={(v) => act((d) => { d.memories.find((x) => x.id === m.id)!.enabled = v; })} /></span>
          </div>
        ))}
      </details>
      ))}
      {list.length === 0 && <p className="mt-3 text-[12px] text-ink-3">暂无这类记忆。</p>}
    </Page>
  );
}

/* ---------- Agent 与能力 ---------- */

const srcLabel = { auto: ['自主生成', 'cimi'], custom: ['我创建的', 'neutral'], hub: ['Agent Hub', 'run'] } as const;

function MemorySource({ memory }: { memory: Memory }) {
  const { state: s, go, openSheet } = useStore();
  const decision = s.decisions.find((d) => d.content === memory.text);
  if (decision) return <button className="underline" onClick={() => openSheet({ kind: 'decision', id: decision.id })}>{memory.source}</button>;
  const blueprint = memory.source.startsWith('蓝图草稿') && s.artifacts.find((a) => a.id === 'blueprint');
  if (blueprint) return <button className="underline" onClick={() => go({ view: 'artifact', id: blueprint.id })}>{memory.source}</button>;
  return <span className="break-words">{memory.source}</span>;
}

export function AgentsPage({ embedded }: { embedded?: boolean }) {
  const { state: s, act } = useStore();
  const [hint, setHint] = useState(true);
  return (
    <Page embedded={embedded} title={embedded ? '能力' : 'Agent 与能力'} note="Cimi 会自动选择合适的 Agent，你不需要逐个指定。这里可以查看、停用或添加。"
      action={<Button icon={<Plus size={14} />} onClick={() => act((d) => void (d.toast = { id: d.seq++, text: '原型中暂未接入 Agent Hub 列表' }))}>从 Agent Hub 添加</Button>}>
      {hint && (
        <Card className="mt-4 flex flex-wrap items-center gap-2 px-3 py-3">
          <span className="inline-flex size-7 items-center justify-center rounded-[8px] bg-cimi-soft text-cimi"><Sparkles size={14} /></span>
          <span className="min-w-36 flex-1">
            <span className="block text-[13px]">最近 6 次飞书文档整理的做法很相似，可以沉淀为专门的「飞书整理」Agent</span>
            <span className="block text-[12px] text-ink-3">依据：11 月的 6 个已验收任务 · 创建后可随时编辑、停用或回退</span>
          </span>
          <Button size="sm" variant="ghost" onClick={() => setHint(false)}>不需要</Button>
          <Button size="sm" variant="primary" onClick={() => { setHint(false); act((d) => { d.agents.unshift({ id: 'a9', name: '飞书整理', desc: '整理会议纪要、更新项目文档', source: 'auto', env: 'cloud', enabled: true, uses: 0, version: 'v1' }); d.toast = { id: d.seq++, text: '已创建「飞书整理」Agent' }; }); }}>创建</Button>
        </Card>
      )}
      <div className={cn('mt-4 grid gap-2.5', !embedded && 'md:grid-cols-2')}>
        {s.agents.map((a) => (
          <Card key={a.id} className={cn('px-4 py-3.5', !a.enabled && 'opacity-60')}>
            <div className="flex items-start gap-3">
              <span className="inline-flex size-8 items-center justify-center rounded-[9px] bg-fill text-ink-2"><Bot size={15} /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-medium">{a.name}</span>
                  <Badge tone={srcLabel[a.source][1]}>{srcLabel[a.source][0]}</Badge>
                </div>
                <div className="mt-0.5 text-[12.5px] text-ink-3">{a.desc}</div>
              </div>
              <Toggle label="启用" on={a.enabled} onChange={(v) => act((d) => { d.agents.find((x) => x.id === a.id)!.enabled = v; })} />
            </div>
            <div className="mt-3 flex items-center gap-3 border-t border-line pt-2.5 text-[12px] text-ink-3">
              <span className="flex items-center gap-1">{a.env === 'local' ? <Monitor size={12} /> : <Cloud size={12} />}{envLabel(a.env)}</span>
              <span>用过 {a.uses} 次</span>
              <span className="ml-auto flex items-center gap-1"><GitBranch size={12} />{a.version}</span>
            </div>
          </Card>
        ))}
      </div>
    </Page>
  );
}

/* ---------- 资源与设备 ---------- */

export function ResourcesPage({ embedded }: { embedded?: boolean }) {
  const { state: s, act, openSheet } = useStore();
  const icon = (t: string) => (t === '本地目录' ? <HardDrive size={14} /> : t === '代码仓库' ? <GitBranch size={14} /> : t === '企业知识库' ? <Library size={14} /> : <Folder size={14} />);
  return (
    <Page embedded={embedded} title="资源与设备" note="Cimi 只在这些授权范围内查找信息。能发现不代表能读取，能读取不代表能写入。">
      <Block title="已接入的资源" count={s.resources.length}>
        <ListCard>
          {s.resources.map((r) => (
            <Row key={r.id} icon={icon(r.type)} tint={r.status === 'expired' ? 'bg-fail-soft text-fail' : undefined}
              title={<span className="flex items-center gap-2">{r.name}<span className="text-[12px] text-ink-4">{r.type}</span></span>}
              note={r.status === 'expired' ? '授权已到期 · 依赖它的关注和任务暂停检查' : `${r.scope} · ${r.mode} · 最近使用 ${r.lastUsed}`}
              right={r.status === 'expired'
                ? <Button size="sm" variant="primary" onClick={() => { const w = s.watches.find((x) => x.status === 'blocked'); w ? openSheet({ kind: 'watch', id: w.id }) : act((d) => { d.resources.find((x) => x.id === r.id)!.status = 'ok'; }); }}>重新授权</Button>
                : <Toggle label="参与自动查找" on={r.status === 'ok'} onChange={(v) => act((d) => { d.resources.find((x) => x.id === r.id)!.status = v ? 'ok' : 'off'; })} />} />
          ))}
        </ListCard>
      </Block>
      <Block title="执行设备">
        <ListCard>
          <Row icon={<Monitor size={14} />} tint="bg-done-soft text-done" title={<span className="flex items-center gap-2">VDI-01<Badge tone="done" dot>在线</Badge></span>} note="CimiCode 1.8 已启动 · 授权目录 ~/work/cimi（读写）· 最近连接 刚刚" right={<Button size="sm" variant="ghost">暂停调度</Button>} />
          <Row icon={<Cloud size={14} />} title={<span className="flex items-center gap-2">云端执行<Badge tone="done" dot>可用</Badge></span>} note="Cimi Harness Sandbox · 本地设备离线时，云端任务继续执行" />
          <Row icon={<Plus size={14} />} title={<span className="text-ink-2">添加另一台 VDI</span>} onClick={() => act((d) => void (d.toast = { id: d.seq++, text: '原型中暂未提供设备配对流程' }))} />
        </ListCard>
      </Block>
    </Page>
  );
}

/* ---------- 主动工作 ---------- */

export function ProactivePage({ section }: { section?: 'watch' | 'schedule' | 'insights' }) {
  const { state: s, openSheet, send, act } = useStore();
  const done = s.tasks.filter((t) => t.status === 'done').length;
  const review = s.tasks.filter((t) => t.status === 'review').length;
  return (
    <Page embedded={!!section} title={section === 'watch' ? '持续关注' : section === 'schedule' ? '定时委托' : section === 'insights' ? '工作洞察' : '主动工作'} note="持续关注、定时委托和工作洞察。没有值得提醒的变化时，Cimi 保持安静。">
      {(!section || section === 'watch') && <Block title="关注对象" count={s.watches.length} className={section && 'mt-3'}>
        {s.watches.length === 0 ? (
          <Card><EmptyState icon={<Radar size={16} />} title="还没有持续关注" note="在对话里说「帮我留意接口变化」，就会建立一项关注。" /></Card>
        ) : (
          <ListCard>
            {s.watches.map((w) => {
              const alert = s.alerts.find((a) => a.watchId === w.id && a.state === 'new');
              return (
                <Row key={w.id} icon={<Radar size={14} />} tint={w.status === 'blocked' ? 'bg-fail-soft text-fail' : alert ? 'bg-wait-soft text-wait-ink' : undefined}
                  title={w.title} note={w.status === 'blocked' ? `检查受阻 · 最后成功 ${w.lastOk}` : w.status === 'ended' ? '已结束' : `${w.sources.join('、')} · 最近检查 ${w.lastOk}`}
                  onClick={() => openSheet({ kind: 'watch', id: w.id })}
                  right={w.status === 'blocked' ? <Badge tone="fail" dot>受阻</Badge> : alert ? <Badge tone="wait" dot>有变化</Badge> : w.status === 'ended' || w.status === 'paused' ? <Badge>{w.status === 'ended' ? '已结束' : '已暂停'}</Badge> : <Badge tone="done" dot>正常</Badge>} />
              );
            })}
          </ListCard>
        )}
      </Block>}
      {section === 'watch' && s.alerts.length > 0 && (
        <Block title="变化提醒" count={s.alerts.length} className="mt-4">
          <ListCard>
            {[...s.alerts].reverse().map((alert) => (
              <Row key={alert.id} icon={<Radar size={14} />} title={alert.title} note={`${alert.source} · ${alert.time}`}
                onClick={() => openSheet({ kind: 'alert', id: alert.id })} right={<Badge tone="wait">查看差异</Badge>} />
            ))}
          </ListCard>
        </Block>
      )}
      {(!section || section === 'schedule') && <Block title="委托规则" count={s.schedules.length} className={section && 'mt-3'}>
        {s.schedules.length === 0 ? (
          <Card className="flex items-center gap-3 px-4 py-3.5">
            <span className="inline-flex size-7 items-center justify-center rounded-[8px] bg-fill text-ink-2"><CalendarClock size={14} /></span>
            <span className="flex-1 text-[13px] text-ink-2">还没有定时委托。每份报告都会单独交你验收。</span>
            <Button size="sm" onClick={() => send('工作日每天 18:00 根据我的任务生成日报')}>建立日报</Button>
          </Card>
        ) : (
          <ListCard>
            {s.schedules.map((x) => <Row key={x.id} icon={<CalendarClock size={14} />} title={x.title} note={x.status === 'paused' ? `${x.cadence} · 已暂停` : `${x.cadence} · 下次 ${x.next}`}
              right={<Button size="sm" onClick={() => act((d) => { const rule = d.schedules.find((item) => item.id === x.id)!; rule.status = rule.status === 'active' ? 'paused' : 'active'; })}>{x.status === 'active' ? '暂停' : '恢复'}</Button>} />)}
          </ListCard>
        )}
      </Block>}
      {(!section || section === 'insights') && <Block title="本周进展" className={section && 'mt-3'}>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="已验收任务" value={done} />
          <Stat label="等你验收" value={review} />
          <Stat label="检查次数" value={s.watches.reduce((n, w) => n + w.history.length, 0)} />
        </div>
        <p className="mt-3 text-[12px] text-ink-3">只统计已记录的任务与检查，不估算你的个人工时。</p>
        {s.tasks.some((task) => task.status === 'failed' || task.status === 'waiting') && <p className="mt-3 text-[12px] text-wait-ink">有任务需要处理，请查看任务看板。</p>}
      </Block>}
    </Page>
  );
}
