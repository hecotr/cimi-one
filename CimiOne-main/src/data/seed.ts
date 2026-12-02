import type { AgentInfo, Artifact, Block, Memory, Resource } from './types';

export const PROJECTS = [
  { id: 'cimi-one', name: 'Cimi One', note: '产品蓝图与周五评审' },
  { id: 'cimi-harness', name: 'Cimi Harness', note: 'Agent 协作与执行运行时' },
];

export const projectName = (id: string) => PROJECTS.find((p) => p.id === id)?.name ?? '通用空间';

const draftBlocks: Block[] = [
  { id: 'b1', kind: 'h', text: '01 产品定位' },
  {
    id: 'b2',
    kind: 'p',
    text: 'CimiOne 是融合 Personal Agent 与 Super Agent 能力的 AI Native 个人工作空间。用户通过一个入口发起、跟进并沉淀个人工作，不需要了解背后使用的是哪个 Agent。',
  },
  { id: 'b3', kind: 'h', text: '05 主工作台' },
  {
    id: 'b4',
    kind: 'p',
    text: 'Cimi Personal 采用对话居中、任务看板在右的布局。主对话上方展示可收起的工作概况：本周重点、本人事项、交给 Agent 的工作和持续关注。',
  },
  { id: 'b5', kind: 'h', text: '06 人工验收' },
  {
    id: 'b6',
    kind: 'p',
    text: 'Agent 执行结束不等于任务完成。人工验收通过，才代表任务真正完成；驳回后回到原任务继续，并保留上一版候选成果。',
  },
  { id: 'b7', kind: 'h', text: '15 主动工作' },
  {
    id: 'b8',
    kind: 'p',
    text: '用户可以建立持续关注，例如「帮我盯着接口变化」。Cimi 定期检查已授权来源，发现符合条件的变化时提醒，并给出前后差异和来源。用户在提醒上选择「分析影响」后，会创建关联任务，按正常流程验收。',
  },
  { id: 'b9', kind: 'h', text: '16 统一待办' },
  {
    id: 'b10',
    kind: 'p',
    text: '所有需要用户处理的事项集中在待办里：澄清、授权、决策、验收与异常。高影响审批不会因为关闭通知而视为批准。',
  },
];

const rename = (b: Block): Block =>
  b.text ? { ...b, text: b.text.replace('CimiOne', 'Cimi One').replace('Cimi Personal', 'Cimi One').replace('Cimi 定期', 'Cimi One 定期') } : b;

export const blueprintV1Blocks = draftBlocks.map(rename);

const tableHead = ['检查结果', '工作台表现', '你可以做'];
const tableRows = [
  ['没有符合条件的变化', '保持安静，只更新检查时间', '无需处理'],
  ['发现符合条件的变化', '提醒，并展示前后差异和来源', '分析影响 / 延后 / 忽略'],
  ['选择「分析影响」', '创建关联任务，引用变化来源', '按正常流程验收'],
];
const expiryRow = ['来源授权到期', '显示「检查受阻」和最后成功时间', '重新授权后恢复检查'];

const withTable = (rows: string[][]): Block[] =>
  blueprintV1Blocks.flatMap((b) =>
    b.id === 'b8'
      ? [
          { ...b, text: '用户可以建立持续关注，例如「帮我盯着接口变化」。Cimi One 定期检查已授权来源，每次检查后按下表决定是否提醒、如何转成任务：' },
          { id: 'b8t', kind: 'table', rows: [tableHead, ...rows] },
        ]
      : [b],
  );

export const blueprintV2aBlocks = withTable(tableRows);
export const blueprintV2bBlocks = withTable([...tableRows, expiryRow]);

