import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, Bookmark, Bot, ChartColumn, ChevronLeft, Clock, Database, FileText, MessageSquare, Plus, Radar, Sparkles } from 'lucide-react';
import { PROJECTS, projectName } from '../data/seed';
import type { WorkTab } from '../data/types';
import { inboxItems, useStore } from '../store';
import { Badge, Button, Card, StatusIcon, cn, statusLabel } from '../ui';
import { Board, NewTaskForm } from './Board';
import { Overview } from './Home';
import { AgentsPage, MemoryPage, ProactivePage, ResourcesPage } from './Pages';
import { InboxList } from './Shell';
import { envLabel, workerSource } from './Workers';

const myWorkTabs = [
  { id: 'tasks', label: '任务' }, { id: 'projects', label: '项目' },
  { id: 'assets', label: '资产' }, { id: 'overview', label: '概况' },
] as const;
type MyWorkTab = (typeof myWorkTabs)[number]['id'];
const isMyWorkTab = (view: WorkTab): view is MyWorkTab => myWorkTabs.some(({ id }) => id === view);

const primaryTabs = [
  { id: 'work', label: '我的工作' }, { id: 'inbox', label: '待办' },
  { id: 'memory', label: '知识与记忆' }, { id: 'more', label: '更多' },
] as const;
type PrimaryTab = (typeof primaryTabs)[number]['id'];

const moreSections = [
  { label: 'Agent 与能力', items: [
    { id: 'workers', label: 'Worker', icon: Bot },
    { id: 'capabilities', label: '能力', icon: Sparkles },
  ] },
  { label: '主动工作', items: [
    { id: 'watch', label: '关注', icon: Radar },
    { id: 'schedule', label: '定时', icon: Clock },
    { id: 'insights', label: '洞察', icon: ChartColumn },
  ] },
  { label: '执行设置', items: [
    { id: 'resources', label: '资源与设备', icon: Database },
  ] },
] as const;

const views: Record<PrimaryTab, readonly WorkTab[]> = {
  work: myWorkTabs.map(({ id }) => id),
  inbox: ['inbox'],
  memory: ['memory'],
  more: ['more', ...moreSections.flatMap((section) => section.items.map((item) => item.id))],
};

export function WorkPanel({ visible }: { visible: boolean }) {
  const { state: s, act } = useStore();
  const [activeViews, setActiveViews] = useState<Set<WorkTab>>(() => new Set(['tasks']));
  const lastWorkTab = useRef<MyWorkTab>('tasks');
  const primary = isMyWorkTab(s.workTab) ? 'work' : s.workTab === 'memory' || s.workTab === 'inbox' ? s.workTab : 'more';
  const hasInboxItems = inboxItems(s).length > 0 || s.msgs.some((m) => m.role === 'cimi' && m.choice && !m.choice.picked);
  useEffect(() => {
    if (isMyWorkTab(s.workTab)) lastWorkTab.current = s.workTab;
  }, [s.workTab]);

  const select = (id: WorkTab) => {
    setActiveViews((views) => views.has(id) ? views : new Set([...views, id]));
    act((d) => void (d.workTab = id));
  };
  const content: Record<WorkTab, ReactNode> = {
    tasks: <Board />, memory: <MemoryPage embedded />, projects: <ProjectsPanel />, workers: <WorkerCatalog />,
    assets: <AssetsPanel />, inbox: <InboxList />, overview: <Overview />, watch: <ProactivePage section="watch" />,
    schedule: <ProactivePage section="schedule" />, insights: <ProactivePage section="insights" />,
    capabilities: <AgentsPage embedded />, resources: <ResourcesPage embedded />,
    more: <MoreMenu onSelect={select} />,
  };
  return (
    <aside aria-label="工作面板" className={cn(
      'min-h-0 min-w-0 shrink-0 flex-col border-t border-line bg-white min-[980px]:w-[50%] min-[980px]:border-l min-[980px]:border-t-0',
      visible ? 'flex' : 'hidden',
    )}>
      <PanelTabs
        idPrefix="work-primary" label="工作视图" items={primaryTabs} active={primary}
        onSelect={(id) => select(id === 'work' ? lastWorkTab.current : id)}
        indicator={hasInboxItems ? 'inbox' : undefined}
      />
      {primaryTabs.map(({ id }) => (
        <section
          key={id}
          role="tabpanel"
          id={`work-primary-view-${id}`}
          aria-labelledby={`work-primary-tab-${id}`}
          hidden={id !== primary}
          className={cn('min-h-0 min-w-0 flex-1 flex-col', id === primary ? 'flex' : 'hidden')}
        >
          {id === 'work' && (
            <PanelTabs
              idPrefix="my-work" label="我的工作视图" items={myWorkTabs}
              active={isMyWorkTab(s.workTab) ? s.workTab : lastWorkTab.current}
              onSelect={select} secondary
            />
          )}
          {id === 'more' && primary === 'more' && s.workTab !== 'more' && (
            <div className="border-b border-line px-3 py-1.5 sm:px-4">
              <Button size="sm" variant="ghost" icon={<ChevronLeft size={14} />} onClick={() => {
                select('more');
                document.getElementById('work-primary-tab-more')?.focus();
              }}>返回更多</Button>
            </div>
          )}
          {views[id].map((view) => (
            <div
              key={view} hidden={s.workTab !== view}
              id={id === 'work' ? `my-work-view-${view}` : undefined}
              role={id === 'work' ? 'tabpanel' : undefined}
              aria-labelledby={id === 'work' ? `my-work-tab-${view}` : undefined}
              className="scroll-thin min-h-0 min-w-0 flex-1 px-3 pb-5 pt-3 min-[980px]:overflow-y-auto sm:px-4"
            >
              {(activeViews.has(view) || s.workTab === view) && content[view]}
            </div>
          ))}
        </section>
      ))}
    </aside>
  );
}

