import { useState, type ReactNode } from 'react';
import {
  AlertTriangle, Bookmark, Check, FileText, GitCompare, Library, MessageSquare, Pause, Play, Radar, TerminalSquare,
} from 'lucide-react';
import { getArtifact, getTask, useStore } from '../store';
import type { ContextRef, Task } from '../data/types';
import { projectName } from '../data/seed';
import { Badge, Button, Card, StatusIcon, cn, statusLabel, statusTone } from '../ui';
import { Composer } from './Composer';
import { Crumbs, TopBar } from './Shell';
import { envLabel, TaskWorkerLinks } from './Workers';

export function TaskView({ id }: { id: string }) {
  const { state: s, act, go, startTask } = useStore();
  const t = getTask(s, id);
  if (!t) return null;
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <TopBar
        left={<Crumbs items={[{ label: '工作台', to: { view: 'home' } }, ...(t.project ? [{ label: projectName(t.project), to: { view: 'project', id: t.project } as const }] : []), { label: t.title }]} />}
        right={
          t.status === 'pending' ? (
            <Button size="sm" variant="primary" icon={<Play size={13} />} onClick={() => startTask(id)}>开始任务</Button>
          ) : t.status === 'running' ? (
            <Button size="sm" variant="ghost" icon={<Pause size={13} />} onClick={() => act((d) => { getTask(d, id)!.status = 'paused'; })}>暂停</Button>
          ) : t.status === 'paused' ? (
            <Button size="sm" variant="ghost" icon={<Play size={13} />} onClick={() => act((d) => { getTask(d, id)!.status = 'running'; })}>继续</Button>
          ) : null
        }
      />
      <div className="scroll-thin flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[720px] px-6 pb-6 pt-4">
          <div className="flex items-center gap-2">
            <Badge tone={statusTone(t.status)} dot live={t.status === 'running'}>{statusLabel[t.status]}</Badge>
            <span className="text-[12px] text-ink-3">{envLabel(t.env)} · 创建于 {t.createdAt}</span>
          </div>
          <h1 className="mt-2.5 text-[20px] font-semibold tracking-[-0.02em]">{t.title}</h1>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">{t.goal}</p>
          <TaskWorkerLinks task={t} className="mt-2" />

          {t.status === 'review' && <ReviewPanel t={t} />}
          {t.status === 'done' && <DonePanel t={t} />}

          <Section title="进展">
            <Trail t={t} />
          </Section>

          <Section title="验收标准">
            <ul className="space-y-1.5">
              {t.criteria.map((c, i) => (
                <li key={i} className="flex items-start gap-2 text-[13px] text-ink-2">
                  <span className={cn('mt-[3px] inline-flex size-3.5 shrink-0 items-center justify-center rounded-[4px]', t.status === 'done' || t.status === 'review' ? 'bg-ink text-white' : 'shadow-[inset_0_0_0_1.5px_var(--color-ink-4)]')}>
                    {(t.status === 'done' || t.status === 'review') && <Check size={9} strokeWidth={3.5} />}
                  </span>
                  {c}
                </li>
              ))}
            </ul>
            {t.requirements.map((r, i) => (
              <div key={i} className="mt-3 flex items-center gap-2 rounded-[9px] bg-fill/70 px-3 py-2 text-[12.5px]">
                <span className="text-ink-3">附加要求</span>
                <span className="text-ink">「{r.text}」</span>
                <Badge tone={r.scope === 'once' ? 'neutral' : 'cimi'} className="ml-auto">{r.scope === 'once' ? '仅本次' : '本项目以后都这样'}</Badge>
              </div>
            ))}
          </Section>

          <Section title="依据" note="Cimi 自动找到的资料，你可以补充或排除">
            <div className="overflow-hidden rounded-[12px] bg-white shadow-card">
              {t.contexts.map((c, i) => <ContextRow key={i} c={c} first={i === 0} />)}
            </div>
          </Section>

          <Section title="任务内沟通" note="这里补充的内容只影响这个任务">
            {t.notes.length === 0 && <div className="mb-3 text-[12.5px] text-ink-3">还没有补充。执行中也可以随时纠正方向。</div>}
            <div className="mb-3 space-y-2">
              {t.notes.map((n, i) => (
                <div key={i} className="flex items-start gap-2 text-[13px]">
                  <MessageSquare size={13} className="mt-[3px] text-ink-4" />
                  <div className="min-w-0 flex-1">
                    {n.worker && <div className="text-[12px] font-medium text-ink-2">发给 {n.worker}</div>}
                    <p className="whitespace-pre-wrap break-words text-ink">{n.text}</p>
                    {n.references?.map((item) => item.to ?
                      <button key={item.title} className="block text-left text-[12px] text-ink-2 underline" onClick={() => item.to && go(item.to)}>{item.title}</button> :
                      <p key={item.title} className="text-[12px] text-ink-3">{item.title}</p>
                    )}
                  </div>
                  <span className="shrink-0 text-[12px] text-ink-3">{n.time}</span>
                </div>
              ))}
            </div>
            <Composer
              compact
              placeholder="补充资料、纠正方向或调整要求"
              onSend={(text) => act((d) => {
                const x = getTask(d, id)!;
                x.notes.push({ who: 'user', text, time: `${d.clock}` });
                x.contexts.push({ kind: 'feedback', title: `「${text}」`, note: '你在任务内补充' });
                d.toast = { id: d.seq++, text: '已补充到这个任务' };
              })}
            />
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-baseline gap-2">
        <h2 className="text-[13px] font-semibold">{title}</h2>
        {note && <span className="text-[12px] text-ink-3">{note}</span>}
      </div>
      {children}
    </section>
  );
}

