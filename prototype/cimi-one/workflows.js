'use strict';
function catalog(){
  const active=directory().filter(w=>w.id!=='data'||s.hubAdded);
  const cards=active.map(w=>{
    const ts=s.tasks.filter(t=>execution(t).team.includes(w.id));
    return `<details class="worker-profile"><summary>${speaker(w)}<span><strong>${esc(w.name)}</strong><small>${esc(w.role)}</small></span></summary><div class="branch-body"><p>${esc(w.env)}　${w.id==='data'?'Agent Hub 引入':w.sources?'从执行经验生成':w.id.startsWith('custom')?'个人创建':'工作空间内置'}</p>${w.sources?w.sources.map(id=>href('task/'+id,'来源任务 #'+id,'chip')).join(''):''}${ts.map(t=>href(workerUrl(t,w.id),t.title,'space-entry','chat')).join('')}${a('assign:'+w.id,'委托给此 Worker','link','task')}</div></details>`;
  }).join('');
  const evidence=s.tasks.filter(t=>t.status==='已完成'&&execution(t).team.includes('writer'));
  const suggestion=evidence.length>=2&&!s.learnedWorker?`<div class="rule"><strong>复用文稿交付经验</strong><p>已有 ${evidence.length} 项文稿任务通过验收，可以据此建立专用 Worker。</p>${a('adopt-worker','生成评审文稿 Worker','link')}</div>`:'';
  return cards+suggestion+`<div class="actions">${a('custom','创建个人 Worker')}${s.hubAdded?pill('Data Agent 已引入','green'):a('hub-add','从 Hub 引入 Data Agent')}${a('toggle-agent',s.agent?'停用分析 Worker':'启用分析 Worker','link')}</div>`;
}
function controlVersions(){
  const v=s.skillVersion||1;
  return `<div class="row"><span><strong>文档交付检查</strong><br><small>Skill · 候选稿的交付格式</small></span>${pill('V'+v,'blue')}</div>
    <p>${v===1?'交付目标、正文与引用来源。':'交付目标、正文、引用来源及待确认事项。'}</p>
    <div class="actions">${a('skill-test','用示例任务验证 V2')}${s.skillEvidence&&v===1?a('skill-enable','启用 V2','btn primary'):''}${v===2?a('skill-rollback','回退到 V1'):''}</div>
    ${s.skillEvidence?'<p class="scope-note">本地样例检查：V2 包含待确认事项，且保留原交付字段。</p>':''}`;
}
function skillOutput(version){return version===2?['目标','正文','来源','待确认事项']:['目标','正文','来源'];}
function schedulePanel(){
  const rules=s.schedules||[];
  const rows=rules.map(r=>`<div class="rule"><div class="itemHead"><strong>${esc(r.title)}</strong>${pill(r.active?'已启用':'已暂停')}</div><small>${esc(r.period==='daily'?'每个场景工作日':'场景周五')}，由文档 Worker 交付</small>
   <div class="actions">${a('run-rule:'+r.id,'模拟触发一次')}${a('toggle-rule:'+r.id,r.active?'暂停规则':'恢复规则','link')}</div>
   ${s.tasks.filter(t=>t.rule===r.id).map(taskRow).join('')}</div>`).join('');
  return (rows||empty('暂无定时委托。可以为每日工作记录或周报建立规则。'))+a('new-rule','新建定时委托','btn','calendar');
}
function triggerRule(r){
  if(!r?.active||r.last===s.day)return false;
  const t=delegate(r.title,'writer');t.rule=r.id;r.last=s.day;
  const accepted=s.tasks.filter(x=>x.id!==t.id&&x.status==='已完成').map(x=>x.title);
  threadMessages(t,'writer').push({role:'worker',text:'本次规则已收集已验收工作：'+(accepted.join('、')||'暂无')});
  execution(t).sources.push(...s.tasks.filter(x=>x.id!==t.id&&x.status==='已完成').map(x=>({name:x.title,route:'task/'+x.id})));
  return true;
}
function workInsights(){
  const ts=s.tasks;const count=status=>ts.filter(t=>t.status===status).length;
  return `<div class="insight-set">${[['已验收',count('已完成')],['待验收',count('待验收')],['待处理',count('待用户处理')]].map(([k,v])=>`<div><strong>${v}</strong><small>${k}</small></div>`).join('')}</div>`+
    (ts.filter(t=>t.notes.length).map(t=>row('task/'+t.id,'history',t.title,'已退回 '+t.notes.length+' 次')).join('')||empty('当前任务尚无退回记录。'));
}
function workAssets(){
  return s.tasks.filter(t=>execution(t).outputs.length&&!s.versions.some(v=>v.task===t.id)).map(t=>row('task/'+t.id,'doc',t.title,'候选和验收记录 · '+t.work.outputs.length+' 版',pill(t.work.outputs.at(-1).status))).join('');
}
function workInbox(){
  return s.tasks.filter(t=>t.status==='待用户处理'||(execution(t).external&&t.status==='已完成'&&!t.work.externalDecision)).map(t=>`<div class="rule"><strong>${esc(t.title)}</strong><p>${esc(t.work.block||'用户请求了外部发送，等待独立操作批准。')}</p><div class="actions">${t.work.block?blockButton(t):a('approve-send:'+t.id,'批准模拟发送')+a('decline-send:'+t.id,'拒绝发送','link')}${href('task/'+t.id,'任务详情','link')}</div></div>`).join('');
}
function editablePreferences(){
  return s.prefs.map((p,n)=>`<div class="row"><span>${esc(p)}</span>${a('correct-pref:'+n,'纠正','link')}</div>`).join('')+a('new-pref','记录个人偏好','link');
}
function expandedPanel(key){
  switch(key){
    case 'agents':return ['Worker Agent',catalog()];
    case 'skills':return ['能力版本',controlVersions()];
    case 'overview':return ['我的工作概况',`<p>${s.focusEnded?'已结束':s.focused?'本周重点':'待安排'} · 周五产品评审</p><p class="sub">${esc(s.progress)}</p>${a('overview','更新本人事项','btn')}`];
    case 'assets':return ['工作资产',views('assets','')];
    case 'inbox':return ['统一待办',views('inbox','')];
    case 'resources':return ['资源与设备',views('resources','')];
    case 'rules':return ['定时委托',schedulePanel()];
    case 'insights':return ['工作洞察',workInsights()];
    default:return null;
  }
}
function genericCommand(key,id){
  const t=s.tasks.find(t=>t.id===id);
  switch(key){
    case 'attach':{const h=resolvedThread(id);if(!h||isFinalTask(h.t))return true;
      const refs=[...(s.decision?[['decision','项目命名决定']]:[]),...(current()?[['doc/'+current().n,'已验收蓝图 V'+current().n]]:[]),...(s.connected?[['other','接口协作方案']]:[])];
      modal('选择已授权资料','<p class="sub">仅加入当前任务中此 Worker 的上下文。</p>'+refs.map(([r,n])=>a('attach-ref:'+id+'~'+r,n,'space-entry','doc')).join(''));return true}
    case 'attach-ref':{const [tid,wid,ref]=id.split('~'),h=resolvedThread(tid+'~'+wid);
      if(!h||isFinalTask(h.t)||ref==='other'&&!s.connected)return true;
      const name=ref==='decision'?'项目命名决定':ref==='other'?'接口协作方案':'已验收蓝图 V'+ref.slice(4);
      const j=execution(h.t);j.attachments??=[];
      if(!j.attachments.some(x=>x.worker===wid&&x.route===ref)){j.attachments.push({worker:wid,route:ref,name});h.t.log.push(h.w.name+' 收到资料：'+name);invalidateCandidate(h.t);j.due=Date.now()+45000}
      break}
    case 'follow-task':{if(t?.status!=='已完成')return true;const next=delegate('基于上次交付修订：'+t.title,execution(t).team[0]);execution(next).sources.push({name:'上次已验收的交付：'+t.title,route:'task/'+id});next.parent=id;go(workerUrl(next,execution(next).team[0]));break}
    case 'adopt-worker':{if(!s.learnedWorker){const prev=s.tasks.filter(t=>t.status==='已完成'&&execution(t).team.includes('writer'));if(prev.length<2)return true;
      s.learnedWorker='review-specialist';(s.customWorkers??=[]).push({id:s.learnedWorker,name:'评审文稿 Worker',role:'复用已验收的文稿检查步骤，起草评审材料',env:'云端',mark:'审',sources:prev.map(t=>t.id)});}break}
    case 'try-delegate':{
      const text='帮我调研多 Agent 协作，写一份产品评审简报。';say(text,'user');delegate(text);break}
    case 'talk':if(t)go(workerUrl(t,execution(t).team[0]));return true;
    case 'produce':if(t)finishWork(t);break;
    case 'pause-job':if(t&&['进行中','已暂停'].includes(t.status)){t.status=t.status==='进行中'?'已暂停':'进行中';t.log.push(t.status);execution(t).due=Date.now()+30000}break;
    case 'cancel-job':if(t&&!isFinalTask(t)){modal('取消这项任务？',`<p>保留已经发生的执行记录和候选稿。</p><div class="actions">${a('confirm-cancel:'+id,'取消任务','btn primary')}${a('close','继续处理')}</div>`)}return true;
    case 'confirm-cancel':if(t&&!isFinalTask(t)){t.status='已取消';t.log.push('用户取消任务');const j=execution(t);j.block='';if(j.outputs.at(-1)?.status==='待验收')j.outputs.at(-1).status='已撤回';const v=s.versions.findLast(v=>v.task===t.id&&v.status==='待验收');if(v)v.status='已撤回'}break;
    case 'grant-read':if(t){execution(t).approvedRead=true;t.log.push('用户授权本次任务读取示例资源');synchronizeTask(t)}break;
    case 'hub-add':s.hubAdded=true;note('已引入企业示例 Data Agent');break;
    case 'approve-send':case 'decline-send':if(t?.status==='已完成'&&execution(t).external&&!t.work.externalDecision){t.work.externalDecision=key==='approve-send'?'已批准模拟发送':'已拒绝发送';t.log.push(t.work.externalDecision)}break;
    case 'classify':if(t){modal('纠正任务归属',`<form id="work-form" data-kind="classify" data-id="${id}"><label class="field">所属项目<select name="value">${['Cimi One 产品评审','个人通用空间'].map(x=>`<option ${x===execution(t).project?'selected':''}>${x}</option>`).join('')}</select></label><button class="btn primary">保存归属</button></form>`)}return true;
    case 'drop-source':{const [tid,n]=id.split('~'),task=s.tasks.find(x=>x.id===tid);if(task&&!isFinalTask(task)){execution(task).sources.splice(Number(n),1);task.log.push('用户排除一条上下文引用');invalidateCandidate(task)}break}
    case 'custom':case 'new-rule':case 'assign':case 'new-pref':case 'correct-pref':{
      const title={custom:'创建个人 Worker','new-rule':'新建定时委托',assign:'委托给'+worker(id).name,'new-pref':'记录个人偏好','correct-pref':'纠正偏好'}[key];
      const label={custom:'Worker 名称','new-rule':'周期性交付内容',assign:'任务目标','new-pref':'个人工作偏好','correct-pref':'修正内容'}[key];
      const extra=key==='custom'?'<label class="field">职责描述<input name="role" required maxlength="80"></label>':key==='new-rule'?'<label class="field">触发时间<select name="period"><option value="daily">每个场景工作日</option><option value="weekly">每个场景周五</option></select></label>':'';
      modal(title,`<form id="work-form" data-kind="${key}" data-id="${esc(id||'')}"><label class="field">${label}<input name="value" maxlength="180" required value="${key==='correct-pref'?esc(s.prefs[+id]?.replace(/^[^：]+：/,'')):''}"></label>${extra}<button class="btn primary">${key==='assign'?'创建并派单':'保存'}</button></form>`);return true}
    case 'run-rule':{const r=s.schedules?.find(x=>x.id===id);if(!triggerRule(r))note('规则已暂停，或今天已触发');break}
    case 'toggle-rule':{const r=s.schedules?.find(x=>x.id===id);if(r)r.active=!r.active;break}
    case 'skill-test':s.skillEvidence=skillOutput(1).every(x=>skillOutput(2).includes(x))&&skillOutput(2).includes('待确认事项');break;
    case 'skill-enable':if(s.skillEvidence)s.skillVersion=2;break;
    case 'skill-rollback':s.skillVersion=1;break;
    default:return false;
  }
  closeModal();render();return true;
}
function invalidateCandidate(t){
  if(t.status!=='待验收')return;
  const v=s.versions.findLast(v=>v.task===t.id&&v.status==='待验收');if(v)v.status='已替代';
  const output=execution(t).outputs.at(-1);if(output)output.status='已替代';t.status='进行中';t.log.push('候选稿上下文已更改，等待重新提交');
}
document.addEventListener('submit',e=>{
  const form=e.target;if(form.id!=='work-form')return;e.preventDefault();
  const {kind,id}=form.dataset, value=form.elements.value.value.trim();if(!value)return;
  switch(kind){
    case 'assign':say('请'+worker(id).name+'执行：'+value,'user');delegate(value,id);go('home');break;
    case 'custom':{const role=form.elements.role.value.trim();if(!role)return;s.customWorkers??=[];s.customWorkers.push({id:'custom'+(s.customWorkers.length+1),name:value,role,mark:value.slice(0,1),env:'云端'});break}
    case 'new-rule':s.schedules??=[];s.schedules.push({id:String(s.schedules.length+1),title:value,period:form.elements.period.value,active:true,last:-1});break;
    case 'classify':{const t=s.tasks.find(x=>x.id===id);if(t){const j=execution(t);if(j.project!==value){j.project=value;if(value==='个人通用空间'&&!isFinalTask(t)){j.sources=j.sources.filter(x=>x.route!=='decision'&&!x.route.startsWith('doc/'));j.preferenceSnapshot=j.preferenceSnapshot?.filter(p=>p.startsWith('个人偏好'))}if(!isFinalTask(t))invalidateCandidate(t);t.log.push('用户纠正项目归属：'+value)}}break}
    case 'new-pref':s.prefs.push('个人偏好：'+value);break;
    case 'correct-pref':{const old=s.prefs[+id];if(old)s.prefs[+id]=(old.startsWith('本项目偏好')?'本项目偏好':'个人偏好')+'：'+value;break}
  }
  closeModal();render();
});