function PanelTabs<T extends string>({ idPrefix, label, items, active, onSelect, indicator, secondary }: {
  idPrefix: string;
  label: string;
  items: readonly { id: T; label: string }[];
  active: T;
  onSelect: (id: T) => void;
  indicator?: T;
  secondary?: boolean;
}) {
  return (
    <div role="tablist" aria-label={label} className={cn(
      'grid shrink-0 grid-cols-4 gap-1 border-b border-line px-3 sm:px-4',
      secondary ? 'bg-canvas/70 py-1.5' : 'py-2.5',
    )}>
      {items.map(({ id, label: title }, index) => {
        const selected = id === active;
        return (
          <button
            key={id} type="button" role="tab"
            id={`${idPrefix}-tab-${id}`}
            aria-controls={`${idPrefix}-view-${id}`}
            aria-description={indicator === id ? '有待处理事项' : undefined}
            aria-selected={selected} tabIndex={selected ? 0 : -1}
            className={cn(
              'rounded-md px-1.5 py-1.5 text-center text-[12.5px]',
              selected ? (secondary ? 'bg-white font-medium text-ink shadow-ring' : 'bg-ink font-medium text-white') : 'text-ink-2 hover:bg-fill',
            )}
            onClick={() => onSelect(id)}
            onKeyDown={(event) => {
              const next = { ArrowLeft: (index + items.length - 1) % items.length, ArrowRight: (index + 1) % items.length, Home: 0, End: items.length - 1 }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              onSelect(items[next].id);
              document.getElementById(`${idPrefix}-tab-${items[next].id}`)?.focus();
            }}
          >
            {title}
            {indicator === id && <span aria-hidden="true" className="ml-1 inline-block size-1.5 align-super rounded-full bg-wait" />}
          </button>
        );
      })}
    </div>
  );
}

function MoreMenu({ onSelect }: { onSelect: (id: WorkTab) => void }) {
  return (
    <div className="space-y-4">
      {moreSections.map((section) => (
        <section key={section.label}>
          <h2 className="mb-1.5 px-1 text-[12px] font-medium text-ink-2">{section.label}</h2>
          <Card className="space-y-0.5 p-1">
            {section.items.map(({ id, label, icon: Icon }) => (
              <PanelLink key={id} label={label} icon={<Icon size={14} />} onClick={() => onSelect(id)} />
            ))}
          </Card>
        </section>
      ))}
    </div>
  );
}

function ProjectsPanel() {
  const { state: s, go, openSheet } = useStore();
  return (
    <div className="space-y-2.5">
      <h2 className="text-[14px] font-semibold">项目</h2>
      {PROJECTS.map((project) => {
        const tasks = s.tasks.filter((t) => t.project === project.id);
        const artifacts = s.artifacts.filter((artifact) => artifact.project === project.id);
        const decisions = s.decisions.filter((decision) => decision.project === project.id);
        return (
          <details className="rounded-xl border border-line px-3 py-2" key={project.id}>
            <summary className="cursor-pointer py-1 text-[13px] font-medium">{project.name}</summary>
            <div className="mt-1 space-y-3">
              <Button size="sm" variant="ghost" icon={<ArrowUpRight size={13} />} onClick={() => go({ view: 'project', id: project.id })}>打开项目空间</Button>
              <ProjectGroup label="任务" count={tasks.length}>
                {tasks.map((task) => <PanelLink key={task.id} label={task.title} note={statusLabel[task.status]} icon={<StatusIcon status={task.status} size={14} />} onClick={() => go({ view: 'task', id: task.id })} />)}
              </ProjectGroup>
              <ProjectGroup label="资产" count={artifacts.length}><AssetRows ids={artifacts.map((item) => item.id)} /></ProjectGroup>
              <ProjectGroup label="决定" count={decisions.length}>
                {decisions.map((decision) => <PanelLink key={decision.id} label={decision.content} note={decision.time} icon={<Bookmark size={14} />} onClick={() => openSheet({ kind: 'decision', id: decision.id })} />)}
              </ProjectGroup>
            </div>
          </details>
        );
      })}
    </div>
  );
}

