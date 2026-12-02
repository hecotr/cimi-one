function views(page,id){switch(page){
case 'projects':return box('我的项目',row('project','project','Cimi One 产品评审','11 月 27 日　产品与交互评审',pill(s.focusEnded?'已结束':'进行中','blue')));
case 'project':return project();
case 'tasks':return allTasks(id);
case 'task':return taskDetail(id);
case 'assets':return box('任务交付',workAssets()||empty('新的 Worker 交付会在此归集。'))+box('项目产物',row('doc','doc','Cimi One 产品蓝图',current()?'当前有效版本 V'+current().n:'工作草稿')+row('other','doc','接口协作方案','项目关联文档'));
case 'doc':return assetPage(id);
case 'other':return box('接口协作方案',`<p>${esc(s.other)}</p><div class="actions">${a('edit-other','提出修订','btn','edit')}${s.detected?href('source','查看已发现变化','btn'):''}</div>`)+box('修订记录',s.otherHistory.length?s.otherHistory.map(x=>`<p>${esc(x)}</p>`).join(''):empty('暂无已验收的修订。'));
case 'watch':return watchPanel();
case 'source':return s.detected?box('接口授权有效期已调整',`<p class="sub">来源：《接口协作方案》，11 月 26 日 09:00 检查记录。</p><div class="diff"><article><b>上次记录</b><p>授权在手动撤销前持续有效。</p></article><article><b>本次记录</b><p>授权新增到期时间；到期后需重新授权。</p></article></div><div class="actions">${analysisAction()}${a('snooze','延后至下一天')}${href('watch','查看关注','btn')}</div>`):box('变化记录',empty('尚未发现符合条件的变化。')+href('watch','返回关注'));
case 'decision':return box('产品命名',s.decision?`<p>${pill('已确认','green')}　适用项目：Cimi One 产品评审</p><h3>产品名定为 Cimi One</h3><blockquote>${esc(s.decisionQuote)}</blockquote>${a('original','查看对话原文','btn','chat')}`:empty('尚未确认命名。')+a('record','确定产品名'));
case 'inbox':return (workInbox()?box('需我授权或处理',workInbox()):'')+box('等待我验收',s.tasks.filter(t=>t.status==='待验收').map(taskRow).join('')||empty('已处理全部验收。'))+box('关注通知',!s.connected&&s.watch==='关注中'?row('resources','plug','检查受阻','恢复来源授权'):s.detected&&s.snooze<=s.day?row('source','bell','关联接口发生变化','查看差异并决定下一步'):empty(s.snooze>s.day?'提醒已延后，仍可从持续关注查看记录。':'当前没有新的变化提醒。'));
case 'memory':return box('记忆目录',memoryDirectory()+editablePreferences())+box('工作偏好',s.prefs.length?s.prefs.map((p,n)=>`<div class="row"><span>${esc(p)}</span>${a('prefremove:'+n,'移除','link')}</div>`).join(''):empty('尚未保存偏好。修订时可选择项目或个人适用范围。'));
case 'agents':return box('Worker Agent',catalog())+box('能力版本',controlVersions());
case 'resources':return box('项目资源',`<div class="row"><div class="identity">${tile('plug')}<div><strong>关联方案知识库</strong><small>接口方案，只读授权</small></div></div>${a('toggle-resource',s.connected?'模拟授权到期':'恢复授权')}</div><p>${pill(s.connected?'已授权':'授权到期',s.connected?'green':'amber')}</p>`)+box('执行设备',`<div class="row"><div class="identity">${tile('device','gray')}<div><strong>个人 VDI</strong><small>本地项目目录，示例节点</small></div></div>${a('toggle-device',s.local?'暂停调度':'恢复调度')}</div>${pill(s.local?'可调度':'已暂停',s.local?'green':'')}`);
default:return '';
}}
function render(){
  for(const t of s.tasks)synchronizeTask(t);
  const [page,id]=route(),chat=page==='home'||page==='worker';
  shell(page);$('main').classList.toggle('chat-page',chat);
  const detailNav='<nav class="detail-nav" aria-label="工作导航">'+panelTabs.map(([k,n,ic])=>a('panel:'+k,n,'tab',ic)).join('')+'</nav>';
  $('main').innerHTML=page==='home'?home():page==='worker'?workerSurface(id):detailNav+header(names[page],href('home','回到主对话','btn','chat'))+'<div class="detail">'+views(page,id)+'</div>';
  document.title=names[page]+' · Cimi One';save();
  const msgs=document.querySelector('.messages');if(msgs)msgs.scrollTop=msgs.scrollHeight;
}
function analysisAction(){const t=s.tasks.find(t=>t.type==='analysis');return t?href('task/'+t.id,'查看分析任务','btn primary'):a('analysis','分析影响','btn primary','agent')}
function say(text,who='agent',route='',act='',label=''){s.msgs.push({text,who,route,act,label});save()}
function record(quote='产品名就定为 Cimi One。'){s.decision=true;s.decisionQuote=quote;s.personal=true;s.focused=true;if(s.watch==='未建立')s.watch='关注中';s.watchDay=s.day;say('已记为项目命名决定。讲稿由你准备，我会留意关联方案的变化。','agent','decision');render()}
function intro(){const quote='周五评审是本周重点，讲稿我自己写。产品名就定为 Cimi One，帮我留意关联方案的接口变化。';say(quote,'user');record(quote);go('home')}
function naming(fromChat=false){if(!s.decision){modal('需要明确产品名',`<p>项目还没有确认命名。先记录原话，再将决定作为改名依据。</p><div class="actions">${a('record','确定评审事项与命名','btn primary')}</div>`);return}const existing=s.tasks.find(t=>t.type==='name');if(existing){if(fromChat){say('已找到对应的命名任务，执行者是文档 Worker。','agent','task/'+existing.id,'talk:'+existing.id,'与 Worker 对话');render()}else go('task/'+existing.id);return}const t=makeTask('name','统一蓝图中的产品名','将蓝图名称统一为 Cimi One');version(t,baseText);say('文档 Worker 已统一产品名，候选蓝图 V1 等待验收。','agent','task/'+t.id,'talk:'+t.id,'与 Worker 对话');if(fromChat)render();else go('task/'+t.id);save()}
function overview(){modal('我的工作概况',`<p>周五产品评审　${pill(s.focusEnded?'已结束':s.focused?'进行中':'待安排','blue')}</p><div>${row('watch','eye','持续关注',watchSummary())}${row('tasks','task','已委托任务',s.tasks.length+' 项')}</div><label class="field"><span>本人讲稿进展</span><input id="progress" maxlength="150" value="${esc(s.progress)}"></label><div class="actions">${a('save-progress','保存进展','btn primary')}${a('personal-done',s.personalDone?'重新打开讲稿事项':'完成讲稿事项')}${a('end-focus',s.focusEnded?'重新关注本周重点':'结束本周重点')}</div>`)}
function siteMap(){const groups=[['开始工作',[['home','工作台与主对话'],['projects','项目列表'],['project','评审项目']]],['继续交付',[['tasks','任务看板'],['assets','工作资产'],['doc','蓝图与版本'],['inbox','待办与通知']]],['持续跟进',[['watch','持续关注'],['source','变化来源'],['decision','命名决定']]],['管理工作空间',[['memory','知识与记忆'],['agents','Agent 与能力'],['resources','资源与设备']]]];modal('工作空间页面关系',groups.map(([label,links])=>`<section class="mapRow"><h3>${esc(label)}</h3>${links.map(([r,n])=>href(r,n,'chip')).join('')}</section>`).join('')+a('story','返回评审周场景','link'))}
function storyActions(){
 if(s.day===0)return !s.decision?a('record','记录周一的安排','btn'):a('name','统一蓝图命名','btn');
 if(s.day===1)return href('doc','打开产品蓝图','btn')+a('clarify','补充修改意见','btn');
 if(s.day===3)return href('watch','查看接口关注','btn');
 return a('overview','查看工作概况','btn');
}
function storyDialog(){modal('评审周场景回放',`<div class="steps">${days.map((d,n)=>`<div class="step"><time>${d}</time><div>${n===s.day?pill('当前','blue')+' ':''}${story[n]}</div></div>`).join('')}</div><p class="sub">推进日期会保留你的操作。重新回放将从周一的空白工作台开始。</p><div class="actions">${s.day<4?a('advance','进入'+days[s.day+1],'btn primary','calendar'):''}${storyActions()}${a('reset?','从周一重新回放')}${a('map','页面关系','link')}</div>`)}
function checkWatch(){if(s.connected&&s.watch==='关注中'){s.watchDay=s.day;if(s.day>=3)s.detected=true}}
function revisionForm(n){const v=s.versions.find(v=>v.n===Number(n));if(!v)return;let picked=window.getSelection()?.toString().trim()||'';if(!picked||!document.getElementById('passage')?.contains(window.getSelection()?.anchorNode))picked='';modal('修订产品蓝图',`<p>${pill('V'+v.n,'blue')}　Cimi One 产品评审</p><label class="field"><span>修改位置</span><input id="selection" value="${esc(picked||'主动工作')}"></label><label class="field"><span>修改意见</span><textarea id="request" rows="3">${DEFAULT_REVIEW}</textarea></label><label class="field"><span>要求的适用范围</span><select id="scope">${scope.map(x=>`<option>${x}</option>`).join('')}</select></label>${current()&&current().n>v.n?`<p class="sub">当前已验收稿为 V${current().n}，提交后将基于所选旧版 V${v.n} 修订。</p>`:''}<div class="actions">${a('submit-revision:'+n,'提交修改要求','btn primary')}</div>`)}
function modifiedText(old,request){if(/表格/.test(request)){return tableText+(/授权|到期/.test(request)?'\n授权到期｜标记检查受阻并提示重新授权':'')}if(/授权|到期/.test(request)){const line=old.startsWith('检查结果｜')?'授权到期｜标记检查受阻，显示最后成功检查时间并提示重新授权':'授权到期时，显示最后成功检查时间，并提示重新授权。';return old.includes(line)?old:old+'\n'+line}return old+'\n本次修订说明：'+request}
function submitRevision(v,request,position,level,fromChat=false){if(!request.trim()){note('请填写修改意见');return}const prior=s.tasks.find(t=>t.id===v.task);const open=draft();let t;
if(prior&&prior.status!=='已完成'&&prior.status!=='已取消'){t=prior}
else if(open&&open.base===v.n){t=s.tasks.find(x=>x.id===open.task)}
else{t=makeTask('revision','修订主动工作章节',request)}
const prev=s.versions.filter(x=>x.task===t.id&&x.status==='待验收').at(-1);
if(prev)prev.status='已替代';t.request=request;t.status='待验收';t.log.push('收到修改要求：'+request);
const item=version(t,modifiedText(prev?.text||v.text,request),position,level);item.base=prev?.n||v.n;
if(level!=='仅本次'&&!s.prefs.includes(level+'：'+request))s.prefs.push(level+'：'+request);
say(`修改对象：产品蓝图 V${v.n}，${position}。范围：${level}。候选稿 V${item.n} 已由文档 Worker 提交。`,'agent','doc/'+item.n,'talk:'+t.id,'与 Worker 对话');save();if(fromChat)render();else go('doc/'+item.n)}
function compare(n){const v=s.versions.find(v=>v.n===Number(n));if(!v)return;const p=s.versions.find(x=>x.n===v.base);modal('比较与验收',`<p class="sub">修改位置：${esc(v.selection)}　适用范围：${esc(v.level)}</p><div class="diff"><article><strong>${p?'依据版本 V'+p.n:'命名修改前'}</strong><p>${esc(p?p.text:'产品名称待统一。')}</p></article><article><strong>候选稿 V${v.n}</strong><p>${esc(v.text)}</p></article></div><p class="sub">本次交付：Cimi One 产品蓝图 V${v.n}</p><div class="actions">${v.status==='待验收'?a('accept:'+v.task,'验收通过','btn primary','ok')+a('return:'+v.task,'退回修改'):pill(v.status)}</div>`)}
function accept(id){const t=s.tasks.find(t=>t.id===id);if(!t||t.status!=='待验收')return;const v=s.versions.findLast(v=>v.task===id&&v.status==='待验收');if(v){const c=current();if(c&&c.n>v.n){note('已有更新的验收版本，请重新修订');return}v.status='已验收'}if(t.type==='other'){s.other=t.result;s.otherHistory.push(t.request)}t.status='已完成';const delivered=execution(t).outputs.at(-1);if(delivered)delivered.status='已验收';t.log.push('用户验收通过');say('已验收：'+t.title,'agent',v?'doc/'+v.n:'task/'+id);save();go(v?'doc/'+v.n:'task/'+id);note('验收已同步到项目、任务和待办')}
function clarify(){const pending=s.selection||'补上授权到期的情况';modal('这次修改哪份方案？',`<p class="sub">修改意见：${esc(pending)}。范围：仅本次。</p>${a('choose-blue','Cimi One 产品蓝图','btn','doc')} ${a('choose-other','接口协作方案','btn','doc')}`)}
function otherEdit(request){let t=s.tasks.find(t=>t.type==='other'&&t.status!=='已完成');if(!t)t=makeTask('other','修订接口协作方案',request,'接口协作方案');t.status='待验收';t.request=request;t.result=s.other+'\n'+(/授权/.test(request)?'授权到期后，暂停依赖该资源的检查，提示重新授权。':request);say('已为接口协作方案生成候选稿，等待验收。','agent','task/'+t.id);save();go('task/'+t.id)}
function searchDialog(){modal('查找工作内容',`<label class="field"><span>项目、任务、产物或决定</span><input id="query" placeholder="输入关键词" autocomplete="off"></label><div id="results"></div>`);searchResults('');$('query').focus()}
function searchResults(q){const list=[['project','project','Cimi One 产品评审','项目'],['doc','doc','Cimi One 产品蓝图','产物'],['other','doc','接口协作方案','资产'],['watch','eye','关联方案接口','持续关注'],...(s.decision?[['decision','flag','产品名定为 Cimi One','项目决定']]:[]),...s.tasks.map(t=>['task/'+t.id,'task',t.title,t.status])];$('results').innerHTML=list.filter(x=>x.slice(2).join(' ').toLowerCase().includes(q.trim().toLowerCase())).map(x=>row(...x)).join('')||empty('没有匹配的工作内容。')}
function send(){const input=$('chat');const txt=input?.value.trim();if(!txt)return;input.value='';s.chatDraft='';say(txt,'user');
if(/工作概况|本周重点是什么|今天.*(要做什么|要做哪些)/.test(txt)){say((s.focused&&!s.focusEnded?'本周重点是周五产品评审。':'当前没有进行中的重点。')+(s.personal?'讲稿进展：'+s.progress+'。':'')+'待验收任务 '+s.tasks.filter(t=>t.status==='待验收').length+' 项。','agent','','overview','查看工作概况')}
else if(/可以考虑|候选名/.test(txt)){say('已保留为命名候选，当前项目决定仍以明确确认的原话为准。')}
else if(/(定为|确定为|就叫|统一叫).*Cimi One/i.test(txt)){s.decision=true;s.decisionQuote=txt;if(/讲稿/.test(txt))s.personal=true;if(/重点/.test(txt))s.focused=true;if(/关注|留意/.test(txt)){s.watch='关注中';checkWatch()}say('已记录明确的命名决定。','agent','decision')}
else if(/统一.*(名|蓝图)|蓝图.*改名/.test(txt)){naming(true);return}
else if(/授权到期|那个方案|刚才的意见/.test(txt)){s.selection=txt;say('有两份可能的方案，请选择修改对象。','agent','','clarify');render();clarify();return}
else if(/(分析.*影响|影响分析)/.test(txt)&&s.detected){handle('analysis');return}
else if(/(每天|每周|定时).*(报告|日报|周报|整理|生成)/.test(txt)){const rule={id:String((s.schedules||[]).length+1),title:txt,active:true,period:/每周/.test(txt)?'weekly':'daily',last:-1};(s.schedules??=[]).push(rule);say('已建立定时委托。','agent','','panel:rules','查看规则')}
else if(/关注|留意/.test(txt)){s.watch='关注中';checkWatch();say('已开始关注评审项目的关联方案接口。','agent','watch')}
else if(/(帮我|请|给我|输出|生成|执行|撰写|制作|调研|研究|对比|分析|检查|查询|整理|写一|写个|总结|起草|发送|发给|发布|委托)/.test(txt)&&!(/^(什么|如何|怎么|我们是否)|[吗么][？?]?$/.test(txt))&&!(/蓝图.*(修订|修改)|修改蓝图/.test(txt))){delegate(txt)}
else if(/改|修订|表格/.test(txt)&&(draft()||current())){submitRevision(draft()||current(),txt,'主动工作',/这个项目|本项目/.test(txt)?scope[1]:/个人偏好/.test(txt)?scope[2]:scope[0],true);return}
else if(/讲稿|我自己/.test(txt)){s.personal=true;s.progress=txt;say('已更新本人事项，工作概况已同步。','agent','project')}
else{say('这条讨论已保留。你可以继续明确交付目标，例如「帮我调研多 Agent 协作，写一份评审简报」。','agent','','context','查看当前上下文')}
render()}
function handle(action){const [key,id]=action.split(':');if(genericCommand(key,id))return;const task=()=>s.tasks.find(x=>x.id===id);
switch(key){

case 'board':showWorkPanel();return;
case 'panel':selectPanel(id);return;
case 'plan-task':planTask();return;
case 'begin-plan':{const t=task();if(t?.type==='planned'&&t.status==='未开始'){t.status='进行中';t.log.push('已开始执行')}break}
case 'deliver-plan':submitPlannedTask(id);return;
case 'close':closeModal();return;
case 'story':storyDialog();return;
case 'map':siteMap();return;
case 'advance':s.day=Math.min(4,s.day+1);checkWatch();for(const rule of s.schedules||[])if(rule.period==='daily'||s.day===4)triggerRule(rule);go('home');note(`已进入${days[s.day]}`);break;
case 'reset?':modal('重新回放评审周',`<p>当前浏览器中的原型操作将被清空，回到周一上午。</p><div class="actions">${a('reset','确认重新回放','btn primary')}${a('close','保留当前进度')}</div>`);return;
case 'reset':s=fresh(false);go('home');break;
case 'record':intro();return;
case 'name':naming();return;
case 'context':modal('当前工作上下文',row('project','project','Cimi One 产品评审','当前项目')+row('doc','doc','Cimi One 产品蓝图',current()?'有效版本 V'+current().n:'待统一命名')+(s.decision?row('decision','flag','产品名定为 Cimi One','已确认决定'):'')+row('memory','book','适用偏好',s.prefs.length+' 条已保存'));return;
case 'overview':overview();return;
case 'save-progress':if(!$('progress').value.trim()){note('请输入进展');return}s.progress=$('progress').value.trim();s.personal=true;break;
case 'personal-done':s.personal=true;s.personalDone=!s.personalDone;s.progress=s.personalDone?'评审讲稿已完成':'已重新打开';break;
case 'end-focus':s.focused=true;s.focusEnded=!s.focusEnded;break;
case 'original':modal('命名决定的来源',`<small>主对话　用户原话</small><blockquote>${esc(s.decisionQuote)}</blockquote>${href('project','查看所属项目')}`);return;
case 'search':searchDialog();return;
case 'send':send();return;
case 'revise':revisionForm(id);return;
case 'submit-revision':{const v=s.versions.find(x=>x.n===Number(id));if(v)submitRevision(v,$('request').value.trim(),$('selection').value.trim()||'全文',$('scope').value);return}
case 'compare':compare(id);return;
case 'accept':accept(id);return;
case 'return':modal('退回修改',`<label class="field"><span>需要调整的地方</span><textarea id="feedback" rows="3" placeholder="例如：补充授权到期的处理方式"></textarea></label>${a('feedback:'+id,'提交反馈','btn primary')}`);return;
case 'feedback':{const msg=$('feedback').value.trim();if(!msg){note('请填写反馈');return}const t=task();if(!t||t.status!=='待验收')return;t.notes.push(msg);execution(t).due=Date.now()+45000;const out=execution(t).outputs.at(-1);if(out)out.status='已退回';t.status='进行中';t.log.push('用户退回：'+msg);const v=s.versions.findLast(v=>v.task===id&&v.status==='待验收');if(v)v.status='已退回';go('task/'+id);break}
case 'resubmit':{const t=task();if(!t||t.status!=='进行中')return;const v=s.versions.findLast(v=>v.task===id);const msg=t.notes.at(-1)||t.request;if(v){submitRevision(v,msg,v.selection,v.level);return}t.result=(t.result||'')+'\n修订说明：'+msg;t.status='待验收';t.log.push('已根据反馈提交修订稿');break}
case 'clarify':clarify();return;
case 'choose-blue':{const v=draft()||current();if(!v){closeModal();naming();return}const instruction=s.selection||'补上授权到期的情况';s.selection=null;submitRevision(v,instruction,'主动工作','仅本次');return}
case 'choose-other':{const instruction=s.selection||'补上授权到期的情况';s.selection=null;otherEdit(instruction);return}
case 'edit-other':modal('修订接口协作方案',`<label class="field"><span>修改意见</span><textarea id="other-request">补上授权到期的情况</textarea></label>${a('submit-other','提交修改要求','btn primary')}`);return;
case 'submit-other':{const req=$('other-request').value.trim();if(req)otherEdit(req);else note('请填写修改意见');return}
case 'watch-start':s.watch='关注中';checkWatch();break;
case 'watch-pause':s.watch='已暂停';break;
case 'watch-end':s.watch='已结束';break;
case 'toggle-resource':s.connected=!s.connected;checkWatch();break;
case 'toggle-device':s.local=!s.local;break;
case 'toggle-agent':s.agent=!s.agent;break;
case 'analysis':{const existing=s.tasks.find(t=>t.type==='analysis');if(existing){go('task/'+existing.id);return}if(!s.detected)return;if(!s.connected||!s.agent){modal('分析暂时受阻',`<p>${!s.connected?'来源授权已到期。':'分析 Agent 已停用。'}</p><div class="actions">${href(!s.connected?'resources':'agents',!s.connected?'恢复资源授权':'启用分析 Agent','btn primary')}</div>`);return}const t=makeTask('analysis','分析接口授权变化的影响','依据接口差异及项目蓝图分析影响','关联方案接口');const v=current();t.result=`接口新增授权到期时间。${v?'参照蓝图 V'+v.n+'，':'蓝图尚未验收，当前分析仅依据接口方案。'}关注页应显示最后成功检查时间，恢复授权后继续检查。`;t.log.push('依据：11 月 26 日接口变更记录');say('已生成接口变化影响分析，等待验收。','agent','task/'+t.id);go('task/'+t.id);break}
case 'snooze':s.snooze=s.day+1;note('此提醒已延后');break;
case 'prefremove':s.prefs.splice(Number(id),1);break;
default:return}
closeModal();render()}
document.addEventListener('click',e=>{const btn=e.target.closest('[data-action]');if(btn){handle(btn.dataset.action);return}const link=e.target.closest('a[href^="#"]');if(link)closeModal();if(e.target===$('dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()}});
document.addEventListener('input',e=>{if(e.target.id==='query')searchResults(e.target.value);if(e.target.id==='chat'){s.chatDraft=e.target.value;save()}});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&e.target.id==='chat'){e.preventDefault();send()}});
window.addEventListener('hashchange',()=>{closeModal();render();window.scrollTo(0,0)});
render();