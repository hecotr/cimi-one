import { useState, type ReactNode } from 'react';
import { ArrowRight, Bookmark, Clock, KeyRound, Pause, Play, Radar, X } from 'lucide-react';
import { getTask, useStore } from '../store';
import { projectName } from '../data/seed';
import { Badge, Button, StatusIcon, cn, statusLabel } from '../ui';

export function SheetLayer() {
  const { state: s, openSheet } = useStore();
  if (!s.sheet) return null;
  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-black/[0.03] animate-fade min-[980px]:absolute" onMouseDown={() => openSheet(null)}>
      <div className="m-2 flex w-[min(420px,calc(100%-1rem))] animate-sheet flex-col overflow-hidden rounded-[14px] bg-white shadow-pop" onMouseDown={(e) => e.stopPropagation()}>
        {s.sheet.kind === 'watch' && <WatchSheet key={s.sheet.id} id={s.sheet.id} />}
        {s.sheet.kind === 'alert' && <AlertSheet id={s.sheet.id} />}
        {s.sheet.kind === 'decision' && <DecisionSheet id={s.sheet.id} />}
      </div>
    </div>
  );
}

function Head({ kind, title, badge }: { kind: string; title: string; badge?: ReactNode }) {
  const { openSheet } = useStore();
  return (
    <div className="flex items-start gap-3 px-5 pb-4 pt-4">
      <div className="min-w-0 flex-1">
        <div className="text-[12px] text-ink-3">{kind}</div>
        <div className="mt-1 flex items-center gap-2">
          <h2 className="text-[17px] font-semibold tracking-[-0.015em]">{title}</h2>
          {badge}
        </div>
      </div>
      <button aria-label="关闭" onClick={() => openSheet(null)} className="inline-flex size-7 items-center justify-center rounded-[8px] text-ink-3 hover:bg-fill hover:text-ink"><X size={15} /></button>
    </div>
  );
}

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex gap-4 py-1.5 text-[13px]">
    <span className="w-[72px] shrink-0 text-ink-3">{label}</span>
    <span className="min-w-0 flex-1 text-ink">{children}</span>
  </div>
);

