export type TaskStatus = 'pending' | 'running' | 'waiting' | 'paused' | 'review' | 'done' | 'failed' | 'cancelled';
export type Env = 'cloud' | 'local' | 'hybrid';
export type Priority = 'high' | 'normal' | 'low';
export type WorkTab = 'tasks' | 'memory' | 'projects' | 'workers' | 'assets' | 'inbox' | 'overview' | 'watch' | 'schedule' | 'insights' | 'capabilities' | 'resources' | 'more';

export interface ConversationReference {
  title: string;
  to?: Route;
  href?: string;
}

export interface Stage {
  label: string;
  state: 'done' | 'active' | 'todo';
  meta?: string;
  detail?: string;
}

export interface ContextRef {
  kind: 'decision' | 'artifact' | 'kb' | 'chat' | 'feedback' | 'change' | 'repo';
  title: string;
  note: string;
  worker?: string;
  href?: string;
}

export interface TaskNote {
  who: 'user' | 'cimi';
  text: string;
  time: string;
  worker?: string;
  references?: ConversationReference[];
}

export interface Requirement {
  text: string;
  scope: 'once' | 'project' | 'task';
  source: string;
}

export interface Task {
  id: string;
  kind: string;
  title: string;
  project: string;
  status: TaskStatus;
  priority?: Priority;
  goal: string;
  criteria: string[];
  stages: Stage[];
  agents: string[];
  env: Env;
  contexts: ContextRef[];
  requirements: Requirement[];
  artifactId?: string;
  versionId?: string;
  baseVersionId?: string;
  blockId?: string;
  focusId?: string;
  alertId?: string;
  createdAt: string;
  updatedAt: string;
  summary?: string;
  checks?: string[];
  risks?: string[];
  needs?: string;
  notes: TaskNote[];
  reviews: { result: 'approved' | 'changes'; text?: string; time: string; versionId?: string; worker?: string }[];
}

export type BlockKind = 'h' | 'p' | 'table';
export interface Block {
  id: string;
  kind: BlockKind;
  text?: string;
  rows?: string[][];
}

export interface Version {
  id: string;
  label: string;
  status: 'draft' | 'review' | 'accepted' | 'superseded';
  taskId?: string;
  time: string;
  summary: string;
  basedOn?: string;
  requirement?: Requirement;
  decisionIds?: string[];
  blocks: Block[];
  changed?: string[];
}

export interface Artifact {
  id: string;
  title: string;
  project: string;
  kind: string;
  versions: Version[];
}

export interface FocusItem {
  id: string;
  kind: 'focus' | 'self';
  title: string;
  project: string;
  due: string;
  priority?: Priority;
  next?: string;
  progress: string[];
  status: 'active' | 'done';
  taskIds: string[];
}

export interface WatchCheck {
  time: string;
  result: 'ok' | 'change' | 'blocked';
  note: string;
}

export interface Watch {
  id: string;
  title: string;
  project: string;
  target: string;
  sources: string[];
  condition: string;
  until: string;
  status: 'active' | 'blocked' | 'paused' | 'ended';
  blockedReason?: string;
  lastOk: string;
  lastChange?: string;
  history: WatchCheck[];
}

export interface Alert {
  id: string;
  watchId: string;
  title: string;
  source: string;
  time: string;
  field: string;
  before: string[];
  after: string[];
  state: 'new' | 'seen' | 'snoozed' | 'analyzing';
  taskId?: string;
}

export interface Decision {
  id: string;
  project: string;
  topic: string;
  content: string;
  quote: string;
  msgId: string;
  time: string;
  status: 'confirmed' | 'candidate' | 'superseded';
  usedBy: string[];
}

export interface Chip {
  icon: 'target' | 'scope' | 'decision' | 'project' | 'version' | 'watch' | 'focus' | 'self';
  label: string;
  value?: string;
  to?: Route;
  sheet?: Sheet;
}

export interface ChoiceOption {
  id: string;
  title: string;
  meta: string;
}

export type Msg =
  | { id: string; role: 'user'; text: string; time: string; chips?: Chip[]; references?: ConversationReference[] }
  | {
      id: string;
      role: 'cimi';
      text: string;
      time: string;
      chips?: Chip[];
      taskId?: string;
      cta?: { label: string; to: Route };
      records?: { kind: 'focus' | 'self' | 'watch' | 'decision'; label: string; meta: string }[];
      choice?: { prompt: string; options: ChoiceOption[]; picked?: string; payload: string };
      bullets?: string[];
    }
  | { id: string; role: 'day'; text: string; time: string }
  | { id: string; role: 'away'; text: string; time: string; rows: AwayRow[] };

export interface AwayRow {
  tone: 'wait' | 'fail' | 'done' | 'run';
  title: string;
  note: string;
  action: string;
  to: Route | { sheet: Sheet };
}

export type Route =
  | { view: 'home' }
  | { view: 'task'; id: string }
  | { view: 'worker'; id: string; worker: string }
  | { view: 'artifact'; id: string; version?: string; compare?: boolean | 'base' }
  | { view: 'project'; id: string }
  | { view: 'work' }
  | { view: 'memory' }
  | { view: 'agents' }
  | { view: 'resources' }
  | { view: 'proactive' };

export type Sheet = { kind: 'watch'; id: string } | { kind: 'alert'; id: string } | { kind: 'decision'; id: string };

export interface Memory {
  id: string;
  group: '个人偏好' | '工作方式' | '项目知识' | '执行经验';
  text: string;
  source: string;
  basis: 'stated' | 'inferred' | 'verified';
  enabled: boolean;
  scope: string;
}

export interface AgentInfo {
  id: string;
  name: string;
  desc: string;
  source: 'auto' | 'custom' | 'hub';
  env: Env;
  enabled: boolean;
  uses: number;
  version: string;
}

export interface Resource {
  id: string;
  name: string;
  type: string;
  scope: string;
  mode: '只读' | '读写';
  status: 'ok' | 'expired' | 'off';
  projects: string[];
  lastUsed: string;
}
