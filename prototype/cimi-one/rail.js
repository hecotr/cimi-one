'use strict';
const panelTabs = [
  ['tasks','任务','task'], ['memory','记忆','book'],
  ['projects','项目','project'], ['agents','Worker','agent'], ['assets','资产','doc'], ['inbox','待办','bell'],
  ['overview','概况','flag'], ['watch','关注','eye'], ['rules','定时','calendar'], ['insights','洞察','list'], ['skills','能力','book'], ['resources','资源与设备','device']
];
function panelKey(){
  return panelTabs.some(([key])=>key===s.panelTab) ? s.panelTab : 'tasks';
}
function kanban(){
  const statuses = ['未开始','进行中','待验收','已完成'];
  for(const task of s.tasks) if(!statuses.includes(task.status)) statuses.push(task.status);
  const columns=statuses.map((status,index)=>{
    const tasks=s.tasks.filter(task=>task.status===status).slice().reverse();
    const cards=tasks.map(task=>`<article class="kanban-card"><a href="#task/${esc(task.id)}">
      <strong>${esc(task.title)}</strong><small>${i('doc')}${esc(task.target)}</small></a>${href(workerUrl(task,execution(task).team[0]),worker(execution(task).team[0]).name,'card-worker','chat')}
    </article>`).join('');
    return `<section class="kanban-lane lane-${index}" aria-label="${esc(status)}">
      <h3><span>${esc(status)}</span><span class="lane-count">${tasks.length}</span></h3>
      ${cards||'<p class="lane-empty">暂无任务</p>'}
    </section>`;
  });
  return `<div class="kanban-scroll" tabindex="0" aria-label="按状态分列的任务看板，可横向滚动"><div class="kanban-grid">${columns.join('')}</div></div>`;
}
function disclosure(key,label,body,initial=false,kind='folder'){
  const open=s.panelBranches?.[key]??initial;
  return `<details class="rail-disclosure ${kind}" data-branch="${esc(key)}" ${open?'open':''}>
    <summary>${i(kind==='file'?'doc':'project')}<span>${esc(label)}</span></summary>
    <div class="branch-body">${body}</div></details>`;
}
function preferencesByScope(personal) {
  const leaves=s.prefs.filter(text=>text.startsWith('个人偏好：')===personal).map((text,idx)=>{
    const value=text.replace(/^(个人偏好|本项目偏好)：/,'');
    const source=s.versions.find(v=>v.level===(personal?'个人偏好':'本项目偏好')&&v.request===value);
    return disclosure('pref-'+personal+'-'+idx,value,`<p>${esc(personal?'适用所有项目':'适用 Cimi One 产品评审')}</p>${source?href('doc/'+source.n,'查看修订来源','link'):''}`,false,'file');
  });
  return leaves.join('')||empty('暂无已保存的偏好。');
}
function memoryDirectory(){
  const decision=s.decision?disclosure('decision-name','产品命名',`<p>正式产品名为 <b>Cimi One</b>。</p><small>来源：项目决定</small><blockquote>${esc(s.decisionQuote)}</blockquote>${href('decision','查看决定','link')}`,false,'file'):empty('暂无已确认决定。');
  const goal=s.focused?disclosure('review-goal','周五产品评审',
    '<p>本周工作重点是准备周五的产品评审。</p>'+pill(s.focusEnded?'已结束':'有效',s.focusEnded?'':'blue')+' '+a('overview','查看工作概况','link'),false,'file'):empty('暂无已确认目标。');
  const personal=disclosure('personal','个人记忆',disclosure('goals','阶段目标',goal,true)+disclosure('personal-prefs','工作偏好',preferencesByScope(true)),true);
  const deliveries=s.tasks.filter(task=>task.status==='已完成').map(task=>
    disclosure('delivery-'+task.id,task.title,'<p>本次交付已经用户验收。</p>'+href('task/'+task.id,'查看来源任务','link'),false,'file')
  ).join('')||empty('暂无已验收的工作记录。');
  const project=disclosure('projects-root','项目记忆',
    disclosure('project-cimi','Cimi One 产品评审',
      disclosure('decisions','项目决定',decision,true)+disclosure('deliveries','交付记录',deliveries)+disclosure('project-prefs','项目偏好',preferencesByScope(false)),true),true);
  return `<div class="memory-tree">${personal}${project}</div>`;
}
function projectContents(){
  const projectTasks=s.tasks.filter(t=>execution(t).project==='Cimi One 产品评审');
  const assetRows=row('doc','doc','Cimi One 产品蓝图',current()?'当前有效版本 V'+current().n:'待统一命名')+row('other','doc','接口协作方案','关联文档');
  return `<div class="project-summary"><span>${i('calendar')} 11 月 27 日评审</span>${pill(s.focusEnded?'已结束':'进行中',s.focusEnded?'':'blue')}</div>
    ${disclosure('project-tasks','关联任务（'+projectTasks.length+'）',projectTasks.slice().reverse().map(taskRow).join('')||empty('暂无关联任务。'),true)}
    ${disclosure('project-assets','工作资产（2）',assetRows,true)}
    ${disclosure('project-decisions','项目决定',s.decision?row('decision','flag','产品名定为 Cimi One','来自主对话'):empty('暂无已确认决定。'))}
    ${href('project','进入项目空间','link')}`;
}
function railPanel(prefix){
  const selected=panelKey();
  const menu=panelTabs.map(([key,label,icon])=>`<button type="button" role="tab" aria-selected="${key===selected}" tabindex="${key===selected?0:-1}" id="${prefix}-tab-${key}" aria-controls="${prefix}-pane" data-action="panel:${key}">${i(icon)}${label}</button>`).join('');
  let title,content,action='';
  const extra=expandedPanel(selected);
  if(extra){[title,content]=extra;}else switch(selected){
    case 'memory':
      title='记忆目录';content=memoryDirectory()+editablePreferences();action=href('memory','管理记忆','link');break;
    case 'projects':
      title='我的项目';content=disclosure('project-overview','Cimi One 产品评审',projectContents(),true);action=href('projects','全部项目','link');break;
    case 'watch':
      title='持续关注';content=row('watch','eye','关联方案接口',watchSummary())+(s.detected?row('source','diff','接口变化记录','查看差异和分析任务'):'');action=href('watch','管理关注','link');break;
    default:
      title='任务看板';content=kanban();action=a('plan-task','新建任务','btn','task');break;
  }
  return `<div class="rail-tabs" role="tablist" aria-label="工作面板">${menu}</div>
    <section class="rail-pane" id="${prefix}-pane" role="tabpanel" aria-labelledby="${prefix}-tab-${selected}">
      <div class="rail-title"><h2>${title}</h2>${action}</div>${content}</section>`;
}
function showWorkPanel(){
  modal('工作面板',`<div data-panel-host="mobile">${railPanel('mobile')}</div>`);
  $('dialog').classList.add('right-drawer','work-panel-drawer');
}
function selectPanel(key){
  if(!panelTabs.some(([tab])=>tab===key))return;
  if(!['home','worker'].includes(route()[0])){s.panelTab=key;save();go('home');return}
  s.panelTab=key;save();
  for(const host of document.querySelectorAll('[data-panel-host]')) {
    host.innerHTML=railPanel(host.dataset.panelHost);
    if(host.getClientRects().length)host.querySelector('[aria-selected="true"]').focus();
  }
}
function planTask(){
  modal('新建任务',`<form id="plan-task-form"><label class="field"><span>任务名称</span><input name="title" maxlength="100" required placeholder="例如：整理周五评审议程"></label>
    <label class="field"><span>预期交付</span><textarea name="request" rows="3" maxlength="600" placeholder="写下希望交付的内容"></textarea></label>
    <p class="sub">归入 Cimi One 产品评审，创建后进入「未开始」。</p><button class="btn primary" type="submit">创建任务</button></form>`);
  document.querySelector('[name="title"]').focus();
}
function submitPlannedTask(id){
  const task=s.tasks.find(t=>t.id===id);
  if(!task||task.type!=='planned'||task.status!=='进行中')return;
  modal('提交候选成果',`<form id="deliver-task-form" data-id="${esc(id)}"><label class="field"><span>交付内容</span><textarea name="result" rows="5" required>${esc(task.result||'')}</textarea></label><button type="submit" class="btn primary">提交验收</button></form>`);
}
document.addEventListener('submit',event=>{
  const form=event.target;
  if(!['plan-task-form','deliver-task-form'].includes(form.id))return;
  event.preventDefault();
  if(form.id==='plan-task-form'){
    const title=form.elements.title.value.trim();
    if(!title){form.elements.title.focus();return;}
    const task=makeTask('planned',title,form.elements.request.value.trim()||title,'Cimi One 产品评审');
    task.status='未开始';task.log=['已创建任务，等待开始'];s.panelTab='tasks';save();
    closeModal();render();
    if(route()[0]==='home'&&matchMedia('(max-width:730px)').matches)showWorkPanel();
    note('任务已加入「未开始」');
  }else{
    const result=form.elements.result.value.trim(),task=s.tasks.find(t=>t.id===form.dataset.id);
    if(!result||!task||task.status!=='进行中')return;
    task.result=result;task.status='待验收';task.log.push('已提交候选成果');closeModal();render();
  }
});
document.addEventListener('toggle',event=>{
  const branch=event.target;
  if(!branch.matches?.('details[data-branch]')||!branch.isConnected)return;
  s.panelBranches??={};s.panelBranches[branch.dataset.branch]=branch.open;save();
},true);
document.addEventListener('keydown',event=>{
  const tab=event.target.closest?.('.rail-tabs [role="tab"]');
  if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();
  const index=panelTabs.findIndex(([key])=>key===panelKey());
  const last=panelTabs.length-1;
  const next=event.key==='Home'?0:event.key==='End'?last:(index+(event.key==='ArrowRight'?1:-1)+panelTabs.length)%panelTabs.length;
  selectPanel(panelTabs[next][0]);
});