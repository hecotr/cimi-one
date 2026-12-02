import { useState } from 'react';
import { ArrowLeft, Bot, MessageSquare, Paperclip } from 'lucide-react';
import type { AgentInfo, ConversationReference, Env, Task } from '../data/types';
import { getTask, useStore } from '../store';
import { Button, Card, EmptyState, StatusIcon, cn, statusLabel } from '../ui';
import { Composer } from './Composer';
import { TopBar } from './Shell';

export const envLabel = (env: Env) => env === 'local' ? '本地 VDI' : env === 'hybrid' ? '云端 + 本地' : '云端';
export const workerSource: Record<AgentInfo['source'], string> = { auto: '自主生成', custom: '我创建的', hub: 'Agent Hub' };

function workerRole(task: Task, worker: string, agent?: AgentInfo) {
  if (task.kind === 'impact') {
    return worker === '技术调研' ? '核对接口变化及引用来源' : '汇总影响并起草修改建议';
  }
  return task.agents.length === 1 ? task.goal : agent?.desc;
}

export function TaskWorkerLinks({ task, compact, className }: { task: Task; compact?: boolean; className?: string }) {
  const { state: s, go } = useStore();
  if (!task.agents.length) return null;
  return (
    <div className={cn('flex min-w-0 flex-wrap items-center gap-1', className)}>
      {task.agents.map((worker) => {
        const role = workerRole(task, worker, s.agents.find((x) => x.name === worker));
        return (
          <button
            key={worker}
            onClick={() => go({ view: 'worker', id: task.id, worker })}
            aria-label={`与${worker}对话`}
            title={role}
            className={cn('flex min-w-0 items-start gap-1 rounded-md px-1.5 py-1 text-left text-[11.5px] text-ink-2 hover:bg-fill hover:text-ink', !compact && 'basis-full')}
          >
            <MessageSquare className="mt-[2px] shrink-0" size={12} />
            <span className="min-w-0 break-words">{worker}{!compact && role && <span className="ml-1.5 text-ink-3">{role}</span>}</span>
          </button>
        );
      })}
    </div>
  );
}

export function WorkerView({ taskId, worker }: { taskId: string; worker: string }) {
  const { state: s, go, messageWorker } = useStore();
  const [referenceKey, setReferenceKey] = useState('');
  const [requestRevision, setRequestRevision] = useState(false);
  const task = getTask(s, taskId);
  if (!task?.agents.includes(worker)) return null;
  const agent = s.agents.find((x) => x.name === worker);
  const taskNotes = task.notes.filter((note) => note.worker === worker);
  const readonly = task.status === 'done' || task.status === 'cancelled';
  const revising = requestRevision && task.status === 'review';
  const references = new Map<string, ConversationReference>();
  for (const artifact of s.artifacts) {
    const version = [...artifact.versions].reverse().find((v) => v.status === 'accepted' || (v.id === task.versionId && v.status === 'review'));
    if (version && (artifact.project === task.project || artifact.id === task.artifactId)) {
      references.set(artifact.id, { title: `${artifact.title} · ${version.label}`, to: { view: 'artifact', id: artifact.id, version: version.id } });
    }
  }
  for (const resource of s.resources) {
    if (resource.status === 'ok' && (!task.project || resource.projects.includes(task.project))) {
      references.set(resource.id, { title: resource.name });
    }
  }
  const reference = references.get(referenceKey);
  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label="Worker 对话">
      <TopBar
        left={<Button size="sm" variant="ghost" icon={<ArrowLeft size={14} />} onClick={() => go({ view: 'home' })}>返回主对话</Button>}
        right={<Button size="sm" variant="ghost" onClick={() => go({ view: 'task', id: task.id })}>查看任务</Button>}
      />
      <div className="shrink-0 border-y border-line px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <Bot size={16} className="shrink-0 text-cimi" />
          <h1 className="break-words text-[16px] font-semibold">{worker}</h1>
          <span className="text-[12px] text-ink-3">{envLabel(agent?.env ?? task.env)}</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-ink-2">
          <StatusIcon status={task.status} size={12} />
          <span>{task.title} · {statusLabel[task.status]}</span>
        </div>
        <p className="mt-1 break-words text-[12px] text-ink-3">{workerRole(task, worker, agent)}</p>
      </div>
      <div className="scroll-thin min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {taskNotes.length === 0 && <EmptyState icon={<MessageSquare size={16} />} title="还没有任务内消息" note="这里的补充只提供给当前任务中的这位 Worker。" />}
        {taskNotes.map((note, i) => (
          <Card key={i} className="ml-auto w-fit max-w-[92%] space-y-1 px-3 py-2.5">
            <p className="whitespace-pre-wrap break-words">{note.text}</p>
            {note.references?.map((item) => item.to ?
              <button key={item.title} className="block text-left text-[12px] text-ink-2 underline" onClick={() => item.to && go(item.to)}>{item.title}</button> :
              <p className="text-[12px] text-ink-2" key={item.title}>{item.title}</p>
            )}
            <p className="text-[11px] text-ink-3">已记录 · {note.time}</p>
          </Card>
        ))}
      </div>
      {readonly ? <p className="border-t border-line px-4 py-3 text-[12px] text-ink-3">此任务已结束，可在任务详情查看交付与修订记录。</p> : (
        <div className="px-4 pb-4">
          {task.status === 'review' && (
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant={revising ? 'primary' : 'secondary'} aria-pressed={revising} onClick={() => setRequestRevision(!revising)}>要求修改</Button>
              {revising && <span className="text-[12px] text-wait-ink">提交修改意见后，任务会继续执行并生成下一稿。</span>}
            </div>
          )}
          <Composer
            compact
            label="补充给当前 Worker"
            placeholder={revising ? `说明要 ${worker} 修改什么` : `给 ${worker} 发消息`}
            sendLabel={revising ? '提交修改意见' : '发送'}
            onSend={(text) => {
              messageWorker(task.id, worker, text, reference ? [reference] : [], revising);
              setReferenceKey('');
              setRequestRevision(false);
            }}
            actions={references.size > 0 && (
              <label className="flex min-w-0 items-center gap-1 pl-1 text-ink-3">
                <Paperclip size={14} className="shrink-0" />
                <select aria-label="引用资料" value={referenceKey} onChange={(e) => setReferenceKey(e.target.value)} className="max-w-48 truncate rounded-md bg-transparent py-1 text-[12px]">
                  <option value="">引用资料</option>
                  {[...references].map(([key, item]) => <option key={key} value={key}>{item.title}</option>)}
                </select>
              </label>
            )}
          />
        </div>
      )}
    </section>
  );
}
