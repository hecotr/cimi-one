'use strict';
const workerLibrary=[
  {id:'research',name:'调研 Worker',role:'调研、资料比较与依据整理',env:'云端',mark:'研'},
  {id:'writer',name:'文档 Worker',role:'撰写、修订与汇总交付',env:'云端',mark:'文'},
  {id:'code',name:'代码 Worker',role:'读取授权代码目录，核对实现',env:'本地 VDI',mark:'码'},
  {id:'analysis',name:'分析 Worker',role:'分析变化及其影响',env:'云端',mark:'析'},
  {id:'data',name:'Data Agent',role:'查询示例经营数据',env:'企业 Agent Hub',mark:'数'}
];
function directory(){return [...workerLibrary,...(s.customWorkers||[])];}
function worker(id){return directory().find(w=>w.id===id)||workerLibrary[1];}
function chooseTeam(text){
  const explicit=directory().find(w=>text.includes(w.name));
  if(explicit)return [explicit.id];
  if(/代码|仓库|VDI/i.test(text))return /方案|对比|差距|报告/.test(text)?['code','writer']:['code'];
  if(/经营|销售|业务数据/.test(text))return ['data'];
  if(/调研|研究|搜集|对比/.test(text))return /报告|简报|文档|方案|撰写|写/.test(text)?['research','writer']:['research'];
  if(/分析|差异|风险/.test(text))return ['analysis'];
  return ['writer'];
}
function execution(t){
  if(!t.work){
    const team=t.type==='analysis'?['analysis']:['writer'];
    t.work={team,threads:{},drafts:{},outputs:[],sources:[],project:'Cimi One 产品评审',ownerVersion:s.skillVersion||1};
    if(t.type!=='delegated'&&s.decision)t.work.sources.push({name:'项目命名决定',route:'decision'});
  }
  return t.work;
}
function workerUrl(t,id){return 'worker/'+t.id+'~'+id;}
function resolvedThread(key){
  const [tid,wid]=String(key).split('~');
  const t=s.tasks.find(t=>t.id===tid);
  return t&&execution(t).team.includes(wid)?{t,w:worker(wid)}:null;
}
function speaker(w){return `<span class="worker-icon worker-${esc(w.id)}" aria-hidden="true">${esc(w.mark)}</span>`;}
function delegate(text,forcedWorker){
  const team=forcedWorker?[forcedWorker]:chooseTeam(text);
  const t=makeTask('delegated',text.replace(/^(请|帮我|请帮我|麻烦)+/,'').slice(0,36),text,'任务交付物');
  const job=execution(t);
  job.team=team;job.plan=team.map((id,n)=>({worker:id,action:team.length>1?(n===0?'收集与核对依据':'整合候选成果'):'执行并整理候选成果',depends:n?team[n-1]:null,status:n?'等待依据':'执行中'}));job.due=Date.now()+45000;job.project=/评审|蓝图|Cimi One|本项目|本地代码/i.test(text)?'Cimi One 产品评审':'个人通用空间';
  job.sources=[];
  if(job.project==='Cimi One 产品评审'){
    if(s.decision)job.sources.push({name:'项目命名决定',route:'decision'});
    const v=current();if(v)job.sources.push({name:'已验收蓝图 V'+v.n,route:'doc/'+v.n});
    const reused=s.tasks.findLast(prev=>prev.id!==t.id&&prev.status==='已完成'&&prev.work?.project===job.project&&prev.work.outputs?.length&&(/上次|上份|前序/.test(text)||text.includes(prev.title)));if(reused)job.sources.push({name:reused.title,route:'task/'+reused.id});
  }
  job.preferenceSnapshot=(s.prefs||[]).filter(p=>p.startsWith('个人偏好')||job.project==='Cimi One 产品评审');
  job.external=/发给|发送邮件|发布到|发到/.test(text);
  t.status='进行中';t.log=['Cimi One 已识别交付意图','已分派给 '+team.map(k=>worker(k).name).join('、')];
  synchronizeTask(t);s.panelTab='tasks';
  say(`已创建「${t.title}」，交给${worker(team[0]).name}${team.length>1?'，由'+worker(team[1]).name+'汇总交付':''}。`,'agent','task/'+t.id,'talk:'+t.id,'与 Worker 对话');
  save();return t;
}
function prerequisite(t){
  const j=execution(t);
  if(j.attachments?.some(r=>r.route==='other')&&!s.connected)return '关联方案资源已撤权';
  if(j.team.includes('data')&&!s.hubAdded)return '请从 Agent Hub 添加 Data Agent';
  if(j.team.includes('code')&&!s.local)return '本地 VDI 已离线';
  if(j.team.includes('analysis')&&!s.agent)return '分析 Worker 已停用';
  if((j.team.includes('research')||j.team.includes('data'))&&!s.connected)return '项目知识库授权已失效';
  if((j.team.includes('data')||j.team.includes('code'))&&!j.approvedRead)return j.team.includes('code')?'本任务需要读取本地示例目录':'本任务需要读取示例业务数据';
  return '';
}
function synchronizeTask(t){
  if(t.type!=='delegated'||!['进行中','待用户处理'].includes(t.status))return;
  const j=execution(t),reason=prerequisite(t);
  if(reason){if(reason!==j.block)t.log.push(reason);j.block=reason;t.status='待用户处理'}
  else{if(j.block)t.log.push('依赖已恢复，继续执行');j.block='';t.status='进行中'}
}
function threadMessages(t,id){const j=execution(t);return j.threads[id]??=[];}
function isFinalTask(t){return ['已完成','已取消'].includes(t.status);}
function attachContext(t,w,txt){
  if(isFinalTask(t))return;
  const j=execution(t);j.drafts[w.id]='';
  const msgs=threadMessages(t,w.id);
  msgs.push({role:'user',text:txt});
  if(/(目前|现在|哪些|用了|进展|在做什么|任务是什么).*[？?]$/.test(txt)){msgs.at(-1).kind='question';msgs.push({role:'worker',text:`当前状态：${t.status}。任务目标：${t.request}。已选资料：${j.sources.map(r=>r.name).join('、')||'仅委托原文'}。`});save();return}
  const round=j.outputs.length+1;
  msgs.push({role:'worker',text:`我已把这条补充加入「${t.title}」的执行上下文，将用于下一次交付（第 ${round} 轮）。`});
  const affected=(j.plan||[]).findIndex(step=>step.worker===w.id);if(affected>=0)j.plan.slice(affected).forEach((step,n)=>step.status=n?'等待依据':'执行中');
  j.due=Date.now()+45000;t.log.push(`${w.name} 收到本任务的新上下文`);
  if(t.status==='待验收'){
    t.status='进行中';const prev=j.outputs.at(-1);if(prev)prev.status='已替代';
    const v=s.versions.findLast(v=>v.task===t.id&&v.status==='待验收');if(v)v.status='已替代';
    say(`「${t.title}」已有新上下文，${w.name} 正在修订。`,'agent','task/'+t.id);
  }
  save();
}
function generatedBody(t){
  const j=execution(t),sections=[`任务目标\n${t.request}`];
  for(const id of j.team){
    const lines=threadMessages(t,id).filter(m=>m.role==='user'&&m.kind!=='question').map(m=>'• '+m.text);
    const base={
      research:'调研范围以本次问题和已选资料为准。下一步按协作职责、上下文传递和验收方式整理对比。',
      code:'本地示例核对项：输入目录、实际执行位置、离线后的恢复点。此处使用演示记录。',
      data:'示例业务结果：数据口径按当前任务授权范围汇总，结果仅供演示。',
      analysis:'需要核查来源变化、影响对象及其现有授权；逐项标注待确认事项。',
      writer:'交付结构：列明目标、关键发现及待评审事项，附引用依据。'
    };
    const attached=(j.attachments||[]).filter(r=>r.worker===id&&(r.route!=='other'||s.connected)).map(r=>'• '+r.name);
    if(attached.length)lines.push('采用资料：'+attached.join('、'));
    sections.push(`${worker(id).name} · ${worker(id).env}\n${base[id]||worker(id).role}${lines.length?'\n本次补充\n'+lines.join('\n'):''}`);
  }
  if(j.sources.length)sections.push('引用依据\n'+j.sources.map(x=>'• '+x.name).join('\n'));
  if(t.parent)sections.push('前序任务 #'+t.parent);
  if(j.preferenceSnapshot?.length)sections.push('适用偏好\n'+j.preferenceSnapshot.join('\n'));
  if(t.notes.length)sections.push('验收反馈\n'+t.notes.join('\n'));
  if(j.ownerVersion===2)sections.push('待确认事项\n请核对引用是否仍有效，并确认最终交付范围。');
  return sections.join('\n\n');
}
function finishWork(t){
  synchronizeTask(t);
  if(t.status!=='进行中'){note(t.work?.block||'当前状态无法提交');return}
  const j=execution(t),body=generatedBody(t);
  for(const step of j.plan||[])step.status='已提交';
  j.outputs.push({n:j.outputs.length+1,text:body,status:'待验收'});
  const prev=s.versions.findLast(v=>v.task===t.id);
  if(prev){
    const additions=j.team.flatMap(id=>threadMessages(t,id).filter(m=>m.role==='user'&&m.kind!=='question').map(m=>m.text));
    const v=version(t,[prev.text,...additions.map(x=>'修订要求：'+x),...t.notes.map(x=>'验收反馈：'+x)].join('\n'),prev.selection,prev.level);
    v.base=prev.n;
  }
  t.result=body;t.status='待验收';j.due=null;t.log.push('Worker 已提交候选交付，第 '+j.outputs.length+' 轮');
  say(`「${t.title}」已提交候选成果，请验收。`,'agent','task/'+t.id);save();
}
function handoffPanel(t){
  const j=execution(t);
  const plan=(j.plan||[]).map(step=>`<div class="step"><strong>${esc(worker(step.worker).name)}</strong><span>${esc(step.action)}${step.depends?'，依赖'+esc(worker(step.depends).name):''}</span>${pill(step.status)}</div>`).join('');
  return box('执行分工',j.team.map((id,idx)=>{
    const w=worker(id);
    return `<div class="worker-line"><span class="identity">${speaker(w)}<span><strong>${esc(w.name)}</strong><small>${esc(w.env)}　${esc(j.team.length>1?(idx===0?'资料与证据':'整合与交付'):w.role)}</small></span></span>${href(workerUrl(t,id),isFinalTask(t)?'查看对话':'直接对话','link','chat')}</div>`;
  }).join('')+plan+`<small>交付检查 V${j.ownerVersion}　·　${j.team.length} 位 Worker</small><div class="actions">${t.status==='进行中'?a('produce:'+t.id,'模拟 Worker 提交成果','btn primary'):''}${!isFinalTask(t)&&['进行中','已暂停'].includes(t.status)?a('pause-job:'+t.id,t.status==='已暂停'?'继续执行':'暂停'):''}${!isFinalTask(t)?a('cancel-job:'+t.id,'取消任务'):''}</div>`)+
    (j.block&&t.status==='待用户处理'?box('等待处理',`<p>${esc(j.block)}</p>${blockButton(t)}`):'')+
    box('任务上下文',`<div class="itemHead"><span>所属项目　${esc(j.project)}</span>${a('classify:'+t.id,'纠正归属','link')}</div>${j.sources.map((x,n)=>`<div class="row">${href(x.route,x.name,'link','link')}${!isFinalTask(t)?a('drop-source:'+t.id+'~'+n,'排除','link'):''}</div>`).join('')}${j.team.flatMap(id=>threadMessages(t,id).filter(m=>m.role==='user'&&m.kind!=='question').map(m=>`<p class="scope-note">${esc(worker(id).name)} 收到：${esc(m.text)}</p>`)).join('')||'<small>向 Worker 发送的补充会记录在这里。</small>'}`);
}
function blockButton(t){
  const j=execution(t);
  if(j.team.includes('data')&&!s.hubAdded)return a('hub-add','添加 Data Agent','btn');
  if(j.team.includes('code')&&!s.local||(!s.connected&&(j.team.some(id=>['data','research'].includes(id))||j.attachments?.some(r=>r.route==='other'))))return href('resources','查看资源与设备','btn');
  if(j.team.includes('analysis')&&!s.agent)return href('agents','查看 Worker','btn');
  return a('grant-read:'+t.id,'仅授权本次读取','btn primary');
}
function workerSurface(key){
  const hit=resolvedThread(key);
  if(!hit)return empty('未找到这个任务的 Worker 对话。')+href('home','返回主对话');
  const {t,w}=hit,j=execution(t),msgs=threadMessages(t,w.id);
  return `<div class="workbench"><section class="chat-surface has-messages" aria-label="Worker 对话"><div class="chat-column">
   <div class="thread-head">${href('home','主对话','link','back')}<div class="identity">${speaker(w)}<div><h1>${esc(w.name)}</h1><small>${esc(t.title)}　${esc(w.env)}</small></div></div></div>
   <div class="messages" role="log" aria-label="任务专属对话"><div class="message"><strong>任务委托</strong><br>${esc(t.request)}<br>${href('task/'+t.id,'任务详情','link')}</div>${(j.attachments||[]).filter(r=>r.worker===w.id).map(r=>row(r.route,'link',r.name,'此 Worker 的任务资料')).join('')}
   ${msgs.map(m=>`<div class="message ${m.role==='user'?'user':''}">${esc(m.text)}</div>`).join('')}</div>
   ${isFinalTask(t)?`<p class="sub">${esc(t.status)} · 对话已归档　${t.status==='已完成'?a('follow-task:'+t.id,'创建关联修订','link'):''}</p>`:`<form id="worker-form" class="compose"><textarea id="worker-input" aria-label="给 Worker 补充上下文" placeholder="补充资料、约束或修改要求…">${esc(j.drafts[w.id]||'')}</textarea><div class="composefoot"><span>${a('attach:'+t.id+'~'+w.id,'引用资料','link','link')} <small>仅用于本任务</small></span><button class="ib send" aria-label="发给 Worker">${i('send')}</button></div></form>`}
   <div class="actions">${t.status==='进行中'?a('produce:'+t.id,'模拟 Worker 提交成果','btn','doc'):''}${t.status==='待验收'?href('task/'+t.id,'查看交付并验收','btn primary'):''}${t.status==='待用户处理'?blockButton(t):''}</div>
   </div></section><aside class="task-rail" data-panel-host="desktop" aria-label="工作面板">${railPanel('desktop')}</aside></div>`;
}
function attachUi(){
  document.addEventListener('input',e=>{
    if(e.target.id!=='worker-input')return;
    const h=resolvedThread(route()[1]);if(h){execution(h.t).drafts[h.w.id]=e.target.value;save()}
  });
  document.addEventListener('submit',e=>{
    if(e.target.id!=='worker-form')return;e.preventDefault();
    const txt=$('worker-input').value.trim(),h=resolvedThread(route()[1]);
    if(txt&&h){attachContext(h.t,h.w,txt);render();$('worker-input')?.focus()}
  });
  document.addEventListener('keydown',e=>{
    if(e.target.id==='worker-input'&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();e.target.form.requestSubmit()}
  });
}
attachUi();
/* Execution is simulated locally. Keep open forms and active conversations intact. */
setInterval(()=>{
  if(document.hidden)return;
  const due=s.tasks.filter(t=>t.type==='delegated'&&t.status==='进行中'&&Number.isFinite(execution(t).due)&&execution(t).due<=Date.now());
  if(!due.length)return;
  for(const t of due)finishWork(t);
  save();
  if($('dialog').open)return;
  const input=document.activeElement;
  if(input?.matches('#chat,#worker-input')){
    const range=[input.selectionStart,input.selectionEnd],id=input.id;
    const stream=document.querySelector('.messages'),position=stream?.scrollTop;
    render();
    const restored=$(id);if(restored){restored.focus({preventScroll:true});restored.setSelectionRange(...range)}
    const next=document.querySelector('.messages');if(next&&position!=null)next.scrollTop=position;
  }else if(!input?.matches('textarea,input,select'))render();
},2500);
