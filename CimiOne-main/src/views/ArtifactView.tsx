import { useMemo, useState, type ReactNode } from 'react';
import { Bookmark, Check, GitCompare, MessageSquarePlus, PenLine } from 'lucide-react';
import { getArtifact, getTask, useStore } from '../store';
import type { Artifact, Block, Requirement, Version } from '../data/types';
import { projectName } from '../data/seed';
import { Badge, Button, Segmented, StatusIcon, cn, statusLabel } from '../ui';
import { Crumbs, TopBar } from './Shell';

const vTone = (v: Version) => (v.status === 'accepted' ? 'done' : v.status === 'review' ? 'wait' : 'neutral') as 'done' | 'wait' | 'neutral';
const vText: Record<Version['status'], string> = { accepted: '当前有效', review: '待验收', draft: '草稿', superseded: '历史版本' };

function pickVersion(a: Artifact, id?: string) {
  return a.versions.find((v) => v.id === id) ?? [...a.versions].reverse().find((v) => v.status === 'review') ?? [...a.versions].reverse().find((v) => v.status === 'accepted') ?? a.versions.at(-1)!;
}

export function ArtifactView({ id, version, compare }: { id: string; version?: string; compare?: boolean | 'base' }) {
  const { state: s, go, approve, requestChanges } = useStore();
  const a = getArtifact(s, id);
  if (!a) return null;
  const v = pickVersion(a, version);
  const origin = a.versions.find((x) => x.id === v.basedOn);
  const idx = a.versions.indexOf(v);
  const prevDraft = v.taskId ? [...a.versions.slice(0, idx)].reverse().find((x) => x.taskId === v.taskId) : undefined;
  const base = compare === 'base' ? origin : prevDraft ?? origin;
  const task = getTask(s, v.taskId);
  const latest = a.versions.filter((x) => x.status !== 'superseded').at(-1)!;
  const setCompare = (c: boolean | 'base') => go({ view: 'artifact', id, version: v.id, compare: c });
  const mode = !compare ? 'read' : compare === 'base' && prevDraft ? 'base' : 'diff';

  return (
    <>
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          left={<Crumbs items={[{ label: projectName(a.project), to: { view: 'project', id: a.project } }, { label: '产物' }, { label: a.title }]} />}
          right={
            (prevDraft || origin) && (
              <Segmented<'read' | 'diff' | 'base'> size="sm" value={mode} onChange={(x) => setCompare(x === 'read' ? false : x === 'base' ? 'base' : true)} options={[
                { value: 'read', label: '阅读' },
                { value: 'diff', label: <span className="inline-flex items-center gap-1"><GitCompare size={12} />对比 {(prevDraft ?? origin)!.label}</span> },
                ...(prevDraft && origin ? [{ value: 'base' as const, label: `对比 ${origin.label}` }] : []),
              ]} />
            )
          }
        />
        <div className="scroll-thin flex-1 overflow-y-auto">
          {v.status === 'review' && task && (
            <div className="sticky top-0 z-10 bg-panel/90 px-6 pb-2 pt-1 backdrop-blur">
              <div className="mx-auto flex max-w-[680px] items-center gap-3 rounded-[12px] bg-white px-3.5 py-2.5 shadow-raise">
                <StatusIcon status="review" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{v.label} 等你验收</span>
                  <span className="block truncate text-[12px] text-ink-3">来自任务「{task.title}」· 在这里验收与任务页是同一条记录</span>
                </span>
                {!compare && base && <Button size="sm" variant="ghost" icon={<GitCompare size={13} />} onClick={() => setCompare(true)}>看改动</Button>}
                <Button size="sm" variant="primary" icon={<Check size={13} strokeWidth={2.6} />} onClick={() => approve(task.id)}>通过验收</Button>
              </div>
            </div>
          )}
          <article className="mx-auto max-w-[680px] px-6 pb-24 pt-6">
            <div className="flex items-center gap-2">
              <Badge tone={vTone(v)} dot>{v.label} · {vText[v.status]}</Badge>
              <span className="text-[12px] text-ink-3">{a.kind} · {v.time}</span>
            </div>
            <h1 className="mt-3 text-[26px] font-semibold tracking-[-0.025em]">{a.title}</h1>
            {!compare && <p className="mt-2 text-[12.5px] text-ink-3">选中任意段落，可以直接写下修改意见。</p>}
            {compare && base && <p className="mt-2 flex items-center gap-3 text-[12.5px] text-ink-3"><Legend tone="add">新增</Legend><Legend tone="del">删除</Legend>与 {base.label} 相比</p>}
            <div className="mt-6">
              {compare && base ? <DiffDoc base={base} cur={v} /> : (
                <EditableDoc a={a} v={v} latest={latest}
                  onReviewFeedback={task && v.status === 'review' ? (text) => requestChanges(task.id, text) : undefined} />
              )}
            </div>
          </article>
        </div>
      </div>
      <MetaPanel a={a} v={v} />
    </>
  );
}

