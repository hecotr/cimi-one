import { useState, type FormEvent } from 'react';
import { Cloud, Monitor, Plus, Shuffle, SlidersHorizontal } from 'lucide-react';
import { STAGES, dayOf, useStore } from '../store';
import type { Env, Priority, Task, TaskStatus } from '../data/types';
import { PROJECTS, projectName } from '../data/seed';
import { Button, StatusIcon, cn, statusLabel } from '../ui';
import { TaskWorkerLinks } from './Workers';

const envIcon = (e: Env) => (e === 'local' ? <Monitor size={12} /> : e === 'hybrid' ? <Shuffle size={12} /> : <Cloud size={12} />);

const columns: TaskStatus[] = ['pending', 'running', 'review', 'done', 'waiting', 'paused', 'failed', 'cancelled'];
const priorityLabel: Record<Priority, string> = { high: '高', normal: '普通', low: '低' };
const requiresAttention = (t: Task) => t.status === 'review' || t.status === 'waiting' || t.status === 'failed';
const control = 'min-w-0 rounded-md border border-line-2 bg-white px-2 py-1.5 text-[12px]';

export function Board() {
  const { state: s } = useStore();
  const [creating, setCreating] = useState(false);
  const [project, setProject] = useState('all');
  const [status, setStatus] = useState<TaskStatus | 'all'>('all');
  const [priority, setPriority] = useState<Priority | 'all'>('all');
  const [day, setDay] = useState('all');
  const [attention, setAttention] = useState(false);
  const days = [...new Set([...STAGES.map((stage) => stage.day), ...s.tasks.map((t) => t.updatedAt.split(' ')[0])])];
  const filtered = s.tasks.filter((task) =>
    (project === 'all' || task.project === project) &&
    (status === 'all' || task.status === status) &&
    (priority === 'all' || (task.priority ?? 'normal') === priority) &&
    (day === 'all' || task.updatedAt.startsWith(day)) &&
    (!attention || requiresAttention(task)),
  );
  const visibleColumns = columns.filter((column, i) => i < 4 || filtered.some((t) => t.status === column));
  const filtersOn = project !== 'all' || status !== 'all' || priority !== 'all' || day !== 'all' || attention;

  return (
    <div className="min-w-0">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-[14px] font-semibold">任务看板</h2>
        <Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={() => setCreating(!creating)}>新建任务</Button>
      </div>
      {creating && <NewTaskForm onClose={() => setCreating(false)} onCreated={() => {
        setProject('all'); setStatus('all'); setPriority('all'); setDay('all'); setAttention(false);
      }} />}
      <details className="mb-3">
        <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-md px-1 py-1 text-[12px] text-ink-2 hover:text-ink">
          <SlidersHorizontal size={13} />筛选{filtersOn && <span className="rounded bg-run-soft px-1.5 text-run">已启用</span>}
        </summary>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <select aria-label="按项目筛选" className={control} value={project} onChange={(e) => setProject(e.target.value)}>
            <option value="all">所有项目</option><option value="">未归类</option>
            {PROJECTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select aria-label="按状态筛选" className={control} value={status} onChange={(e) => setStatus(e.target.value as TaskStatus | 'all')}>
            <option value="all">所有状态</option>{columns.map((column) => <option key={column} value={column}>{statusLabel[column]}</option>)}
          </select>
          <select aria-label="按优先级筛选" className={control} value={priority} onChange={(e) => setPriority(e.target.value as Priority | 'all')}>
            <option value="all">所有优先级</option>{Object.entries(priorityLabel).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
          </select>
          <select aria-label="按更新时间筛选" className={control} value={day} onChange={(e) => setDay(e.target.value)}>
            <option value="all">不限时间</option><option value={dayOf(s)}>今天更新</option>
            {days.filter((value) => value !== dayOf(s)).map((value) => <option value={value} key={value}>{value}</option>)}
          </select>
          <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={attention} onChange={(e) => setAttention(e.target.checked)} />需要关注</label>
        </div>
      </details>
      {filtersOn && !filtered.length && <p className="mb-2 text-[12px] text-ink-3">没有符合筛选条件的任务。</p>}
      <div aria-label="按状态浏览任务" tabIndex={0} className="scroll-thin overflow-x-auto px-px pb-2">
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${visibleColumns.length}, minmax(130px, 1fr))` }}>
          {visibleColumns.map((column) => {
            const tasks = filtered.filter((t) => t.status === column);
            return (
              <section key={column} aria-label={statusLabel[column]} className="min-h-36 min-w-0 rounded-xl bg-fill/65 p-1.5">
                <div className="flex items-center gap-1.5 px-1 py-1.5">
                  <StatusIcon status={column} size={13} />
                  <h3 className="text-[12px] font-medium">{statusLabel[column]}</h3>
                  <span className="ml-auto text-[11px] tabular-nums text-ink-3">{tasks.length}</span>
                </div>
                <div className="space-y-1.5">{tasks.map((t) => <TaskRow key={t.id} task={t} />)}</div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function NewTaskForm({ onClose, onCreated, worker }: { onClose: () => void; onCreated?: () => void; worker?: string }) {
  const { createTask } = useStore();
  const [goal, setGoal] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    if (!goal.trim()) return;
    createTask({ goal: goal.trim(), project: String(fields.get('project')), priority: fields.get('priority') as Priority, worker });
    onCreated?.();
    onClose();
  }
  return (
    <form onSubmit={submit} className="mb-3 space-y-2 rounded-xl border border-line-2 bg-white p-3">
      <label className="grid gap-1 text-xs font-medium">任务目标
        <textarea autoFocus required rows={2} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="说明希望交付什么" className={cn(control, 'w-full resize-y font-normal')} />
      </label>
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-xs">项目
          <select name="project" className={control}>
            <option value="">未归类</option>{PROJECTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs">优先级
          <select name="priority" className={control} defaultValue="normal">
            {Object.entries(priorityLabel).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
          </select>
        </label>
        <div className="ml-auto flex gap-1">
          <Button size="sm" type="button" variant="ghost" onClick={onClose}>取消</Button>
          <Button size="sm" type="submit" variant="primary" disabled={!goal.trim()}>创建任务</Button>
        </div>
      </div>
    </form>
  );
}

function TaskRow({ task }: { task: Task }) {
  const { state: s, go } = useStore();
  const selected = (s.route.view === 'task' || s.route.view === 'worker') && s.route.id === task.id;
  const active = task.stages.find((stage) => stage.state === 'active');
  const done = task.stages.filter((stage) => stage.state === 'done').length;
  const artifact = s.artifacts.find((a) => a.id === task.artifactId);
  const version = artifact?.versions.find((v) => v.id === task.versionId);
  const progress = task.status === 'running' && active ? `${active.label} · ${done}/${task.stages.length}`
    : task.status === 'review' ? '等你验收'
    : task.status === 'done' ? '已验收'
    : task.needs;
  return (
    <div className={cn('rounded-[9px] bg-white shadow-card', selected && 'ring-1 ring-run/50')}>
      <button onClick={() => go({ view: 'task', id: task.id })} className="grid w-full gap-1 rounded-[9px] px-2 py-2 text-left hover:bg-fill/60">
        <span className="break-words text-[12.5px] font-medium leading-snug">{task.title}</span>
        <span className="flex flex-wrap items-center gap-1 text-[11.5px] text-ink-3">{envIcon(task.env)} {projectName(task.project)}</span>
        {progress && <span className={cn('break-words text-[11.5px]', requiresAttention(task) ? 'text-wait-ink' : 'text-ink-2')}>{progress}</span>}
        {version && <span className="break-words text-[11.5px] text-ink-3">{version.label}</span>}
        <span className="text-[11px] text-ink-3">{task.updatedAt}{task.priority && task.priority !== 'normal' && ` · ${priorityLabel[task.priority]}优先级`}</span>
      </button>
      <TaskWorkerLinks task={task} compact className="border-t border-line px-1 py-1" />
    </div>
  );
}