function ProjectGroup({ label, count, children }: { label: string; count: number; children: ReactNode }) {
  return (
    <section className="pb-1">
      <h3 className="mb-1 text-[12px] font-medium text-ink-2">{label} <span className="text-ink-3">{count}</span></h3>
      {count ? children : <p className="text-[12px] text-ink-3">暂无{label}</p>}
    </section>
  );
}

function AssetsPanel() {
  const { state: s } = useStore();
  return (
    <div className="space-y-2.5">
      <h2 className="text-[14px] font-semibold">工作资产</h2>
      {s.artifacts.length ? <Card className="divide-y divide-line"><AssetRows /></Card> : <p className="text-ink-3">暂无资产。</p>}
    </div>
  );
}

function AssetRows({ ids }: { ids?: string[] }) {
  const { state: s, go } = useStore();
  return s.artifacts.filter((item) => !ids || ids.includes(item.id)).map((artifact) => {
    const current = [...artifact.versions].reverse().find((version) => version.status === 'accepted');
    const candidate = [...artifact.versions].reverse().find((version) => version.status === 'review');
    return (
      <div key={artifact.id} className="flex flex-wrap items-center gap-1">
        <div className="min-w-32 flex-1">
          <PanelLink label={artifact.title} note={`${projectName(artifact.project)} · ${current ? `有效版本 ${current.label}` : '尚无验收版本'}`} icon={<FileText size={14} />}
            onClick={() => go({ view: 'artifact', id: artifact.id, version: (current ?? candidate)?.id })} />
        </div>
        {candidate && <Button size="sm" variant="ghost" onClick={() => go({ view: 'artifact', id: artifact.id, version: candidate.id })}>查看候选稿</Button>}
      </div>
    );
  });
}

function WorkerCatalog() {
  const { state: s, go } = useStore();
  const [delegateTo, setDelegateTo] = useState<string | null>(null);
  return (
    <div className="space-y-2.5">
      <h2 className="text-[14px] font-semibold">Worker</h2>
      {s.agents.map((worker) => {
        const tasks = s.tasks.filter((task) => task.agents.includes(worker.name));
        return (
          <Card key={worker.id} className="px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Bot className="shrink-0 text-ink-3" size={15} />
              <span className="font-medium">{worker.name}</span>
              <Badge>{workerSource[worker.source]}</Badge>
              <span className="text-[11.5px] text-ink-3">{envLabel(worker.env)}{!worker.enabled && ' · 已停用'}</span>
              {worker.enabled && <Button className="ml-auto" size="sm" variant="ghost" icon={<Plus size={13} />} onClick={() => setDelegateTo(delegateTo === worker.name ? null : worker.name)}>新建委托</Button>}
            </div>
            <p className="mt-1 text-[12px] text-ink-3">{worker.desc}</p>
            {tasks.length > 0 && <div className="mt-1.5">
              {tasks.map((task) => (
                <PanelLink key={task.id} label={task.title} note={statusLabel[task.status]} icon={<MessageSquare size={13} />}
                  onClick={() => go({ view: 'worker', id: task.id, worker: worker.name })} />
              ))}
            </div>}
            {worker.enabled && delegateTo === worker.name && <div className="mt-2"><NewTaskForm worker={worker.name} onClose={() => setDelegateTo(null)} /></div>}
          </Card>
        );
      })}
    </div>
  );
}

function PanelLink({ label, note, icon, onClick }: { label: string; note?: string; icon: ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-fill">
      <span className="shrink-0 text-ink-3">{icon}</span>
      <span className="min-w-0 flex-1 break-words">
        <span className="block text-[12.5px] text-ink">{label}</span>
        {note && <span className="block text-[11.5px] text-ink-3">{note}</span>}
      </span>
      <ArrowUpRight size={12} className="shrink-0 text-ink-3" />
    </button>
  );
}
