import React, {useState} from "react";
import {createRoot} from "react-dom/client";
import {Tabs,TabsList,TabsTrigger,TabsContent} from "../components/ui/tabs";
import "./index.css";

const workflow=[
{title:"理解目标",short:"说出要完成的工作",body:"用户从目标出发，无需先选择项目。Super-Agent 在允许访问的资源中识别相关项目，必要时澄清影响结果的歧义。",input:"用户目标与必要业务判断",output:"目标范围、项目线索、需澄清的问题"},
{title:"组织上下文",short:"对齐规则与验收",body:"读取项目规则与现状，选择本次目标需要的资料和历史记录，明确验收结果。发现资源不等于自动获得写入或对外操作权限。",input:"相关仓库、资料与既有约束",output:"上下文来源、验收条件与授权边界"},
{title:"安排执行",short:"默认通过 OpenCode",body:"以目标、上下文和资源范围启动具体执行，观察进展与阻塞。OpenCode 的程序化接口、输入补充及停止恢复能力仍需核实。",input:"执行目标与验收条件",output:"执行记录、产物位置、进展与阻塞"},
{title:"核验与跟进",short:"结果有证据，工作可继续",body:"汇总真实变更与检查结果，说明失败和未验证项。用户继续提出修改；中断后的结果未知操作先核对再恢复。",input:"真实变更、检查结果与修改反馈",output:"核验结论、未解决项和后续工作"}
];
const routes=[
{key:"A",title:"独立协调层",sub:"加执行器适配器",benefit:"任务、上下文和交付记录独立保存，便于更换执行器。",cost:"需要实现最小任务状态和执行适配层。",verdict:"当前建议路线：围绕真实任务实现最小协调能力，再按证据扩展。"},
{key:"B",title:"OpenCode 扩展",sub:"主控逻辑依托工具",benefit:"如果扩展能力适用，可减少首版自建工作。",cost:"主控依赖其生命周期与扩展接口，可行性尚待核实。",verdict:"先验证扩展接口能否覆盖任务持久化、交互与恢复需求。"},
{key:"C",title:"统一命令包装",sub:"界面直接启动执行器",benefit:"初步启动与调用较简单。",cost:"难以单独支撑长期任务恢复、统一验收和跨资源工作。",verdict:"可用作调用能力验证；完整产品仍需补充任务与协调能力。"}
];
const criteria=[
{title:"目标可以找到资源",body:"在授权范围内识别相关项目，读取既有规则，明确交付目标与验收条件。",evidence:"场景说明、资源来源与验收条件"},
{title:"交付有真实依据",body:"完成具体修改，收集变更和检查结果，明确失败、阻塞及未验证项。",evidence:"产物位置、检查证据与核验结论"},
{title:"后续工作能够延续",body:"同一入口处理追加修改；中断后先核对当前状态和已有产物，再恢复执行。",evidence:"追加修改与中断恢复的验证记录"}
];
function App(){
 const names=["overview","workflow","routes","evidence"];
 const initial=location.hash.slice(1);
 const [tab,setTab]=useState(names.includes(initial)?initial:"overview");
 const [step,setStep]=useState(0);const [route,setRoute]=useState(0);const [expanded,setExpanded]=useState<number|null>(0);
 function change(v:string){setTab(v);history.replaceState(null,"","#"+v)}
 const current=workflow[step];const r=routes[route];
 return <div className="report-app"><header className="topbar"><a href="../index.html" className="brand">Cimi Super-Agent</a><span>产品方向与首版验证</span><time dateTime="2026-11-16">2026.11.16</time></header>
 <main><section className="summary"><div className="summary-main"><h1>用户给出目标，<br/>系统组织到交付。</h1><p>面向个人工作的统一智能体入口。Super-Agent 组织上下文、安排执行，并跟踪到可验证的结果。</p></div><aside><h2>建议先验证一条真实研发任务。</h2><p>默认执行器 OpenCode；先明确场景、资源边界和验收结果，再据接口验证形成首版计划。</p><div className="phase"><b>当前阶段</b><span>产品与架构设计，尚无可运行实现</span></div></aside></section>
 <Tabs value={tab} onValueChange={change}><TabsList aria-label="汇报章节" className="report-tabs"><TabsTrigger value="overview">先看总体判断</TabsTrigger><TabsTrigger value="workflow">工作怎样推进</TabsTrigger><TabsTrigger value="routes">路线如何取舍</TabsTrigger><TabsTrigger value="evidence">凭什么验收</TabsTrigger></TabsList>
 <TabsContent value="overview" forceMount className="report-panel"><div className="overview-grid"><div className="overview-statement"><h2>把协调工作，<br/>围绕任务组织起来。</h2><p>用户不必逐个切换项目、手工准备上下文或管理执行会话。任务可以关联零个、一个或多个项目。</p><button onClick={()=>change("workflow")} className="action">展开目标工作流程</button></div><dl className="boundary"><div><dt>Super-Agent 的建议职责</dt><dd>理解与澄清目标，组织上下文，安排执行，处理反馈，核验结果。</dd></div><div><dt>执行 Agent 的建议职责</dt><dd>在目标、资源与授权范围内完成工作，报告产物、验证结果和阻塞。</dd></div><div><dt>用户保留的判断</dt><dd>表达目标和偏好，提供必要业务判断，按需查看任务与执行过程。</dd></div></dl></div></TabsContent>
 <TabsContent value="workflow" forceMount className="report-panel"><p className="context-note">目标流程示意 / 以下交互用于阅读产品设计，不会启动执行。</p><nav className="workflow-steps" aria-label="选择任务阶段">{workflow.map((s,i)=><button key={s.title} aria-pressed={step===i} onClick={()=>setStep(i)}><span>{i+1}</span><b>{s.title}</b><small>{s.short}</small></button>)}</nav><section className="workflow-detail" aria-live="polite"><div><h2>{current.title}</h2><p>{current.body}</p></div><dl><div><dt>需要什么</dt><dd>{current.input}</dd></div><div><dt>应留下什么</dt><dd>{current.output}</dd></div></dl></section><p className="context-note">假设场景：“给客户列表增加按负责人筛选，并补上测试。”首个真实验证任务仍待选定。</p></TabsContent>
 <TabsContent value="routes" forceMount className="report-panel"><div className="route-picks" aria-label="选择实现路线">{routes.map((s,i)=><button key={s.key} onClick={()=>setRoute(i)} aria-pressed={i===route}><b>{s.key} / {s.title}</b><span>{s.sub}</span>{i===0&&<small>当前建议</small>}</button>)}</div><section className="route-detail" aria-live="polite"><div><h2>{r.title}</h2><p>{r.verdict}</p></div><dl><div><dt>得到什么</dt><dd>{r.benefit}</dd></div><div><dt>承担什么</dt><dd>{r.cost}</dd></div></dl></section><p className="context-note">任务标识建议由 Super-Agent 独立维护；跨执行器接手依任务记录与产物准备新上下文，不假定工具会话互换。</p></TabsContent>
 <TabsContent value="evidence" forceMount className="report-panel"><div className="criteria-head"><h2>用任务证据判断首版，<br/>逐项验证完成情况。</h2><p>以下为建议验收标准，均尚待真实验证。</p></div><div className="criteria">{criteria.map((c,i)=><section key={c.title}><button aria-expanded={expanded===i} onClick={()=>setExpanded(expanded===i?null:i)}><b>{c.title}</b><span>待验证</span><i aria-hidden="true">{expanded===i?"−":"+"}</i></button>{expanded===i&&<div className="criterion-body"><p>{c.body}</p><strong>应提供：{c.evidence}</strong></div>}</section>)}</div><div className="decision-note"><b>本次需要明确</b><span>首个真实任务与验收结果</span><span>入口、运行位置和资源授权</span><span>OpenCode 接口与恢复能力</span></div></TabsContent>
 </Tabs></main><footer><p>材料依据：<a href="../../../README.md">仓库说明</a>和<a href="../../../docs/plans/2026-11-09-super-agent-design.md">2026-11-09 产品与执行器设计基线</a>。产品能力仍处于设计与待验证阶段。</p><span>React 交互汇报 / Web Artifacts Builder</span></footer></div>
}
createRoot(document.getElementById("root")!).render(<App/>);