function Trail({ t }: { t: Task }) {
  return (
    <div className="rounded-[12px] bg-white px-4 py-3 shadow-card">
      {t.stages.map((st, i) => {
        const last = i === t.stages.length - 1;
        return (
          <div key={i} className="relative flex gap-3">
            {!last && <span className={cn('absolute left-[6.5px] top-[20px] h-[calc(100%-16px)] w-px', st.state === 'done' ? 'bg-run/50' : 'bg-line-2')} />}
            <span className="relative z-10 mt-[5px]">
              {st.state === 'done' ? (
                <span className="inline-flex size-[14px] items-center justify-center rounded-full bg-run-soft text-run shadow-[inset_0_0_0_1px_rgb(47_143_240/0.35)]"><Check size={9} strokeWidth={3.5} /></span>
              ) : st.state === 'active' ? (
                <StatusIcon status={t.status === 'paused' ? 'paused' : 'running'} />
              ) : (
                <span className="block size-[14px] rounded-full shadow-[inset_0_0_0_1.5px_var(--color-line-2)]" />
              )}
            </span>
            <div className="flex min-h-[34px] flex-1 items-start justify-between gap-3 pb-1.5 pt-[3px]">
              <span className={cn('text-[13px]', st.state === 'todo' ? 'text-ink-3' : 'text-ink', st.state === 'active' && t.status === 'running' && 'shimmer-text font-medium')}>{st.label}</span>
              <span className="pt-px text-right text-[12px] text-ink-3">
                {st.state === 'done' ? st.detail : st.state === 'active' ? (t.status === 'paused' ? '已暂停' : '进行中') : ''}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const ctxIcon: Record<ContextRef['kind'], ReactNode> = {
  decision: <Bookmark size={13} />, artifact: <FileText size={13} />, kb: <Library size={13} />, chat: <MessageSquare size={13} />,
  feedback: <MessageSquare size={13} />, change: <Radar size={13} />, repo: <TerminalSquare size={13} />,
};
const ctxKind: Record<ContextRef['kind'], string> = { decision: '项目决定', artifact: '产物', kb: '知识库', chat: '对话', feedback: '你的意见', change: '变化来源', repo: '代码' };

function ContextRow({ c, first }: { c: ContextRef; first: boolean }) {
  return (
    <div className={cn('flex items-center gap-3 px-3.5 py-2.5', !first && 'border-t border-line')}>
      <span className={cn('inline-flex size-6 items-center justify-center rounded-[7px]', c.kind === 'decision' ? 'bg-cimi-soft text-cimi' : 'bg-fill text-ink-2')}>{ctxIcon[c.kind]}</span>
      <span className="min-w-0 flex-1">
        {c.href ? <a href={c.href} target="_blank" rel="noreferrer" className="block break-all text-[13px] underline">{c.title}</a> : <span className="block break-words text-[13px] text-ink">{c.title}</span>}
        <span className="block truncate text-[12px] text-ink-3">{c.note}</span>
      </span>
      <span className="text-[11.5px] text-ink-4">{ctxKind[c.kind]}</span>
    </div>
  );
}

function ReviewPanel({ t }: { t: Task }) {
  const { state: s, approve, requestChanges, go } = useStore();
  const [mode, setMode] = useState<'idle' | 'changes'>('idle');
  const [text, setText] = useState('');
  const art = getArtifact(s, t.artifactId);
  const v = art?.versions.find((x) => x.id === t.versionId);
  const base = art?.versions.find((x) => x.id === t.baseVersionId);
  return (
    <Card className="mt-5 overflow-hidden shadow-raise">
      <div className="flex items-center gap-2 border-b border-line bg-wait-soft/50 px-4 py-2.5">
        <StatusIcon status="review" />
        <span className="text-[13px] font-medium">等你验收</span>
        <span className="text-[12px] text-ink-3">Agent 已完成并自检，通过后任务才算完成</span>
      </div>
      <div className="space-y-4 px-4 py-4">
        {art && v && (
          <button onClick={() => go({ view: 'artifact', id: art.id, version: v.id })} className="flex w-full items-center gap-3 rounded-[10px] bg-fill/70 px-3 py-2.5 text-left transition-colors hover:bg-fill">
            <span className="inline-flex size-8 items-center justify-center rounded-[8px] bg-white text-ink-2 shadow-ring"><FileText size={15} /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium">{art.title} · {v.label}</span>
              <span className="block truncate text-[12px] text-ink-3">{v.summary}{base ? ` · 基于 ${base.label}` : ''}</span>
            </span>
            {base && (
              <span onClick={(e) => { e.stopPropagation(); go({ view: 'artifact', id: art.id, version: v.id, compare: true }); }} className="inline-flex h-7 items-center gap-1 rounded-[8px] bg-white px-2.5 text-[12.5px] font-medium shadow-[inset_0_0_0_1px_#e6e6ea] hover:bg-[#fafafa]">
                <GitCompare size={13} /> 对比
              </span>
            )}
          </button>
        )}
        {t.summary && <p className="text-[13px] leading-relaxed text-ink">{t.summary}</p>}
        {!!t.checks?.length && (
          <div>
            <div className="mb-1.5 text-[12px] text-ink-3">自检</div>
            <ul className="space-y-1">
              {t.checks.map((c, i) => <li key={i} className="flex items-start gap-2 text-[12.5px] text-ink-2"><Check size={13} className="mt-[2px] text-done" strokeWidth={2.6} />{c}</li>)}
            </ul>
          </div>
        )}
        {!!t.risks?.length && (
          <div>
            <div className="mb-1.5 text-[12px] text-ink-3">需要留意</div>
            <ul className="space-y-1">
              {t.risks.map((c, i) => <li key={i} className="flex items-start gap-2 text-[12.5px] text-ink-2"><AlertTriangle size={13} className="mt-[2px] text-wait" />{c}</li>)}
            </ul>
          </div>
        )}
        {mode === 'changes' && (
          <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} rows={3}
            placeholder="写下要修改的地方。任务会回到进行中，并保留这一稿。"
            className="block w-full animate-rise resize-none rounded-[10px] bg-white px-3 py-2.5 text-[13px] shadow-[inset_0_0_0_1px_#e6e6ea] outline-none placeholder:text-ink-4 focus:shadow-[inset_0_0_0_1px_#c9c9cf]" />
        )}
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-line px-4 py-3">
        {mode === 'idle' ? (
          <>
            <Button onClick={() => setMode('changes')}>请修改</Button>
            <Button variant="primary" icon={<Check size={14} strokeWidth={2.6} />} onClick={() => approve(t.id)}>通过验收</Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={() => setMode('idle')}>取消</Button>
            <Button variant="primary" disabled={!text.trim()} onClick={() => { requestChanges(t.id, text.trim()); setMode('idle'); setText(''); }}>提交修改意见</Button>
          </>
        )}
      </div>
    </Card>
  );
}

function DonePanel({ t }: { t: Task }) {
  const { state: s, go } = useStore();
  const art = getArtifact(s, t.artifactId);
  const v = art?.versions.find((x) => x.id === t.versionId);
  const decs = s.decisions.filter((d) => d.usedBy.includes(t.id));
  const r = t.reviews.filter((x) => x.result === 'approved').at(-1);
  return (
    <Card className="mt-5 px-4 py-3.5">
      <div className="flex items-center gap-2">
        <StatusIcon status="done" />
        <span className="text-[13px] font-medium">已验收</span>
        <span className="text-[12px] text-ink-3">{r?.time}{t.reviews.some((x) => x.result === 'changes') ? ` · 经过 ${t.reviews.filter((x) => x.result === 'changes').length} 轮修改` : ''}</span>
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-3 text-[12.5px]">
        <Fact label="交付物">{art && v ? <button className="truncate text-ink hover:underline" onClick={() => go({ view: 'artifact', id: art.id, version: v.id })}>{art.title} {v.label}</button> : '—'}</Fact>
        <Fact label="决定">{decs.length ? `引用 ${decs.length} 条，未新增` : '没有新增决定'}</Fact>
        <Fact label="归入">{projectName(t.project)}</Fact>
      </div>
    </Card>
  );
}

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="min-w-0">
    <div className="text-[12px] text-ink-3">{label}</div>
    <div className="mt-0.5 truncate text-ink">{children}</div>
  </div>
);