function WatchSheet({ id }: { id: string }) {
  const { state: s, act, reauthorize, openSheet } = useStore();
  const [editing, setEditing] = useState(false);
  const w = s.watches.find((x) => x.id === id);
  if (!w) return null;
  const alert = s.alerts.find((a) => a.watchId === id && a.state !== 'seen');
  const blocked = w.status === 'blocked';
  return (
    <>
      <Head kind="持续关注" title={w.title} badge={blocked ? <Badge tone="fail" dot>检查受阻</Badge> : w.status === 'paused' ? <Badge>已暂停</Badge> : w.status === 'ended' ? <Badge>已结束</Badge> : <Badge tone="done" dot live>关注中</Badge>} />
      <div className="scroll-thin flex-1 overflow-y-auto px-5 pb-5">
        {blocked ? (
          <div className="rounded-[12px] bg-fail-soft/70 px-4 py-3.5">
            <div className="text-[13px] font-medium text-[#b8292f]">检查中断，期间的变化可能没有被发现</div>
            <div className="mt-1 text-[12.5px] leading-relaxed text-[#8f2a2e]">{w.blockedReason}。最后一次成功检查是 {w.lastOk}。</div>
            <Button className="mt-3" variant="primary" icon={<KeyRound size={13} />} onClick={() => reauthorize(id)}>重新授权飞书</Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-[10px] bg-fill/70 px-3 py-2.5"><div className="text-[12px] text-ink-3">最近成功检查</div><div className="mt-0.5 text-[13px] font-medium tabular-nums">{w.lastOk}</div></div>
            <div className="rounded-[10px] bg-fill/70 px-3 py-2.5"><div className="text-[12px] text-ink-3">最近一次变化</div><div className="mt-0.5 text-[13px] font-medium tabular-nums">{w.lastChange ?? '暂无'}</div></div>
          </div>
        )}
        {alert && (
          <button onClick={() => openSheet({ kind: 'alert', id: alert.id })} className="mt-3 flex w-full items-center gap-3 rounded-[10px] bg-wait-soft/70 px-3.5 py-2.5 text-left hover:bg-wait-soft">
            <StatusIcon status="review" />
            <span className="flex-1 text-[13px] text-wait-ink">{alert.title}</span>
            <ArrowRight size={14} className="text-wait-ink" />
          </button>
        )}

        {editing ? (
          <form className="mt-5 space-y-2" onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const target = String(data.get('target')).trim();
            const condition = String(data.get('condition')).trim();
            const until = String(data.get('until')).trim();
            if (!target || !condition || !until) return;
            act((d) => { Object.assign(d.watches.find((item) => item.id === id)!, { target, condition, until }); });
            setEditing(false);
          }}>
            <label className="grid gap-1">关注对象<input name="target" defaultValue={w.target} required className="min-w-0 rounded-md border border-line-2 px-2 py-1.5" /></label>
            <label className="grid gap-1">何时提醒<input name="condition" defaultValue={w.condition} required className="min-w-0 rounded-md border border-line-2 px-2 py-1.5" /></label>
            <label className="grid gap-1">有效期<input name="until" defaultValue={w.until} required className="min-w-0 rounded-md border border-line-2 px-2 py-1.5" /></label>
            <div className="flex justify-end gap-2">
              <Button size="sm" type="button" variant="ghost" onClick={() => setEditing(false)}>取消</Button>
              <Button size="sm" type="submit" variant="primary">保存</Button>
            </div>
          </form>
        ) : (
          <div className="mt-5">
            <Field label="关注对象">{w.target}</Field>
            <Field label="来源">{w.sources.join('、')}</Field>
            <Field label="何时提醒">{w.condition}</Field>
            <Field label="有效期">{w.until}</Field>
            <Field label="所属项目">{projectName(w.project)}</Field>
            {w.status !== 'ended' && <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>调整关注范围</Button>}
          </div>
        )}

        <div className="mt-5 caps uppercase">检查记录</div>
        <div className="mt-2">
          {[...w.history].reverse().map((h, i, arr) => (
            <div key={i} className="relative flex gap-3 pb-3">
              {i < arr.length - 1 && <span className="absolute left-[4px] top-[14px] h-full w-px bg-line-2" />}
              <span className={cn('relative z-10 mt-[6px] size-[9px] shrink-0 rounded-full ring-[3px] ring-white', h.result === 'ok' ? 'bg-ink-4' : h.result === 'change' ? 'bg-wait' : 'bg-fail')} />
              <div className="min-w-0 flex-1">
                <div className={cn('text-[13px]', h.result === 'blocked' ? 'text-[#b8292f]' : 'text-ink')}>{h.note}</div>
                <div className="text-[12px] tabular-nums text-ink-3">{h.time}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {w.status !== 'ended' && (
        <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
          <Button variant="ghost" onClick={() => act((d) => { d.watches.find((x) => x.id === id)!.status = 'ended'; d.sheet = null; d.toast = { id: d.seq++, text: '已结束关注，历史记录保留' }; })}>结束关注</Button>
          {w.status === 'paused'
            ? <Button icon={<Play size={13} />} onClick={() => act((d) => { d.watches.find((x) => x.id === id)!.status = 'active'; })}>恢复</Button>
            : !blocked && <Button icon={<Pause size={13} />} onClick={() => act((d) => { d.watches.find((x) => x.id === id)!.status = 'paused'; })}>暂停</Button>}
        </div>
      )}
    </>
  );
}

function AlertSheet({ id }: { id: string }) {
  const { state: s, analyze, snooze, go, openSheet, act } = useStore();
  const a = s.alerts.find((x) => x.id === id);
  if (!a) return null;
  const task = getTask(s, a.taskId);
  const added = a.after.filter((l) => !a.before.includes(l));
  const removed = a.before.filter((l) => !a.after.includes(l));
  return (
    <>
      <Head kind="变化提醒" title={a.title} badge={a.state === 'analyzing' ? <Badge tone="run" dot>分析中</Badge> : a.state === 'snoozed' ? <Badge>已延后</Badge> : null} />
      <div className="scroll-thin flex-1 overflow-y-auto px-5 pb-5">
        <div className="text-[12.5px] text-ink-3">{a.source} · {a.time}</div>
        <div className="mt-4 overflow-hidden rounded-[12px] shadow-[0_0_0_1px_var(--color-line-2)]">
          <div className="flex items-center bg-fill/70 px-3.5 py-2 font-mono text-[12px] text-ink-2">
            {a.field}
            <span className="ml-auto font-sans text-[11.5px] text-ink-3"><span className="text-done">+{added.length}</span> <span className="text-fail">−{removed.length}</span></span>
          </div>
          <div className="py-1.5 font-mono text-[12px] leading-[1.9]">
            {[...new Set([...a.before, ...a.after])].sort((x, y) => a.after.indexOf(x) - a.after.indexOf(y)).map((l, i) => {
              const add = added.includes(l), del = removed.includes(l);
              return (
                <div key={i} className={cn('flex px-3.5', add && 'bg-done-soft text-done', del && 'bg-fail-soft text-fail line-through')}>
                  <span className="w-4 shrink-0 select-none text-ink-4">{add ? '+' : del ? '−' : ''}</span>
                  <span className="whitespace-pre">{l}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="mt-4 rounded-[10px] bg-fill/70 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink-2">
          符合你设定的提醒条件：字段必填项变化。蓝图 V2 中有 2 处提到这个接口。
        </div>
        {task && (
          <button onClick={() => go({ view: 'task', id: task.id })} className="mt-4 flex w-full items-center gap-3 rounded-[10px] bg-white px-3.5 py-2.5 text-left shadow-card hover:shadow-raise">
            <StatusIcon status={task.status} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium">{task.title}</span>
              <span className="block text-[12px] text-ink-3">由这条提醒创建 · {statusLabel[task.status]}</span>
            </span>
            <ArrowRight size={14} className="text-ink-4" />
          </button>
        )}
        <button onClick={() => openSheet({ kind: 'watch', id: a.watchId })} className="mt-4 flex items-center gap-1.5 text-[12.5px] text-ink-3 hover:text-ink">
          <Radar size={13} /> 查看关注设置与检查记录
        </button>
      </div>
      {!task && (
        <div className="flex items-center gap-2 border-t border-line px-5 py-3">
          <Button variant="ghost" onClick={() => act((d) => { const x = d.alerts.find((y) => y.id === id)!; x.state = 'seen'; d.sheet = null; d.toast = { id: d.seq++, text: '已忽略这次变化，关注继续' }; })}>忽略</Button>
          <Button className="ml-auto" icon={<Clock size={13} />} onClick={() => snooze(id)}>明天再提醒</Button>
          <Button variant="primary" onClick={() => analyze(id)}>分析影响</Button>
        </div>
      )}
    </>
  );
}

function DecisionSheet({ id }: { id: string }) {
  const { state: s, act, go } = useStore();
  const d = s.decisions.find((x) => x.id === id);
  if (!d) return null;
  const used = d.usedBy.map((t) => getTask(s, t)).filter(Boolean);
  return (
    <>
      <Head kind={`项目决定 · ${projectName(d.project)}`} title={d.content} badge={<Badge tone="done">已确认</Badge>} />
      <div className="scroll-thin flex-1 overflow-y-auto px-5 pb-5">
        <div className="rounded-[12px] bg-cimi-soft/60 px-4 py-3.5">
          <div className="flex items-center gap-1.5 text-[12px] text-[#5b3fd6]"><Bookmark size={12} />来自你的原话 · {d.time}</div>
          <div className="mt-1.5 text-[14px] leading-relaxed text-ink">「{d.quote}」</div>
          <button onClick={() => act((x) => { x.route = { view: 'home' }; x.sheet = null; x.highlight = d.msgId; })} className="mt-2 text-[12.5px] font-medium text-[#5b3fd6] hover:underline">在对话中查看</button>
        </div>
        <div className="mt-5">
          <Field label="主题">{d.topic}</Field>
          <Field label="记录方式">在主对话中明确表态，当时没有任务</Field>
          <Field label="适用范围">{projectName(d.project)} 项目</Field>
        </div>
        <div className="mt-5 caps uppercase">被这些任务引用</div>
        <div className="mt-2 space-y-1.5">
          {used.length === 0 && <div className="text-[12.5px] text-ink-3">还没有任务引用这条决定。</div>}
          {used.map((t) => t && (
            <button key={t.id} onClick={() => go({ view: 'task', id: t.id })} className="flex w-full items-center gap-2.5 rounded-[10px] px-2 py-2 text-left hover:bg-fill/70">
              <StatusIcon status={t.status} />
              <span className="flex-1 truncate text-[13px]">{t.title}</span>
              <span className="text-[12px] text-ink-3">{statusLabel[t.status]}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
        <Button variant="ghost" onClick={() => act((x) => void (x.toast = { id: x.seq++, text: '可以在对话里说明要改成什么，旧决定会保留并标记为已替代' }))}>更正内容</Button>
        <Button onClick={() => act((x) => void (x.toast = { id: x.seq++, text: '可选择移到其他项目，原话来源保持不变' }))}>修改归属</Button>
      </div>
    </>
  );
}