export const seedArtifacts = (): Artifact[] => [
  {
    id: 'blueprint',
    title: 'Cimi One 产品蓝图',
    project: 'cimi-one',
    kind: 'Markdown',
    versions: [
      {
        id: 'v0',
        label: '草稿',
        status: 'draft',
        time: '上周五 18:20',
        summary: '你上传的初稿，尚未验收',
        blocks: draftBlocks,
      },
    ],
  },
  {
    id: 'collab',
    title: 'Agent 协作方案',
    project: 'cimi-harness',
    kind: '飞书文档',
    versions: [
      {
        id: 'v2',
        label: 'V2',
        status: 'accepted',
        time: '上周四 16:02',
        summary: '新增本地协同章节',
        blocks: [
          { id: 'c1', kind: 'h', text: '3 任务回调接口' },
          { id: 'c2', kind: 'p', text: 'Worker 完成子任务后调用 POST /v1/tasks/callback，携带 task_id、status 与产物引用。云端与本地 Worker 使用同一接口。' },
          { id: 'c3', kind: 'h', text: '4 失败与重试' },
          { id: 'c4', kind: 'p', text: '单个子任务失败时先局部重试，不影响其他可独立执行的子任务。' },
        ],
      },
      {
        id: 'v3',
        label: 'V3 候选',
        status: 'review',
        taskId: 'th',
        basedOn: 'v2',
        time: '上周五 11:40',
        summary: '补充重试上限与回退策略',
        changed: ['c4'],
        blocks: [
          { id: 'c1', kind: 'h', text: '3 任务回调接口' },
          { id: 'c2', kind: 'p', text: 'Worker 完成子任务后调用 POST /v1/tasks/callback，携带 task_id、status 与产物引用。云端与本地 Worker 使用同一接口。' },
          { id: 'c3', kind: 'h', text: '4 失败与重试' },
          { id: 'c4', kind: 'p', text: '单个子任务失败时先局部重试，最多 3 次；仍失败则回退到上一个检查点，并上报父任务，不影响其他可独立执行的子任务。' },
        ],
      },
    ],
  },
];

export const seedAgents = (): AgentInfo[] => [
  { id: 'a1', name: '文档写作', desc: '起草、改写与统一文档，按项目约定输出', source: 'auto', env: 'cloud', enabled: true, uses: 42, version: 'v6' },
  { id: 'a2', name: '技术调研', desc: '多来源检索与交叉核对，输出可引用的对比', source: 'auto', env: 'cloud', enabled: true, uses: 17, version: 'v3' },
  { id: 'a3', name: 'Data Agent', desc: '查询经营数据，沿用企业数据权限', source: 'hub', env: 'cloud', enabled: true, uses: 9, version: '企业 2.4' },
  { id: 'a4', name: 'CimiCode', desc: '在 VDI 上分析代码、处理本地文件', source: 'hub', env: 'local', enabled: true, uses: 23, version: '1.8' },
  { id: 'a5', name: '架构评审', desc: '按团队评审清单检查方案风险', source: 'custom', env: 'cloud', enabled: false, uses: 4, version: 'v2' },
];

export const seedResources = (): Resource[] => [
  { id: 'r1', name: 'Cimi 产品知识库', type: '企业知识库', scope: '产品线 / Cimi', mode: '只读', status: 'ok', projects: ['cimi-one', 'cimi-harness'], lastUsed: '刚刚' },
  { id: 'r2', name: '飞书 · 产品方案空间', type: '在线 Workspace', scope: '方案 / 评审 2 个文件夹', mode: '读写', status: 'ok', projects: ['cimi-one', 'cimi-harness'], lastUsed: '今天' },
  { id: 'r3', name: 'cimi-harness', type: '代码仓库', scope: 'main 分支', mode: '只读', status: 'ok', projects: ['cimi-harness'], lastUsed: '昨天' },
  { id: 'r4', name: 'VDI-01 · ~/work/cimi', type: '本地目录', scope: '仅此目录', mode: '读写', status: 'ok', projects: ['cimi-harness'], lastUsed: '3 天前' },
];

export const seedMemories = (): Memory[] => [
  { id: 'm1', group: '个人偏好', text: '先讨论产品，再讨论技术架构', source: '你在对话中说过 · 11 月 12 日', basis: 'stated', enabled: true, scope: '所有项目' },
  { id: 'm2', group: '个人偏好', text: '回复先给结论，细节按需展开', source: '根据近 30 次对话推断', basis: 'inferred', enabled: true, scope: '所有项目' },
  { id: 'm3', group: '工作方式', text: '周五下午通常用于评审和复盘', source: '根据日程与任务记录推断', basis: 'inferred', enabled: true, scope: '所有项目' },
  { id: 'm4', group: '项目知识', text: 'Cimi One 与 Cimi Work 暂时解耦，不做任务同步', source: '蓝图草稿 · 第 2 节', basis: 'verified', enabled: true, scope: 'Cimi One' },
  { id: 'm5', group: '执行经验', text: '调研类任务先对齐范围再收集资料，返工更少', source: '3 次已验收调研任务', basis: 'verified', enabled: true, scope: '所有项目' },
];
