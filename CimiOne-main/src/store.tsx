import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type {
  Alert, AgentInfo, Artifact, AwayRow, Chip, ConversationReference, Decision, FocusItem, Memory, Msg, Priority, Requirement, Resource, Route, Sheet, Stage, Task, Watch, WorkTab,
} from './data/types';
import {
  blueprintV1Blocks, blueprintV2aBlocks, blueprintV2bBlocks, projectName, seedAgents, seedArtifacts, seedMemories, seedResources,
} from './data/seed';

export const STAGES = [
  { key: 'mon-am', day: '周一', label: '周一上午', clock: '09:40', hint: '告诉 Cimi 本周重点与分工' },
  { key: 'mon-pm', day: '周一', label: '周一下午', clock: '14:10', hint: '委托统一产品名并验收' },
  { key: 'tue', day: '周二', label: '周二', clock: '10:30', hint: '从蓝图选区发起修订' },
  { key: 'wed', day: '周三', label: '周三', clock: '09:15', hint: '查看关注状态，处理检查受阻' },
  { key: 'thu', day: '周四', label: '周四', clock: '11:05', hint: '查看接口变化并分析影响' },
  { key: 'fri', day: '周五', label: '周五', clock: '17:30', hint: '收尾：完成讲稿、结束本周重点' },
] as const;

export interface Schedule { id: string; title: string; cadence: string; next: string; status: 'active' | 'paused' }

export interface State {
  stage: number;
  clock: string;
  route: Route;
  back: Route[];
  sheet: Sheet | null;
  palette: boolean;
  highlight: string | null;
  setupOpen: boolean;
  setupDone: string[];
  setupHidden: boolean;
  workTab: WorkTab;
  msgs: Msg[];
  tasks: Task[];
  artifacts: Artifact[];
  focus: FocusItem[];
  watches: Watch[];
  alerts: Alert[];
  decisions: Decision[];
  memories: Memory[];
  agents: AgentInfo[];
  resources: Resource[];
  schedules: Schedule[];
  toast: { id: number; text: string } | null;
  draft: { text: string; focusId?: string; references?: ConversationReference[]; n: number } | null;
  endingFocus: string | null;
  seq: number;
}

const harnessTask = (): Task => ({
  id: 'th',
  kind: 'harness',
  title: '补充协作方案的重试策略',
  project: 'cimi-harness',
  status: 'review',
  goal: '在《Agent 协作方案》中补充子任务失败后的重试上限与回退策略',
  criteria: ['写明重试上限', '说明回退到哪个检查点', '不影响其他子任务的描述保持一致'],
  stages: [
    { label: '理解目标', state: 'done', detail: '来自上周四的评审意见' },
    { label: '查找依据', state: 'done', detail: '引用 V2 与 2 份评审纪要' },
    { label: '修改方案', state: 'done', detail: '改动第 4 节' },
    { label: '自检', state: 'done', detail: '术语与第 3 节一致' },
  ],
  agents: ['文档写作'],
  env: 'cloud',
  contexts: [
    { kind: 'artifact', title: 'Agent 协作方案 · V2', note: '当前有效版本' },
    { kind: 'kb', title: '架构评审纪要 11/20', note: 'Cimi 产品知识库' },
  ],
  requirements: [],
  artifactId: 'collab',
  versionId: 'v3',
  baseVersionId: 'v2',
  createdAt: '上周五 10:12',
  updatedAt: '上周五 11:40',
  summary: '在第 4 节补充：最多重试 3 次，仍失败则回退到上一个检查点并上报父任务。',
  checks: ['与第 3 节回调接口的状态定义一致', '未改动其他章节'],
  risks: ['「检查点」的粒度尚未在技术方案中定义'],
  notes: [],
  reviews: [],
});

export const initialState = (): State => ({
  stage: 0,
  clock: STAGES[0].clock,
  route: { view: 'home' },
  back: [],
  sheet: null,
  palette: false,
  highlight: null,
  setupOpen: false,
  setupDone: ['kb', 'feishu', 'vdi'],
  setupHidden: false,
  workTab: 'tasks',
  msgs: [],
  tasks: [harnessTask()],
  artifacts: seedArtifacts(),
  focus: [],
  watches: [],
  alerts: [],
  decisions: [],
  memories: seedMemories(),
  agents: seedAgents(),
  resources: seedResources(),
  schedules: [],
  toast: null,
  draft: null,
  endingFocus: null,
  seq: 1,
});

/* ---------- helpers ---------- */