const Legend = ({ tone, children }: { tone: 'add' | 'del'; children: ReactNode }) => (
  <span className="inline-flex items-center gap-1.5">
    <span className={cn('size-2.5 rounded-[3px]', tone === 'add' ? 'bg-done-soft shadow-[inset_0_0_0_1px_rgb(30_138_79/0.3)]' : 'bg-fail-soft shadow-[inset_0_0_0_1px_rgb(229_72_77/0.3)]')} />
    {children}
  </span>
);

function BlockBody({ b, changed }: { b: Block; changed?: boolean }) {
  if (b.kind === 'h') return <h2 className="text-[16px] font-semibold tracking-[-0.01em]">{b.text}</h2>;
  if (b.kind === 'table') return <Table rows={b.rows!} />;
  return <p className={cn('text-[14px] leading-[1.85] text-ink', changed && '')}>{b.text}</p>;
}

function Table({ rows, addedRows = [] }: { rows: string[][]; addedRows?: number[] }) {
  return (
    <div className="overflow-hidden rounded-[10px] shadow-[0_0_0_1px_var(--color-line-2)]">
      <table className="w-full border-collapse text-left text-[13px]">
        <thead>
          <tr className="bg-fill/70">{rows[0].map((c, i) => <th key={i} className="px-3 py-2 font-medium text-ink-2">{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.slice(1).map((r, i) => (
            <tr key={i} className={cn('border-t border-line', addedRows.includes(i + 1) && 'bg-done-soft')}>
              {r.map((c, j) => <td key={j} className="px-3 py-2 align-top leading-relaxed text-ink">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const spacing = (b: Block, i: number) => (b.kind === 'h' ? (i === 0 ? '' : 'mt-8') : 'mt-2.5');

function EditableDoc({ a, v, latest, onReviewFeedback }: { a: Artifact; v: Version; latest: Version; onReviewFeedback?: (t: string) => void }) {
  const { revise, act, go } = useStore();
  const [sel, setSel] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [scope, setScope] = useState<Requirement['scope']>('once');
  const [notes, setNotes] = useState<Record<string, string[]>>({});
  const outdated = v.id !== latest.id && v.status !== 'review';
  const headingOf = (id: string) => {
    const idx = v.blocks.findIndex((b) => b.id === id);
    return v.blocks.slice(0, idx + 1).reverse().find((b) => b.kind === 'h')?.text ?? '';
  };
  const close = () => { setSel(null); setText(''); setScope('once'); };
  const submit = (mode: 'revise' | 'comment') => {
    if (!sel || !text.trim()) return;
    if (mode === 'comment') {
      setNotes((n) => ({ ...n, [sel]: [...(n[sel] ?? []), text.trim()] }));
      act((d) => void (d.toast = { id: d.seq++, text: '已添加批注，不会触发修改' }));
    } else if (onReviewFeedback) onReviewFeedback(`第 ${headingOf(sel).split(' ')[0]} 节：${text.trim()}`);
    else revise(sel, text.trim(), scope);
    close();
  };

  return (
    <div>
      {v.blocks.map((b, i) => {
        const editable = b.kind !== 'h' && a.id === 'blueprint';
        const active = sel === b.id;
        const changed = v.changed?.includes(b.id) && v.status === 'review';
        return (
          <div key={b.id} className={spacing(b, i)}>
            <div
              onClick={() => editable && !active && (setSel(b.id), setText(''))}
              className={cn(
                'doc-block group relative -mx-3 rounded-[10px] px-3 py-1',
                editable && !active && 'cursor-text hover:bg-fill/60',
                active && 'bg-run-soft/60 shadow-[0_0_0_1.5px_rgb(47_143_240/0.35)]',
                changed && !active && 'shadow-[inset_2px_0_0_0_var(--color-run)]',
              )}
            >
              <BlockBody b={b} />
              {editable && !active && (
                <span className="pointer-events-none absolute -right-9 top-1.5 inline-flex size-7 items-center justify-center rounded-[8px] bg-white text-ink-3 opacity-0 shadow-ring transition-opacity group-hover:opacity-100">
                  <MessageSquarePlus size={14} />
                </span>
              )}
            </div>
            {notes[b.id]?.map((n, k) => (
              <div key={k} className="mt-1.5 flex items-center gap-2 text-[12px] text-ink-3"><PenLine size={12} />批注：{n}</div>
            ))}
            {active && (
              <div className="relative z-10 mt-2 animate-rise rounded-[12px] bg-white p-3 shadow-pop">
                <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[12px]">
                  <span className="inline-flex h-6 items-center rounded-[7px] bg-fill px-2 text-ink-2">基于 <b className="ml-1 font-medium text-ink">{v.label} · 第 {headingOf(b.id).split(' ')[0]} 节</b></span>
                  {onReviewFeedback && <span className="inline-flex h-6 items-center rounded-[7px] bg-wait-soft px-2 text-wait-ink">意见回到原任务，生成新一稿</span>}
                  {!onReviewFeedback && !outdated && v.status === 'accepted' && <span className="inline-flex h-6 items-center rounded-[7px] bg-fill px-2 text-ink-2">将创建关联修订任务</span>}
                </div>
                {outdated ? (
                  <div className="rounded-[9px] bg-wait-soft/70 px-3 py-2.5 text-[12.5px] text-wait-ink">
                    这一版之后已有 {latest.label}。要修改哪一版？
                    <div className="mt-2 flex gap-1.5">
                      <Button size="sm" onClick={() => { close(); go({ view: 'artifact', id: a.id, version: latest.id }); }}>打开 {latest.label} 再修改</Button>
                      <Button size="sm" variant="ghost" onClick={close}>取消</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} rows={2}
                      onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit('revise'); if (e.key === 'Escape') close(); }}
                      placeholder="这段想怎么改？例如：这次用表格说明提醒怎么转成任务"
                      className="block w-full resize-none bg-transparent text-[13px] leading-relaxed outline-none placeholder:text-ink-4" />
                    <div className="mt-2 flex items-center gap-2 border-t border-line pt-2.5">
                      {!onReviewFeedback && (
                        <>
                          <span className="text-[12px] text-ink-3">格式等要求适用于</span>
                          <Segmented<Requirement['scope']> size="sm" value={scope} onChange={setScope} options={[{ value: 'once', label: '仅本次' }, { value: 'project', label: '本项目以后' }]} />
                        </>
                      )}
                      <span className="ml-auto flex gap-1.5">
                        <Button size="sm" variant="ghost" onClick={close}>取消</Button>
                        <Button size="sm" disabled={!text.trim()} onClick={() => submit('comment')}>仅批注</Button>
                        <Button size="sm" variant="primary" disabled={!text.trim()} onClick={() => submit('revise')}>请修改</Button>
                      </span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function diffChars(aStr: string, bStr: string) {
  const tok = (x: string) => x.match(/[A-Za-z0-9_./-]+|\s+|./gu) ?? [];
  const a = tok(aStr), b = tok(bStr);
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: { t: 'eq' | 'del' | 'add'; s: string }[] = [];
  const push = (t: 'eq' | 'del' | 'add', c: string) => { const l = out.at(-1); if (l?.t === t) l.s += c; else out.push({ t, s: c }); };
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { push('eq', a[i]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) push('del', a[i++]);
    else push('add', b[j++]);
  }
  while (i < n) push('del', a[i++]);
  while (j < m) push('add', b[j++]);
  return out;
}

function DiffDoc({ base, cur }: { base: Version; cur: Version }) {
  const items = useMemo(() => {
    const baseMap = new Map(base.blocks.map((b) => [b.id, b]));
    return cur.blocks.map((b) => ({ b, prev: baseMap.get(b.id) }));
  }, [base, cur]);
  let changes = 0;
  const nodes = items.map(({ b, prev }, i) => {
    let body: ReactNode;
    if (b.kind === 'table') {
      const prevRows = prev?.rows?.map((r) => r.join('|')) ?? [];
      const added = b.rows!.map((r, k) => (k > 0 && !prevRows.includes(r.join('|')) ? k : -1)).filter((k) => k > 0);
      if (added.length) changes++;
      body = <Table rows={b.rows!} addedRows={added} />;
    } else if (!prev) {
      changes++;
      body = <div className="rounded-[6px] bg-done-soft px-1"><BlockBody b={b} /></div>;
    } else if (prev.text !== b.text) {
      changes++;
      const segs = diffChars(prev.text ?? '', b.text ?? '');
      const Tag = b.kind === 'h' ? 'h2' : 'p';
      const same = segs.filter((x) => x.t === 'eq').reduce((n, x) => n + x.s.length, 0);
      const ratio = same / Math.max(prev.text?.length ?? 1, b.text?.length ?? 1);
      if (ratio < 0.72) body = (
        <div className="space-y-1.5">
          <p className="rounded-[8px] bg-fail-soft/70 px-3 py-2 text-[14px] leading-[1.85] text-[#8f2a2e] line-through decoration-[#e5484d]/40">{prev.text}</p>
          <p className="rounded-[8px] bg-done-soft px-3 py-2 text-[14px] leading-[1.85] text-ink">{b.text}</p>
        </div>
      );
      else body = (
        <Tag className={b.kind === 'h' ? 'text-[16px] font-semibold' : 'text-[14px] leading-[1.85]'}>
          {segs.map((sg, k) => sg.t === 'eq' ? <span key={k}>{sg.s}</span> : sg.t === 'add'
            ? <span key={k} className="rounded-[3px] bg-done-soft text-done shadow-[0_0_0_1px_rgb(30_138_79/0.15)]">{sg.s}</span>
            : <span key={k} className="rounded-[3px] bg-fail-soft text-[#b8292f] line-through decoration-[#e5484d]/60">{sg.s}</span>)}
        </Tag>
      );
    } else body = <div className="opacity-55"><BlockBody b={b} /></div>;
    return <div key={b.id} className={spacing(b, i)}>{body}</div>;
  });
  return (
    <>
      <div className="mb-5 rounded-[10px] bg-fill/70 px-3 py-2 text-[12.5px] text-ink-2">共 {changes} 处改动，未改动的内容已淡化显示。</div>
      {nodes}
    </>
  );
}

function MetaPanel({ a, v }: { a: Artifact; v: Version }) {
  const { state: s, go, openSheet } = useStore();
  const task = getTask(s, v.taskId);
  const decs = s.decisions.filter((d) => v.decisionIds?.includes(d.id));
  const versions = [...a.versions].reverse();
  return (
    <aside className="scroll-thin flex min-w-0 shrink-0 flex-col border-t border-line md:w-[300px] md:overflow-y-auto md:border-l md:border-t-0">
      <div className="flex h-12 shrink-0 items-center px-4"><span className="text-[13px] font-semibold">版本</span><span className="ml-2 text-[12px] text-ink-3">{a.versions.length}</span></div>
      <div className="px-2.5">
        {versions.map((x, i) => {
          const cur = x.id === v.id;
          return (
            <button key={x.id} onClick={() => go({ view: 'artifact', id: a.id, version: x.id })}
              className={cn('relative flex w-full gap-3 rounded-[10px] px-2.5 py-2 text-left transition-colors', cur ? 'bg-white shadow-card' : 'hover:bg-fill/70')}>
              {i < versions.length - 1 && <span className="absolute left-[16px] top-[24px] h-[calc(100%-8px)] w-px bg-line-2" />}
              <span className={cn('relative z-10 mt-[5px] size-[9px] shrink-0 rounded-full ring-[3px] ring-panel',
                x.status === 'accepted' ? 'bg-done' : x.status === 'review' ? 'bg-wait' : x.status === 'draft' ? 'bg-white shadow-[inset_0_0_0_1.5px_var(--color-ink-4)]' : 'bg-ink-4')} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className={cn('text-[13px]', cur ? 'font-medium text-ink' : 'text-ink')}>{x.label}</span>
                  <span className={cn('text-[11.5px]', x.status === 'accepted' ? 'text-done' : x.status === 'review' ? 'text-wait-ink' : 'text-ink-4')}>{x.status === 'superseded' && /稿/.test(x.label) ? '已按意见重做' : vText[x.status]}</span>
                </span>
                <span className="mt-0.5 block truncate text-[12px] text-ink-3">{x.summary}</span>
                <span className="block text-[11.5px] text-ink-4">{x.time}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 px-4">
        <div className="caps uppercase">这一版的来源</div>
        <div className="mt-2 space-y-2">
          {task ? (
            <button onClick={() => go({ view: 'task', id: task.id })} className="flex w-full items-center gap-2.5 rounded-[10px] bg-white px-3 py-2.5 text-left shadow-card transition-shadow hover:shadow-raise">
              <StatusIcon status={task.status} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-medium">{task.title}</span>
                <span className="block text-[11.5px] text-ink-3">任务 · {statusLabel[task.status]}</span>
              </span>
            </button>
          ) : <div className="text-[12.5px] text-ink-3">{v.status === 'draft' ? '由你上传，尚未经过任务修改' : '—'}</div>}
          {v.requirement && (
            <div className="rounded-[10px] bg-fill/70 px-3 py-2.5">
              <div className="flex items-center gap-2 text-[11.5px] text-ink-3">
                附加要求 <Badge tone={v.requirement.scope === 'once' ? 'neutral' : 'cimi'} className="ml-auto bg-white">{v.requirement.scope === 'once' ? '仅本次生效' : '本项目以后都这样'}</Badge>
              </div>
              <div className="mt-1 text-[12.5px] text-ink">「{v.requirement.text}」</div>
              <div className="mt-0.5 text-[11.5px] text-ink-4">{v.requirement.source}</div>
            </div>
          )}
          {decs.map((d) => (
            <button key={d.id} onClick={() => openSheet({ kind: 'decision', id: d.id })} className="flex w-full items-center gap-2.5 rounded-[10px] bg-cimi-soft/70 px-3 py-2.5 text-left transition-colors hover:bg-cimi-soft">
              <Bookmark size={13} className="text-cimi" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-medium">{d.content}</span>
                <span className="block text-[11.5px] text-ink-3">项目决定 · {d.time}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
