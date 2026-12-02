export const navItems = [['home','工作台','message-square'],['work','我的工作','briefcase-business'],['memory','知识与记忆','book-open'],['proactive','主动工作','radar'],['agents','Agent 与能力','bot']];
export const tabSets = {
  project:[['overview','概况'],['knowledge','项目知识'],['tasks','任务'],['timeline','演进时间线'],['decisions','决策记录'],['assets','产物']],
  task:[['progress','任务进展'],['delivery','交付与验收'],['records','依据与记录']],
  work:[['overview','工作概况'],['tasks','任务'],['projects','项目']],
  memory:[['personal','个人记忆'],['knowledge','项目知识'],['experience','工作经验']],
  proactive:[['watch','持续关注'],['schedule','定时委托'],['insight','工作洞察']],
  agents:[['workers','我的 Worker'],['skills','能力库'],['resources','工作资源'],['devices','本地设备']]
};
export const seedProjects = [
  {id:'h',name:'Cimi Harness',mark:'H',goal:'统一 Agent 协作中的任务拆解、执行回调与验收规则。',origin:'Cimi One 自动归集',asset:'plan',topics:['架构与接口','规则与术语','执行约束']},
  {id:'o',name:'Cimi One',mark:'O',goal:'把个人委托、任务跟进和交付验收串进同一个工作空间。',origin:'我创建的项目',asset:'blueprint',topics:['产品与交互','术语与边界']}
];
export const seedTasks = [
  {id:'retry',p:'h',title:'补充协作方案的重试策略',state:'review',worker:'架构研究员',date:'12.01',goal:'明确执行失败后的重试条件，以及多次执行如何追溯到原任务。',asset:'plan',ver:'v3',reviewScope:'重试策略'},
  {id:'callbacks',p:'h',refs:['o'],title:'核对执行回调的字段边界',state:'running',worker:'架构研究员',date:'12.01',goal:'逐项核对回调状态、执行编号和任务编号，列出需要补充说明的字段。',reference:'fields-doc'},
  {id:'flow',p:'h',title:'整理协作方案与执行流程',state:'done',worker:'方案撰写员',date:'11.28',goal:'把任务派发、回调和人工验收整理成可供团队评审的方案。',asset:'plan',ver:'v2'},
  {id:'fields',p:'h',title:'整理执行回调字段表',state:'done',worker:'架构研究员',date:'11.26',goal:'记录回调里每个标识和状态的含义，供接口双方核对。',asset:'fields-doc',ver:'v1'},
  {id:'rename',p:'o',title:'统一蓝图中的产品名',state:'review',worker:'方案撰写员',date:'12.01',goal:'将蓝图中的产品名称统一为 Cimi One，并保留与 Cimi Work 的产品边界。',asset:'blueprint',ver:'v2',reviewScope:'命名修订'},
  {id:'materials',p:'o',title:'整理周五评审的讲稿资料',state:'running',worker:'方案撰写员',date:'11.30',goal:'整理评审所需的目标、交互路径与待讨论问题，供我写讲稿。',reference:'blueprint'},
  {id:'sources',p:'o',title:'补齐评审材料的文档依据',state:'access',worker:'架构研究员',date:'11.30',goal:'本次任务需要读取项目评审记录，用于核对已有决定。',reference:'blueprint'},
  {id:'audience',p:'o',title:'明确周五评审材料的读者',state:'clarify',worker:'方案撰写员',date:'11.30',goal:'请说明这次评审的主要听众，方便 Worker 决定材料应讲到多深。',request:'补充周五评审的听众范围'},
  {id:'demo-order',p:'o',title:'编排周五评审的演示顺序',state:'choose',worker:'方案撰写员',date:'11.30',goal:'选择评审演示的起点，Worker 会据此安排后续讲解顺序。',request:'选定周五评审的演示起点',options:['从工作台开始','从项目知识开始']},
  {id:'walk',p:'h',title:'准备异常场景走查清单',state:'pending',worker:'架构研究员',date:'11.27',goal:'梳理任务重试、超时与取消时需要走查的节点。',reference:'plan'},
  {id:'template',p:'',title:'整理个人评审模板',state:'paused',worker:'方案撰写员',date:'11.26',goal:'把常用的评审问题整理成一份个人模板。'},
  {id:'sync',p:'o',title:'汇集上次评审的附件',state:'failed',worker:'方案撰写员',date:'11.26',goal:'把可用附件与缺失来源列成可检查的清单。'},
  {id:'old-callback',p:'h',title:'整理旧版执行回调示例',state:'cancelled',worker:'架构研究员',date:'11.25',goal:'整理旧接口样例，便于查阅历史回调格式。'},
  {id:'weekly-1127',p:'o',title:'Cimi One 项目周报 · 11.27',state:'review',worker:'方案撰写员',date:'11.27',
    goal:'汇总 11 月 23 日至 27 日 Cimi One 已记录的项目工作，提交本期周报验收。',run:{rule:'weekly',at:'2026-11-27 16:00',output:'项目周报'},
    document:{title:'Cimi One 项目周报 · 11.27',p:'o',kind:'周报',section:'11 月 23 日至 27 日',change:'整理本周已验收的蓝图与尚未恢复的附件任务。',
      para:'本周交付\n《Cimi One 产品蓝图》V1 已验收，明确了主对话与任务空间的职责。\n\n需要跟进\n评审附件汇集失败，已保存附件索引，来源恢复后可以重试。',
      evidence:[['asset','blueprint','v1','已验收的产品蓝图 V1'],['task','sync','','评审附件汇集的失败记录']]}},
  {id:'weekly-1120',p:'o',title:'Cimi One 项目周报 · 11.20',state:'failed',worker:'方案撰写员',date:'11.20',
    goal:'整理截至 11 月 20 日的项目工作记录并提交本期周报。',run:{rule:'weekly',at:'2026-11-20 16:00',output:'项目周报'}},
  {id:'integration-check',p:'h',title:'核对联调目录的回调样例',state:'running',worker:'架构研究员',date:'11.29',goal:'在已授权的联调 VDI 目录中检查示例回调的编号与状态。',reference:'fields-doc'},
  {id:'brief-baseline',p:'h',title:'把架构评审结论整理成材料提纲',state:'done',worker:'架构研究员',date:'11.18',goal:'把来源、已确认结论和待讨论问题写成可复用的提纲。'},
  {id:'boundaries',p:'o',title:'梳理工作台与任务空间',state:'done',worker:'方案撰写员',date:'11.27',goal:'确认主对话和单个任务空间各自承载的信息与操作。',asset:'blueprint',ver:'v1'}
];
export const assets = [
  {id:'plan',p:'h',title:'Agent 协作方案',kind:'方案',summary:'任务派发、执行回调、验收与重试的约定。',versions:[
    {id:'v3',name:'V3',task:'retry',candidate:true,section:'失败与重试',para:'执行失败时保留原任务编号，为下一次尝试生成新的执行编号。两次执行可以从同一任务中追溯。',change:'新增重试条件、执行编号和人工介入的约定。'},
    {id:'v2',name:'V2',task:'flow',base:true,section:'执行回调',para:'Worker 回调包含所属任务、执行编号和执行结果。执行成功后交付物进入验收，发起人确认后任务完成。',change:'确定任务拆解、回调状态和交付验收流程。'}]},
  {id:'fields-doc',p:'h',title:'执行回调字段表',kind:'接口文档',summary:'回调字段的含义、来源和适用范围。',versions:[
    {id:'v1',name:'V1',task:'fields',base:true,section:'标识与状态',para:'任务编号用来关联目标与验收记录，执行编号用来定位一次尝试。回调状态描述该次尝试的结果。',change:'收录任务编号、执行编号和回调状态。'}]},
  {id:'blueprint',p:'o',title:'Cimi One 产品蓝图',kind:'产品文档',summary:'个人工作台、任务空间与产品边界。',versions:[
    {id:'v2',name:'V2',task:'rename',candidate:true,section:'产品命名',para:'在工作台、任务空间和项目文档中统一使用 Cimi One 作为产品名称。',change:'统一各章产品名称，补齐历史名称的说明。'},
    {id:'v1',name:'V1',task:'boundaries',base:true,section:'主对话与任务空间',para:'主对话理解目标并发起委托，任务空间保留执行过程、交付内容和验收记录。',change:'明确个人工作入口和任务详情的职责。'}]}
];
export const decisions = [
  {id:'approval',p:'h',title:'由任务发起人验收交付',date:'11.29',why:'执行回调只能说明一次运行的结果，发起人还要核对交付内容是否满足目标。',scope:'Cimi Harness 的 Worker 交付流程',quote:'执行完成后先交给我验收，我确认以后这个任务才算完成。',task:'flow',asset:'plan',ver:'v2'},
  {id:'identity',p:'h',title:'分别记录任务编号和执行编号',date:'11.26',why:'同一任务可以有多次执行，需要同时追到原始目标和某一次执行。',scope:'执行回调及相关工作记录',quote:'任务要能串起全过程，每一次执行也要单独查得到。',task:'fields',asset:'fields-doc',ver:'v1'},
  {id:'name',p:'o',title:'产品名统一为 Cimi One',date:'11.30',why:'统一评审材料、产品界面和后续任务中的产品称谓。',scope:'产品蓝图和工作台界面',quote:'产品名就定为 Cimi One。',task:'rename'}
];
export const articles = [
  {id:'callback',p:'h',topic:0,title:'执行回调的状态定义',body:'回调记录一次执行是成功、失败还是被中断。执行成功后，任务进入待验收，发起人仍可退回修改。',use:'查任务是否完成时看验收状态。排查某次执行时看那一次回调。',asset:'plan',ver:'v2',task:'flow',section:'执行回调'},
  {id:'records',p:'h',topic:0,title:'子任务与执行记录',body:'子任务保留自己的交付目标，每一次执行都有独立记录。通过所属任务编号可以回看相关执行。',use:'查看历史任务或排查某次执行时，同时保留任务和执行两个视角。',asset:'fields-doc',ver:'v1',task:'fields',section:'标识与状态'},
  {id:'delivery',p:'h',topic:1,title:'交付与验收',body:'Worker 提交候选交付物后，由任务发起人根据目标验收。通过后，这次交付可作为后续工作的依据。',use:'适用于本项目的文档、方案和接口说明。',decision:'approval',asset:'plan',ver:'v2',task:'flow',section:'执行回调'},
  {id:'ids',p:'h',topic:2,title:'执行编号的适用范围',body:'一个执行编号只标识一次执行尝试。同一任务产生的多次尝试通过任务编号相互关联。',use:'跨任务引用记录时，保留来源任务编号和执行编号。',decision:'identity',asset:'fields-doc',ver:'v1',task:'fields',section:'标识与状态'},
  {id:'chat',p:'o',topic:0,title:'主对话和任务空间',body:'主对话用于提出目标和继续讨论。委托形成后，执行过程、候选交付物与验收意见归入对应任务。',use:'适用于个人发起的委托以及后续补充要求。',asset:'blueprint',ver:'v1',task:'boundaries',section:'主对话与任务空间'},
  {id:'product-name',p:'o',topic:1,title:'产品名称',body:'当前统一使用 Cimi One 作为产品名称。历史任务保留原始记录。',use:'适用于工作台和新修订的产品材料。',decision:'name',task:'rename'}
];
export const additions = [
  {id:'retry-rule',p:'h',topic:2,title:'重试时沿用任务编号',body:'一次重试沿用原任务编号，并生成新的执行编号。历史尝试仍可在原任务下回看。',use:'适用于执行失败后的重试。',asset:'plan',ver:'v3',task:'retry',section:'失败与重试'},
  {id:'callback-check',p:'h',topic:0,title:'回调核对的三个字段',body:'核对一次执行回调时，同时检查任务编号、执行编号和回调状态。',use:'适用于执行接口的联调与核对。',asset:'fields-doc',ver:'v1',task:'callbacks',section:'标识与状态',fromResult:true}
];
export const seedPreferences=[
  {id:'brief',text:'评审材料先给结论，再列依据',scope:'all',type:'review',slot:'structure',at:'2026-11-25 10:15',
    source:{tid:'flow',at:'2026-11-25 10:15',quote:'以后我看所有项目的评审材料，都先给我结论，再列依据。'}},
  {id:'walkthrough',text:'产品评审先走一遍原型，再讨论实现',scope:'o',type:'review',slot:'method',at:'2026-11-27 14:10',
    source:{tid:'boundaries',at:'2026-11-27 14:10',quote:'Cimi One 的产品评审，以后都先走一遍原型，再讨论实现。'}}
];
export const priorFormats={
  fields:{p:'h',at:'2026-11-26 10:10',quote:'这次用表格对照回调样例里的标识字段。'},
  flow:{p:'h',at:'2026-11-28 09:30',quote:'这份评审方案里，两条执行流程的差异就用表格列出来。'}
};
export const formatTitle='对照方案或字段差异时用表格';
export const useTypes={review:'评审材料',compare:'方案或字段对照',any:'所有任务'};
export const methods=[
  {id:'two-runs',title:'用两次执行核对重试记录',p:'h',kind:'接口核对',source:'fields',asset:'fields-doc',ver:'v1',at:'2026-11-26 15:10',
    scope:'检查重复执行、失败重试或回调编号时使用。',steps:['选同一任务的一次失败和一次重试记录。','并排核对任务编号、执行编号和状态。','沿任务编号回查两次尝试，确认能够分别定位结果。'],
    proof:'字段表验收样例中，同一任务 T-18 的两条记录分别为 R-01（失败）和 R-02（成功），都能沿 T-18 查回。'},
  {id:'entry-check',title:'沿同一条委托核对两个入口的职责',p:'o',kind:'产品走查',source:'boundaries',asset:'blueprint',ver:'v1',at:'2026-11-27 15:20',
    scope:'走查主对话、任务详情或工作台的交互边界时使用。',steps:['从主对话发起一条有明确目标的委托。','进入同一任务，检查执行记录、产物和验收入口。','返回主对话，核对两处指向的任务是否一致。'],
    proof:'「梳理工作台与任务空间」的验收记录分别核对了委托入口和交付入口，验收通过的蓝图保留了职责说明。'}
];
export const oldDemo={tid:'old-callback',at:'2026-11-25 13:20',quote:'旧版演示收到成功回调后，直接把任务标记为完成。样例只按任务编号检索。'};
export const seedEvents = [
  ['h','2026-12-01 11:40','提交验收','重试策略已提交验收','task','retry'],
  ['h','2026-12-01 09:20','任务开始','开始核对执行回调的字段边界','task','callbacks'],
  ['h','2026-11-29 16:10','确认决策','由任务发起人验收交付','decision','approval'],
  ['h','2026-11-28 16:20','知识收录','收录执行回调的状态定义','knowledge','callback'],
  ['h','2026-11-28 15:45','产物归集','《Agent 协作方案》通过验收','asset','plan','v2'],
  ['h','2026-11-26 15:10','产物归集','归集执行回调字段表','asset','fields-doc','v1'],
  ['h','2026-11-26 14:30','确认决策','分别记录任务编号和执行编号','decision','identity'],
  ['o','2026-12-01 09:30','引用任务','任务进展展示引用了 Cimi Harness 的回调字段核对','task','callbacks'],
  ['o','2026-12-01 10:20','提交验收','产品命名修订已提交验收','task','rename'],
  ['o','2026-11-30 16:00','确认决策','产品名统一为 Cimi One','decision','name'],
  ['o','2026-11-30 15:30','申请授权','申请读取项目评审记录','task','sources'],
  ['o','2026-11-30 13:20','请求澄清','请发起人补充评审听众范围','task','audience'],
  ['o','2026-11-30 11:30','请求决策','请发起人选定演示起点','task','demo-order'],
  ['o','2026-11-30 14:15','任务开始','开始整理讲稿资料','task','materials'],
  ['o','2026-11-27 16:08','提交验收','11 月 27 日项目周报已提交','task','weekly-1127'],
  ['o','2026-11-20 16:04','执行失败','读取本期项目活动超时，报告尚未生成','task','weekly-1120'],
  ['o','2026-11-27 15:20','产物归集','归集产品蓝图','asset','blueprint','v1'],
  ['h','2026-11-27 10:10','创建任务','走查清单已创建，等待启动','task','walk'],
  ['','2026-11-26 14:10','暂停任务','模板目录已保留，等待恢复','task','template'],
  ['o','2026-11-26 11:20','执行失败','来源文档不可读取，附件索引已保留','task','sync'],
  ['h','2026-11-29 10:20','等待设备','联调 VDI 已离线，保留本地核对步骤','task','integration-check'],
  ['h','2026-11-18 15:00','验收通过','已验收架构评审材料的三段式提纲','task','brief-baseline'],
  ['h','2026-11-25 16:00','取消任务','取消旧版接口的示例整理','task','old-callback']
];
export const examples = {
  retry:{stage:'核对重试记录与人工介入条件',criterion:'重试沿用同一任务编号，每次尝试有独立的执行编号，能够回查两次结果。',check:'已对照两次回调的任务编号和执行编号。',proof:'示例回调 A 为任务 T-27／执行 R-01／失败，回调 B 为任务 T-27／执行 R-02／成功。两条记录都能定位到原任务。',open:'人工介入的超时阈值留待运行环境确定。',sources:[['fields-doc','v1','标识与状态'],['plan','v2','执行回调']]},
  callbacks:{stage:'字段清单已整理，正在核对回调状态和执行编号。',criterion:'每个标识说明含义与适用范围，列出需要补充的字段。',check:'已对照字段说明与示例回调。',proof:'清单包含任务编号、执行编号和回调状态。示例中同一任务的两次执行各有编号。',result:'已整理标识字段及回调状态的核对结果。',sources:[['fields-doc','v1','标识与状态'],['plan','v2','执行回调']],plan:[
    ['整理字段清单','架构研究员','已完成','从接口说明提取标识和状态字段。'],
    ['核对回调样例','架构研究员','进行中','对齐任务编号、执行编号和回调状态。'],
    ['编写差异说明','方案撰写员','等待上一步','依据核对结果标出需要补充的定义。']]},
  flow:{criterion:'方案涵盖派发、执行回调和人工验收，并说明各阶段的负责人。',check:'流程与接口字段表已逐项对照。',proof:'示例流程覆盖派发、执行、回调与验收四个环节，逐项标注了负责人。',sources:[['fields-doc','v1','标识与状态']]},
  fields:{criterion:'字段名、来源、适用范围可逐项查询。',check:'已核对三个核心字段。',proof:'示例回调的任务编号、执行编号和状态均能在字段表定位。'},
  rename:{criterion:'工作台、任务空间和目录中的产品名称统一为 Cimi One，保留历史引用。',check:'完成名称检索与章节抽查。',proof:'示例检索覆盖目录、工作台和任务空间三处。历史引用仍保留原文。',sources:[['blueprint','v1','主对话与任务空间']]},
  materials:{stage:'已整理产品目标，正在归纳评审需要讨论的问题。',criterion:'提纲包含目标、交互路径和待讨论问题。',check:'已对照提纲与项目蓝图。',proof:'示例提纲的三个部分分别关联项目目标、工作台流程和评审问题。',result:'已整理评审讲稿可用的目标、流程和讨论要点。',sources:[['blueprint','v1','主对话与任务空间']]},
  boundaries:{criterion:'清楚区分主对话和任务空间的操作范围。',check:'已核查两个入口的职责。',proof:'委托在主对话发起，任务空间承载执行、交付和人工验收。'},
  'weekly-1120':{stage:'读取本期项目活动超时，报告尚未生成。',checkpoint:'本期的日期范围和资料清单'},
  'brief-baseline':{criterion:'每条结论能追到来源，未决问题单列。',result:'已验收的提纲按结论、来源和待讨论问题组织。',check:'三处结论均附有出处，未决问题已单列。',proof:'本次验收记录可用于复用评审材料的整理步骤。'},
  sync:{stage:'附件索引已保存，来源文档暂时不可读取，自动重试已结束。',criterion:'逐项列出附件和缺失来源。',checkpoint:'已保存的附件索引',result:'附件索引已整理，可继续核对列出的来源。'},
  template:{stage:'已保留模板目录，等待恢复编排。',checkpoint:'已整理的模板目录'},
  'old-callback':{stage:'旧接口走查已取消，已收集的示例保留在任务记录中。'}
};
export const resources = [
  {id:'repo',p:'h',title:'Cimi Harness 代码仓库',kind:'代码仓库',scope:'主分支的接口定义与执行流程文档',where:'云端 · 项目只读授权'},
  {id:'hdocs',p:'h',title:'Harness 架构文档',kind:'知识库',scope:'项目确认的架构说明与接口约定',where:'云端 · 项目只读授权'},
  {id:'odocs',p:'o',title:'Cimi One 评审记录',kind:'项目文档',scope:'产品蓝图与历次评审记录',where:'云端 · 按任务授权'}
];
export const statuses = {resource:['等待资源','wait'],environment:['等待设备','wait'],dispatch:['等待分派','wait'],review:['待验收','wait'],running:['进行中','info'],access:['待授权','wait'],clarify:['待澄清','wait'],choose:['待决策','wait'],blocked:['需处理异常','wait'],pending:['未开始',''],paused:['已暂停',''],failed:['已失败','wait'],cancelled:['已取消',''],waiting:['待用户处理','wait'],done:['已完成','live']};
export const lifecycle = ['pending','running','waiting','review','done','paused','failed','cancelled'];
export const groupState = state => ['access','clarify','choose','blocked','environment','dispatch','resource'].includes(state) ? 'waiting' : state;