type D = State;
const uid = (d: D, p: string) => `${p}${d.seq++}`;
export const dayOf = (d: D) => STAGES[d.stage].day;
export const nowLabel = (d: D) => `${dayOf(d)} ${d.clock}`;
const tick = (d: D, mins = 1) => {
  const [h, m] = d.clock.split(':').map(Number);
  const t = h * 60 + m + mins;
  d.clock = `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
const toast = (d: D, text: string) => { d.toast = { id: d.seq++, text }; };
const pushCimi = (d: D, m: Omit<Extract<Msg, { role: 'cimi' }>, 'id' | 'role' | 'time'>) => {
  const msg = { id: uid(d, 'm'), role: 'cimi' as const, time: d.clock, ...m };
  d.msgs.push(msg);
  return msg;
};
export const getTask = (d: D, id?: string) => d.tasks.find((t) => t.id === id);
export const getArtifact = (d: D, id?: string) => d.artifacts.find((a) => a.id === id);
const stagesOf = (labels: [string, string][]): Stage[] =>
  labels.map(([label, detail], i) => ({ label, detail, state: i === 0 ? 'active' : 'todo' }));

const newTask = (d: D, t: Partial<Task> & Pick<Task, 'title' | 'project' | 'goal' | 'kind'>): Task => {
  const task: Task = {
    id: uid(d, 't'),
    status: 'running',
    criteria: [],
    stages: stagesOf([['理解目标', ''], ['查找依据', ''], ['执行', ''], ['自检', '']]),
    agents: ['文档写作'],
    env: 'cloud',
    contexts: [],
    requirements: [],
    createdAt: nowLabel(d),
    updatedAt: nowLabel(d),
    notes: [],
    reviews: [],
    ...t,
  };
  d.tasks.unshift(task);
  return task;
};

/* ---------- scenario steps ---------- */

function planWeek(d: D, userMsgId: string) {
  const user = d.msgs.find((m) => m.id === userMsgId) as Extract<Msg, { role: 'user' }>;
  const dec: Decision = {
    id: 'd1', project: 'cimi-one', topic: '产品命名', content: '产品名定为 Cimi One', quote: '产品名就定为 Cimi One',
    msgId: userMsgId, time: nowLabel(d), status: 'confirmed', usedBy: [],
  };
  d.decisions.push(dec);
  user.chips = [{ icon: 'decision', label: '已记为项目决定', value: 'Cimi One', sheet: { kind: 'decision', id: 'd1' } } as Chip];
  d.focus.push(
    { id: 'f1', kind: 'focus', title: '周五产品评审', project: 'cimi-one', due: '周五 15:00', progress: [], status: 'active', taskIds: [] },
    { id: 'f2', kind: 'self', title: '准备评审讲稿', project: 'cimi-one', due: '周五前', next: '先列出讲稿提纲', progress: [], status: 'active', taskIds: [] },
  );
  d.watches.push({
    id: 'w1', title: '关联方案的接口变化', project: 'cimi-one', target: '《Agent 协作方案》中的接口定义',
    sources: ['飞书 · 产品方案空间'], condition: '接口新增、删除，或字段类型、必填项变化', until: '周五评审结束',
    status: 'active', lastOk: nowLabel(d), history: [{ time: nowLabel(d), result: 'ok', note: '已记录当前接口作为对比基线' }],
  });
  d.memories.unshift({
    id: 'm6', group: '项目知识', text: '产品名为 Cimi One', source: '项目决定 · 周一 09:40 你的原话', basis: 'verified', enabled: true, scope: 'Cimi One',
  });
  tick(d);
  pushCimi(d, {
    text: '好的，这周围绕周五评审来安排。已经记好以下几项，随时可以在右侧工作面板的「概况」里调整。',
    records: [
      { kind: 'focus', label: '周五产品评审', meta: '本周重点 · 周五 15:00' },
      { kind: 'self', label: '准备评审讲稿', meta: '由你推进 · 进展你来更新' },
      { kind: 'watch', label: '关联方案的接口变化', meta: '持续关注 · 已建立对比基线' },
      { kind: 'decision', label: '产品名定为 Cimi One', meta: '项目决定 · 可回看原话' },
    ],
  });
}

function startUnify(d: D) {
  const t = newTask(d, {
    kind: 'unify',
    title: '统一蓝图中的产品名',
    project: 'cimi-one',
    goal: '把《Cimi One 产品蓝图》中的产品名统一为「Cimi One」',
    criteria: ['全文产品名统一为 Cimi One', '除产品名外不改动其他内容', '列出每一处改动位置'],
    stages: stagesOf([
      ['理解目标', '目标唯一：蓝图草稿'],
      ['查找依据', '引用 1 条项目决定'],
      ['修改蓝图', '改动 3 处'],
      ['自检', '剩余不一致 0 处'],
    ]),
    contexts: [
      { kind: 'decision', title: '产品名定为 Cimi One', note: `项目决定 · ${d.decisions[0]?.time ?? '周一 09:40'}` },
      { kind: 'artifact', title: 'Cimi One 产品蓝图 · 草稿', note: '待修改的原稿' },
    ],
    artifactId: 'blueprint',
    baseVersionId: 'v0',
  });
  d.decisions.find((x) => x.id === 'd1')?.usedBy.push(t.id);
  tick(d);
  pushCimi(d, {
    text: '已开始，按上午定下的产品名修改蓝图，完成后交给你验收。',
    chips: [
      { icon: 'target', label: '修改', value: '《Cimi One 产品蓝图》草稿', to: { view: 'artifact', id: 'blueprint', version: 'v0' } },
      { icon: 'decision', label: '依据', value: '产品名定为 Cimi One', sheet: { kind: 'decision', id: 'd1' } },
    ],
    taskId: t.id,
  });
  return t;
}

function startRevise(d: D, blockId: string, text: string, scope: Requirement['scope']) {
  const art = getArtifact(d, 'blueprint')!;
  const base = [...art.versions].reverse().find((v) => v.status === 'accepted') ?? art.versions.at(-1)!;
  const idx = base.blocks.findIndex((b) => b.id === blockId);
  const heading = base.blocks.slice(0, idx + 1).reverse().find((b) => b.kind === 'h')?.text ?? '';
  const [num, ...rest] = heading.split(' ');
  const sec = `第 ${Number(num) || num} 节「${rest.join(' ')}」`;
  const req: Requirement = { text, scope, source: `${dayOf(d)} · 蓝图 ${base.label} 选区意见` };
  const t = newTask(d, {
    kind: 'revise',
    title: `修订蓝图「${rest.join(' ')}」一节`,
    project: 'cimi-one',
    goal: `按你的意见修订蓝图 ${base.label} ${sec}`,
    criteria: [blockId === 'b8' ? '用表格说明提醒怎么转成任务' : '落实你的修改意见', `只改动${sec.split('「')[0]}`, `基于已验收的 ${base.label}`],
    stages: stagesOf([['理解意见', `选区 · ${sec.split('「')[0]}`], ['查找依据', `引用 ${base.label} 与相关规则`], ['修订段落', blockId === 'b8' ? '新增 1 张表格' : '改动 1 段'], ['自检', '与前后章节表述一致']]),
    contexts: [
      { kind: 'artifact', title: `Cimi One 产品蓝图 · ${base.label}`, note: '已验收版本 · 修订基准' },
      { kind: 'feedback', title: `「${text}」`, note: `你在${sec}的选区意见` },
    ],
    requirements: [req],
    artifactId: 'blueprint',
    baseVersionId: base.id,
    blockId,
  });
  if (scope === 'project') {
    d.memories.unshift({ id: uid(d, 'm'), group: '个人偏好', text: 'Cimi One 项目中的流程说明默认用表格', source: `${dayOf(d)} · 蓝图选区意见`, basis: 'stated', enabled: true, scope: 'Cimi One' });
  }
  tick(d);
  pushCimi(d, {
    text: '收到你在蓝图里的修改意见，已创建修订任务。',
    chips: [
      { icon: 'version', label: '基于', value: `${base.label} · ${sec.split('「')[0]}`, to: { view: 'artifact', id: 'blueprint', version: base.id } },
      { icon: 'scope', label: '格式要求', value: scope === 'once' ? '仅本次' : '本项目以后都这样' },
    ],
    taskId: t.id,
  });
  return t;
}

function startImpact(d: D, alertId: string) {
  const a = d.alerts.find((x) => x.id === alertId)!;
  const t = newTask(d, {
    kind: 'impact',
    title: '分析接口变化对蓝图的影响',
    project: 'cimi-one',
    goal: '判断《Agent 协作方案》回调接口新增 attempt_id 后，蓝图哪些章节需要调整',
    criteria: ['列出受影响章节', '说明影响原因与建议改法', '标明不确定之处'],
    stages: stagesOf([['理解变化', '1 个字段变化'], ['查找依据', '引用变化来源与蓝图 V2'], ['分析影响', '2 个章节受影响'], ['自检', '已核对原文']]),
    agents: ['技术调研', '文档写作'],
    contexts: [
      { kind: 'change', title: '《Agent 协作方案》接口变化', note: `${a.time} · 新增必填字段 attempt_id` },
      { kind: 'artifact', title: 'Cimi One 产品蓝图 · V2', note: '当前有效版本' },
      { kind: 'repo', title: 'cimi-harness · callback.ts', note: 'VDI-01 · 本地只读分析' },
    ],
    env: 'hybrid',
    alertId,
  });
  a.state = 'analyzing';
  a.taskId = t.id;
  tick(d);
  pushCimi(d, {
    text: '已开始分析这次接口变化的影响，关注会继续进行。',
    chips: [{ icon: 'watch', label: '来源', value: '接口变化提醒', sheet: { kind: 'alert', id: alertId } }],
    taskId: t.id,
  });
  return t;
}

function finishTask(d: D, t: Task) {
  t.stages.forEach((s) => (s.state = 'done'));
  t.status = 'review';
  t.updatedAt = nowLabel(d);
  const art = getArtifact(d, t.artifactId);
  const previous = art?.versions.find((v) => v.id === t.versionId);
  const lastReview = t.reviews.at(-1);
  const round = 1 + t.reviews.filter((r) => r.result === 'changes').length;
  const addVersion = (label: string, blocks: typeof blueprintV1Blocks, summary: string, changed: string[], extra: Partial<Artifact['versions'][number]> = {}) => {
    if (!art) return;
    if (previous?.status === 'review') previous.status = 'superseded';
    const v = { id: uid(d, 'v'), label, status: 'review' as const, taskId: t.id, time: nowLabel(d), summary, basedOn: t.baseVersionId, blocks, changed, ...extra };
    art.versions.push(v);
    t.versionId = v.id;
  };
  if (previous && lastReview?.result === 'changes' &&
    (lastReview.worker || t.kind === 'impact' || t.kind === 'unify' || t.kind === 'rework-generic')) {
    const label = previous.label.replace(/(?: 候选| 第 \d+ 稿)$/, '');
    const revisionBlock = {
      id: uid(d, 'b'), kind: 'p' as const,
      text: `本轮修订意见${lastReview.worker ? `（${lastReview.worker}）` : ''}：${lastReview.text ?? ''}`,
    };
    t.baseVersionId ??= previous.id;
    addVersion(`${label} 第 ${round} 稿`, [...previous.blocks, revisionBlock], '补入本轮修订意见', [revisionBlock.id], { requirement: previous.requirement, decisionIds: previous.decisionIds });
    t.summary = '已记录本轮修订意见，保留上一稿供对比。';
    t.checks = ['保留上一稿和修订来源'];
  } else if (t.kind === 'unify') {
    addVersion('V1 候选', blueprintV1Blocks, '统一 3 处产品名', ['b2', 'b4', 'b8'], { decisionIds: ['d1'] });
    t.summary = '共修改 3 处：第 1 节「CimiOne」、第 5 节「Cimi Personal」、第 15 节「Cimi」，均改为 Cimi One。';
    t.checks = ['全文检索产品名写法，剩余不一致 0 处', '除产品名外没有其他改动'];
    t.risks = ['文中的 2 张截图里仍是旧名，需要你替换'];
  } else if (t.kind === 'revise' && t.blockId !== 'b8') {
    const base = art?.versions.find((v) => v.id === (t.reviews.length ? t.versionId : t.baseVersionId));
    if (art && base) {
      const fb = t.reviews.at(-1)?.text ?? t.requirements[0]?.text ?? '';
      const blocks = base.blocks.map((b) => (b.id === t.blockId && b.text ? { ...b, text: `${b.text}（已按意见修改：${fb}）` } : b));
      const n = art.versions.filter((v) => v.taskId === t.id).length + 1;
      const major = Math.max(0, ...art.versions.filter((v) => v.status === 'accepted').map((v) => parseInt(v.label.slice(1)) || 0)) + 1;
      addVersion(`V${major} 第 ${n} 稿`, blocks, '按选区意见修改 1 段', [t.blockId!], { requirement: t.requirements[0] });
    }
    t.summary = '已按你的选区意见修改这一段，其他章节未改动。';
    t.checks = ['只改动了你选中的段落'];
    t.risks = [];
  } else if (t.kind === 'revise') {
    if (round === 1) {
      addVersion('V2 第 1 稿', blueprintV2aBlocks, '第 15 节改为表格说明', ['b8', 'b8t'], { requirement: t.requirements[0] });
      t.summary = '第 15 节改为「检查结果 → 工作台表现 → 你可以做」三列表格，共 3 行。';
      t.checks = ['只改动第 15 节', '表格措辞与第 16 节「统一待办」一致'];
      t.risks = [];
    } else {
      addVersion(`V2 第 ${round} 稿`, blueprintV2bBlocks, '表格补充「授权到期」一行', ['b8t'], { requirement: t.requirements[0] });
      t.summary = '在表格中新增「来源授权到期」一行：显示检查受阻和最后成功时间，重新授权后恢复。';
      t.checks = ['保留第 1 稿的 3 行内容', '只改动第 15 节表格'];
      t.risks = [];
    }
  } else if (t.kind === 'impact') {
    const impact: Artifact = {
      id: 'impact', title: '接口变化影响分析', project: 'cimi-one', kind: 'Markdown',
      versions: [{
        id: 'iv1', label: 'V1 候选', status: 'review', taskId: t.id, time: nowLabel(d), summary: '2 个章节受影响', blocks: [
          { id: 'i1', kind: 'h', text: '结论' },
          { id: 'i2', kind: 'p', text: '回调接口新增必填字段 attempt_id，蓝图有 2 个章节需要同步调整，评审时建议说明。' },
          { id: 'i3', kind: 'table', rows: [['蓝图章节', '影响', '建议'], ['06 人工验收', '驳回重做会产生新的执行尝试，需要按 attempt_id 区分', '补一句「每次重做保留独立记录」'], ['15 主动工作', '「分析影响」创建的任务需带上变化来源的尝试编号', '无需改动表格，补充说明即可']] },
          { id: 'i4', kind: 'h', text: '不确定之处' },
          { id: 'i5', kind: 'p', text: '本地 Worker 是否已经支持该字段尚未确认，代码中只找到云端调用处。' },
        ],
      }],
    };
    d.artifacts.push(impact);
    t.artifactId = 'impact';
    t.versionId = 'iv1';
    t.summary = '蓝图第 6 节、第 15 节受影响，已给出建议改法；本地 Worker 是否支持新字段尚未确认。';
    t.checks = ['已比对变化前后接口定义', '已检索 cimi-harness 中的调用处 2 处'];
    t.risks = ['本地 Worker 的支持情况未确认'];
  } else {
    const gen: Artifact = {
      id: uid(d, 'a'), title: t.title, project: t.project, kind: 'Markdown',
      versions: [{ id: uid(d, 'v'), label: 'V1 候选', status: 'review', taskId: t.id, time: nowLabel(d), summary: '初稿', blocks: [
        { id: 'g1', kind: 'h', text: t.title },
        { id: 'g2', kind: 'p', text: '这是原型中的示意产物。实际产品中，这里是 Agent 根据已授权资料生成的交付内容，并附带引用来源。' },
      ] }],
    };
    d.artifacts.push(gen);
    t.artifactId = gen.id;
    t.versionId = gen.versions[0].id;
    t.summary = '已完成初稿，等你验收。';
    t.checks = ['引用来源均为已授权资料'];
  }
  tick(d);
  pushCimi(d, { text: `「${t.title}」已完成，等你验收。`, cta: { label: '查看并验收', to: { view: 'task', id: t.id } } });
}

export function approve(d: D, taskId: string, text?: string) {
  const t = getTask(d, taskId)!;
  t.status = 'done';
  t.updatedAt = nowLabel(d);
  t.reviews.push({ result: 'approved', text, time: nowLabel(d), versionId: t.versionId });
  const art = getArtifact(d, t.artifactId);
  let label = '';
  if (art) {
    art.versions.forEach((v) => {
      if (v.id === t.versionId) {
        v.status = 'accepted';
        v.label = v.label.replace(/ ?候选| 第 \d+ 稿/g, '');
        label = v.label;
      } else if (v.status === 'accepted') v.status = 'superseded';
    });
  }
  const f = d.focus.find((x) => x.taskIds.includes(taskId));
  tick(d);
  const tail = t.kind === 'unify' && d.focus.find((x) => x.id === 'f2' && x.status === 'active') ? '讲稿仍由你完成。' : '';
  pushCimi(d, {
    text: `已验收。${art ? `《${art.title}》${label} 已归入 ${projectName(art.project)} 项目。` : ''}${tail}${f ? `「${f.title}」仍由你判断是否完成。` : ''}`,
    chips: art ? [{ icon: 'version', label: '当前版本', value: `${art.title} ${label}`, to: { view: 'artifact', id: art.id } }] : undefined,
  });
  if (t.alertId) { const a = d.alerts.find((x) => x.id === t.alertId); if (a) a.state = 'seen'; }
  toast(d, '已验收，任务完成');
}

export function requestChanges(d: D, taskId: string, text: string, fromChat = false, worker?: string, references?: ConversationReference[]) {
  const t = getTask(d, taskId)!;
  t.status = 'running';
  t.reviews.push({ result: 'changes', text, time: nowLabel(d), versionId: t.versionId, worker });
  t.notes.push({ who: 'user', text, time: nowLabel(d), worker, references });
  t.contexts.push({ kind: 'feedback', title: `「${text}」`, note: `${nowLabel(d)} · ${worker ?? (fromChat ? '来自主对话' : '验收意见')}`, worker });
  if (t.kind !== 'revise' && t.kind !== 'unify' && t.kind !== 'impact') t.kind = 'rework-generic';
  t.stages = stagesOf([['理解意见', '意见 1 条'], ['按意见修改', '保留上一稿'], ['自检', '只改动意见涉及处']]);
  t.updatedAt = nowLabel(d);
  tick(d);
}

/* ---------- day transitions ---------- */

function enterDay(d: D, n: number) {
  const prev = d.stage;
  d.stage = n;
  d.clock = STAGES[n].clock;
  if (STAGES[n].day !== STAGES[prev].day) d.msgs.push({ id: uid(d, 'm'), role: 'day', text: STAGES[n].day, time: d.clock });
  const w = d.watches.find((x) => x.id === 'w1');
  const rows: AwayRow[] = [];
  if (n === 2) {
    w?.history.push({ time: '周一 18:00', result: 'ok', note: '接口无变化' }, { time: '周二 09:00', result: 'ok', note: '接口无变化' });
    if (w) w.lastOk = '周二 09:00';
    rows.push(
      { tone: 'done', title: '蓝图 V1', note: '昨天已验收 · 已归入 Cimi One', action: '打开', to: { view: 'artifact', id: 'blueprint' } },
      { tone: 'run', title: '接口关注', note: '检查 2 次，没有变化', action: '查看', to: { sheet: { kind: 'watch', id: 'w1' } } },
    );
    if (getTask(d, 'th')?.status === 'review') rows.unshift({ tone: 'wait', title: '补充协作方案的重试策略', note: '等你验收 · 已 4 天', action: '验收', to: { view: 'task', id: 'th' } });
  }
  if (n === 3 && w) {
    w.history.push({ time: '周二 18:00', result: 'ok', note: '接口无变化' }, { time: '周二 23:00', result: 'blocked', note: '飞书授权到期，未能读取方案空间' }, { time: '周三 09:00', result: 'blocked', note: '授权仍未恢复' });
    w.lastOk = '周二 18:00';
    w.status = 'blocked';
    w.blockedReason = '飞书 · 产品方案空间的授权已于周二 23:00 到期';
    const r = d.resources.find((x) => x.id === 'r2'); if (r) r.status = 'expired';
    rows.push({ tone: 'fail', title: '接口关注检查受阻', note: '飞书授权到期 · 最后成功检查 周二 18:00', action: '重新授权', to: { sheet: { kind: 'watch', id: 'w1' } } });
    rows.push({ tone: 'done', title: '蓝图 V2', note: '昨天已验收 · 项目引用已更新', action: '打开', to: { view: 'artifact', id: 'blueprint' } });
  }
  if (n === 4 && w) {
    w.history.push({ time: '周三 18:00', result: 'ok', note: '接口无变化' }, { time: '周四 10:00', result: 'change', note: '回调接口新增必填字段 attempt_id' });
    w.lastOk = '周四 10:00';
    w.lastChange = '周四 10:00';
    d.alerts.push({
      id: 'al1', watchId: 'w1', title: '回调接口新增必填字段', source: '《Agent 协作方案》· 飞书 · 产品方案空间', time: '周四 10:00',
      field: 'POST /v1/tasks/callback',
      before: ['task_id      string   必填', 'status       string   必填', 'artifacts    array    可选'],
      after: ['task_id      string   必填', 'attempt_id   string   必填', 'status       string   必填', 'artifacts    array    可选'],
      state: 'new',
    });
    rows.push({ tone: 'wait', title: '关联方案的接口有变化', note: '回调接口新增必填字段 attempt_id', action: '查看差异', to: { sheet: { kind: 'alert', id: 'al1' } } });
  }
  if (n === 5 && w) {
    w.history.push({ time: '周五 09:00', result: 'ok', note: '接口无新变化' });
    w.lastOk = '周五 09:00';
    rows.push({ tone: 'done', title: '接口变化影响分析', note: '已验收 · 评审时可引用', action: '打开', to: { view: 'artifact', id: 'impact' } });
    rows.push({ tone: 'run', title: '接口关注', note: `本周检查 ${w.history.length} 次 · 1 次变化 · 1 次受阻已恢复`, action: '查看', to: { sheet: { kind: 'watch', id: 'w1' } } });
  }
  if (rows.length) d.msgs.push({ id: uid(d, 'm'), role: 'away', text: n === 2 ? '昨天下班后' : '你离开期间', time: d.clock, rows });
}

const ensure = (d: D, upTo: number) => {
  if (upTo >= 1 && !d.decisions.length) {
    d.msgs.push({ id: 'mu1', role: 'user', text: '周五评审是本周重点，讲稿我自己写。产品名就定为 Cimi One，帮我留意关联方案的接口变化。', time: d.clock });
    planWeek(d, 'mu1');
  }
  if (upTo >= 2 && !d.tasks.some((t) => t.kind === 'unify')) {
    d.msgs.push({ id: uid(d, 'm'), role: 'user', text: '把蓝图里的产品名统一', time: d.clock });
    finishTask(d, startUnify(d));
  }
  const unify = d.tasks.find((t) => t.kind === 'unify');
  if (upTo >= 2 && unify && unify.status !== 'done') { if (unify.status === 'running') finishTask(d, unify); approve(d, unify.id); }
  if (upTo >= 3) {
    let rev = d.tasks.find((t) => t.kind === 'revise');
    if (!rev) { rev = startRevise(d, 'b8', '这次用表格说明提醒怎么转成任务', 'once'); finishTask(d, rev); }
    if (rev.status === 'running') finishTask(d, rev);
    if (rev.status === 'review' && !rev.reviews.some((r) => r.result === 'changes')) {
      d.msgs.push({ id: uid(d, 'm'), role: 'user', text: '补上授权到期的情况', time: d.clock });
      requestChanges(d, rev.id, '补上授权到期的情况', true);
      finishTask(d, rev);
    }
    if (rev.status === 'running') finishTask(d, rev);
    if (rev.status === 'review') approve(d, rev.id);
  }
  if (upTo >= 4) {
    const w = d.watches.find((x) => x.id === 'w1');
    if (w && w.status === 'blocked') reauthorize(d, 'w1');
  }
  if (upTo >= 5) {
    let imp = d.tasks.find((t) => t.kind === 'impact');
    if (!imp && d.alerts[0]) imp = startImpact(d, d.alerts[0].id);
    if (imp?.status === 'running') finishTask(d, imp);
    if (imp?.status === 'review') approve(d, imp.id);
  }
  d.toast = null;
};

export function reauthorize(d: D, watchId: string) {
  const w = d.watches.find((x) => x.id === watchId)!;
  const r = d.resources.find((x) => x.id === 'r2'); if (r) r.status = 'ok';
  w.status = 'active';
  w.blockedReason = undefined;
  tick(d, 2);
  w.history.push({ time: nowLabel(d), result: 'ok', note: '重新授权后补查一次，接口无变化' });
  w.lastOk = nowLabel(d);
  toast(d, '已重新授权，关注已恢复');
}

/* ---------- chat intents ---------- */

function handleSend(d: D, text: string, fromComposer = false) {
  const userMsg = { id: uid(d, 'm'), role: 'user' as const, text, time: d.clock, references: fromComposer ? d.draft?.references : undefined };
  d.msgs.push(userMsg);
  const focusLink = fromComposer ? d.draft?.focusId : undefined;
  if (fromComposer) d.draft = null;

  if (/评审/.test(text) && /(重点|讲稿)/.test(text) && !d.decisions.length) return planWeek(d, userMsg.id);
  if (/产品名/.test(text) && /统一/.test(text)) return void startUnify(d);
  if (/授权到期/.test(text)) {
    const rev = d.tasks.find((t) => t.kind === 'revise' && (t.status === 'review' || t.status === 'running'));
    const th = d.tasks.find((t) => t.id === 'th' && t.status === 'review');
    const options = [
      rev && { id: rev.id, title: 'Cimi One 产品蓝图 · V2 第 1 稿', meta: 'Cimi One · 修订「主动工作」一节' },
      th && { id: th.id, title: 'Agent 协作方案 · V3 候选', meta: 'Cimi Harness · 补充重试策略' },
    ].filter(Boolean) as { id: string; title: string; meta: string }[];
    tick(d);
    if (options.length > 1) {
      pushCimi(d, { text: '有两份方案都在等修改，你指的是哪一份？', choice: { prompt: '选择要补充的方案', options, payload: text } });
      return;
    }
    if (options.length === 1) return pickTarget(d, '', options[0].id, text);
  }
  if (/(每天|每周|工作日).*(日报|周报)/.test(text)) {
    const weekly = /周报/.test(text);
    d.schedules.push({ id: uid(d, 's'), title: weekly ? '生成周报' : '生成日报', cadence: weekly ? '每周五 17:00' : '工作日 18:00', next: weekly ? '周五 17:00' : '今天 18:00', status: 'active' });
    tick(d);
    pushCimi(d, {
      text: `已建立定时委托：${weekly ? '每周五 17:00 生成周报' : '工作日 18:00 生成日报'}。每份报告只依据已记录的任务、验收成果和决定，生成后单独交你验收。`,
      chips: [{ icon: 'scope', label: '范围', value: '我的全部项目', to: { view: 'proactive' } }],
    });
    return;
  }
  if (/(还要做什么|要做什么|待验收|今天.*做)/.test(text)) {
    const bullets = [
      ...d.focus.filter((f) => f.status === 'active').map((f) => (f.kind === 'focus' ? `本周重点：${f.title}（${f.due}）` : `你来做：${f.title}${f.next ? ` · 下一步 ${f.next}` : ''}`)),
      ...d.tasks.filter((t) => t.status === 'review').map((t) => `等你验收：${t.title}`),
      ...d.watches.filter((w) => w.status === 'blocked').map((w) => `需要处理：「${w.title}」检查受阻`),
    ];
    tick(d);
    pushCimi(d, { text: bullets.length ? `今天还有 ${bullets.length} 件事和你有关：` : '今天没有需要你处理的事。', bullets });
    return;
  }
  if (/(盯着|留意|关注).*(变化|更新)/.test(text)) {
    const id = uid(d, 'w');
    d.watches.push({ id, title: text.replace(/^(帮我|请)/, '').slice(0, 16), project: 'cimi-one', target: '对话中提到的对象', sources: ['飞书 · 产品方案空间'], condition: '内容出现实质变化', until: '你结束为止', status: 'active', lastOk: nowLabel(d), history: [{ time: nowLabel(d), result: 'ok', note: '已建立对比基线' }] });
    tick(d);
    pushCimi(d, { text: '已建立持续关注。没有变化时不会打扰你。', records: [{ kind: 'watch', label: text.slice(0, 18), meta: '持续关注 · 已建立对比基线' }] });
    return;
  }
  if (/^(帮我|请|把|给我|生成|写|整理|调研|分析|输出)/.test(text) && text.length > 5) {
    const project = /harness/i.test(text) ? 'cimi-harness' : /(蓝图|评审|讲稿|Cimi One)/.test(text) ? 'cimi-one' : '';
    const t = newTask(d, {
      kind: 'generic',
      title: text.replace(/^(帮我|请|给我)/, '').split(/[：:，,。；;!！]/)[0].slice(0, 20),
      project,
      goal: text,
      criteria: ['交付内容覆盖你提到的要点', '注明引用来源'],
      stages: stagesOf([['理解目标', '目标明确'], ['查找依据', '引用 3 份已授权资料'], ['执行', '生成初稿'], ['自检', '来源可追溯']]),
      contexts: [{ kind: 'chat', title: `「${text}」`, note: `${nowLabel(d)} · 主对话` }],
      focusId: focusLink,
    });
    if (focusLink) d.focus.find((f) => f.id === focusLink)?.taskIds.push(t.id);
    tick(d);
    pushCimi(d, {
      text: focusLink ? '已开始。这是「准备评审讲稿」中的一步，讲稿本身仍由你完成。' : '已开始，完成后交给你验收。你可以继续聊别的。',
      chips: [{ icon: 'project', label: '项目', value: project ? projectName(project) : '通用空间（未归入项目）' }],
      taskId: t.id,
    });
    return;
  }
  tick(d);
  pushCimi(d, { text: '这是一个可以直接回答的问题，不需要创建任务。（原型未接入模型，这里只演示判断：讨论和问答留在对话里，明确的交付才会变成任务。）' });
}

function pickTarget(d: D, msgId: string, optionId: string, text: string) {
  const m = d.msgs.find((x) => x.id === msgId);
  if (m && m.role === 'cimi' && m.choice) m.choice.picked = optionId;
  const t = getTask(d, optionId)!;
  requestChanges(d, t.id, text, true);
  if (t.id === 'th') t.kind = 'rework-generic';
  const art = getArtifact(d, t.artifactId);
  pushCimi(d, {
    text: `好的，意见已回到「${t.title}」，新一稿完成后可以在产物页对比两稿再验收。`,
    chips: [
      { icon: 'target', label: '修改', value: `${art?.title ?? ''} · ${art?.versions.find((v) => v.id === t.versionId)?.label ?? ''}`, to: art ? { view: 'artifact', id: art.id } : undefined },
      { icon: 'scope', label: '范围', value: '仅这份方案' },
    ],
    taskId: t.id,
  });
}

/* ---------- context ---------- */

const produce = (s: State, fn: (d: State) => void): State => {
  const d = structuredClone(s);
  fn(d);
  return d;
};

function useStoreValue() {
  const [state, setState] = useState<State>(initialState);
  const act = useCallback((fn: (d: State) => void) => setState((s) => produce(s, fn)), []);

  const runningKey = state.tasks.filter((t) => t.status === 'running').map((t) => t.id).join(',');
  const stateRef = useRef(state);
  stateRef.current = state;
  useEffect(() => {
    if (!runningKey) return;
    const iv = setInterval(() => {
      act((d) => {
        d.tasks.filter((t) => t.status === 'running').forEach((t) => {
          const i = t.stages.findIndex((s) => s.state === 'active');
          if (i < 0) return;
          t.stages[i].state = 'done';
          if (i + 1 < t.stages.length) t.stages[i + 1].state = 'active';
          else finishTask(d, t);
        });
      });
    }, 1500);
    return () => clearInterval(iv);
  }, [runningKey, act]);

  useEffect(() => {
    if (!state.toast) return;
    const id = state.toast.id;
    const to = setTimeout(() => act((d) => { if (d.toast?.id === id) d.toast = null; }), 2600);
    return () => clearTimeout(to);
  }, [state.toast, act]);

  const api = useMemo(
    () => ({
      act,
      go: (route: Route) => act((d) => {
        d.back.push(d.route);
        d.route = route;
        d.sheet = null;
      }),
      goBack: () => act((d) => { d.route = d.back.pop() ?? { view: 'home' }; }),
      openSheet: (sheet: Sheet | null) => act((d) => { d.sheet = sheet; }),
      send: (text: string, fromComposer = false) => act((d) => {
        const references = fromComposer ? d.draft?.references : undefined;
        const lastTask = d.tasks[0]?.id;
        d.route = { view: 'home' };
        handleSend(d, text, fromComposer);
        const task = d.tasks[0];
        if (references && task && task.id !== lastTask) {
          task.contexts.push(...references.map((reference): Task['contexts'][number] => ({
            kind: 'chat', title: reference.title, note: '主对话随附资料', href: reference.href,
          })));
        }
      }),
      createTask: ({ goal, project, priority, worker }: { goal: string; project: string; priority: Priority; worker?: string }) => act((d) => {
        const agent = worker ? d.agents.find((a) => a.name === worker && a.enabled) : undefined;
        if (worker && !agent) { toast(d, '该 Worker 已停用，请重新选择'); return; }
        const task = newTask(d, {
          goal, project, priority, status: 'pending', kind: 'generic', title: goal.split('\n')[0].slice(0, 36),
          criteria: ['交付内容覆盖任务目标', '注明引用来源'],
          ...(agent && { agents: [agent.name], env: agent.env }),
        });
        task.stages.forEach((stage) => { stage.state = 'todo'; });
        d.workTab = 'tasks';
        toast(d, '已创建任务，可以在「未开始」中启动');
      }),
      startTask: (id: string) => act((d) => {
        const t = getTask(d, id);
        if (!t || t.status !== 'pending') return;
        t.status = 'running';
        t.stages[0].state = 'active';
        t.updatedAt = nowLabel(d);
      }),
      messageWorker: (id: string, worker: string, text: string, references: ConversationReference[], revise = false) => act((d) => {
        const task = getTask(d, id);
        if (!task?.agents.includes(worker) || task.status === 'done' || task.status === 'cancelled') return;
        if (revise && task.status === 'review') {
          requestChanges(d, id, text, false, worker, references);
          return;
        }
        task.notes.push({ who: 'user', text, time: nowLabel(d), worker, references });
        task.contexts.push({ kind: 'feedback', title: `「${text}」`, note: `补充给 ${worker}`, worker });
        task.updatedAt = nowLabel(d);
      }),
      pick: (msgId: string, optionId: string, text: string) => act((d) => pickTarget(d, msgId, optionId, text)),
      approve: (id: string) => act((d) => approve(d, id)),
      requestChanges: (id: string, text: string) => act((d) => { requestChanges(d, id, text); toast(d, '意见已提交，任务继续执行'); }),
      revise: (blockId: string, text: string, scope: Requirement['scope']) => act((d) => { const t = startRevise(d, blockId, text, scope); toast(d, '已创建修订任务'); d.back.push(d.route); d.route = { view: 'task', id: t.id }; }),
      analyze: (alertId: string) => act((d) => { const t = startImpact(d, alertId); d.sheet = null; d.back.push(d.route); d.route = { view: 'task', id: t.id }; }),
      snooze: (alertId: string) => act((d) => { const a = d.alerts.find((x) => x.id === alertId); if (a) a.state = 'snoozed'; d.sheet = null; toast(d, '已延后到明天 09:00，关注继续'); }),
      reauthorize: (id: string) => act((d) => reauthorize(d, id)),
      setStage: (n: number) => setState((s) => {
        const base = n < s.stage ? initialState() : s;
        return produce(base, (d) => {
          for (let i = d.stage + 1; i <= n; i++) {
            ensure(d, i);
            enterDay(d, i);
          }
          d.route = { view: 'home' };
          d.sheet = null;
        });
      }),
      reset: () => setState(initialState()),
    }),
    [act],
  );
  return { state, ...api };
}

type Store = ReturnType<typeof useStoreValue>;
const Ctx = createContext<Store | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const v = useStoreValue();
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
export const useStore = () => useContext(Ctx)!;

export const inboxItems = (s: State) => [
  ...s.watches.filter((w) => w.status === 'blocked').map((w) => ({ key: w.id, tone: 'fail' as const, kind: '检查受阻', title: w.title, note: w.blockedReason ?? '', action: '重新授权', sheet: { kind: 'watch', id: w.id } as Sheet })),
  ...s.alerts.filter((a) => a.state === 'new').map((a) => ({ key: a.id, tone: 'wait' as const, kind: '变化提醒', title: a.title, note: a.source, action: '查看差异', sheet: { kind: 'alert', id: a.id } as Sheet })),
  ...s.tasks.filter((t) => t.status === 'review' || t.status === 'waiting').map((t) => ({ key: t.id, tone: 'wait' as const, kind: t.status === 'review' ? '待验收' : '待处理', title: t.title, note: projectName(t.project), action: t.status === 'review' ? '验收' : '处理', route: { view: 'task', id: t.id } as Route })),
];
