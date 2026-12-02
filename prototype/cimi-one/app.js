'use strict';
const $=id=>document.getElementById(id);
const iconMap={home:'e80f',project:'e8b7',task:'e9d5',doc:'e8a5',watch:'e890',mind:'e82d',agent:'e943',plug:'e839',menu:'e700',search:'e721',calendar:'e787',clock:'e823',arrow:'e72a',chev:'e76c',ok:'e73e',edit:'e70f',bell:'e7f4',chat:'e8f2',close:'e711',flag:'e7c1',play:'e768',back:'e72b',person:'e77b',send:'e724',link:'e71b',history:'e81c',list:'e8fd',eye:'e7b3',device:'e770',filter:'e71c',book:'e82d',diff:'e8ab'};
const i=k=>`<span class="ic" aria-hidden="true">&#x${iconMap[k]||iconMap.doc};</span>`;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const a=(action,label,cls='btn',icon='')=>`<button type="button" class="${cls}" data-action="${esc(action)}">${icon?i(icon):''}${esc(label)}</button>`;
const href=(route,label,cls='btn',icon='')=>`<a class="${cls}" href="#${esc(route)}">${icon?i(icon):''}${esc(label)}</a>`;
const pill=(s,t='')=>`<span class="pill ${t}">${esc(s)}</span>`;
const tile=(icon,t='')=>`<span class="tile ${t}">${i(icon)}</span>`;
const row=(route,icon,title,meta,tail='',tone='')=>`<a href="#${esc(route)}" class="row"><span class="identity">${tile(icon,tone)}<span><strong>${esc(title)}</strong><small>${esc(meta)}</small></span></span>${tail||i('chev')}</a>`;
const box=(title,body,more='')=>`<section class="panel"><div class="sectionhead"><h2>${esc(title)}</h2>${more}</div>${body}</section>`;
const empty=t=>`<p class="empty">${esc(t)}</p>`;
const tabs=(pairs,active)=>`<nav class="tabs">${pairs.map(([r,n])=>href(r,n,'tab '+(active===r?'on':''))).join('')}</nav>`;
const names={home:'主对话',worker:'Worker 对话',projects:'项目',project:'Cimi One 产品评审',tasks:'任务',task:'任务空间',assets:'工作资产',doc:'产品蓝图',watch:'持续关注',inbox:'待办与通知',memory:'知识与记忆',agents:'Agent 与能力',resources:'资源与设备',source:'来源对照',decision:'命名决定',other:'接口协作方案'};
const days=['周一','周二','周三','周四','周五'];
const story=['确定产品名、建立本人事项与关注，再委托统一蓝图命名。','从蓝图提出局部修订，比较版本并验收。','更新讲稿进展，检查持续关注的覆盖情况。','查看接口变更来源，委托 Agent 分析影响。','完成本人讲稿，结束本周重点，保留后续关注。'];
const scope=['仅本次','本项目偏好','个人偏好'];
const baseText='Cimi One 跟踪已授权来源的变化。用户可查看提醒，决定是否委托 Agent 分析影响。';
const tableText='检查结果｜用户可见的变化\n无变化｜更新最近成功检查时间\n发现变化｜展示前后差异，可委托影响分析';
const schemaKey='cimi-one-prototype-1.0';
function fresh(tuesday=true){return {day:tuesday?1:0,decision:tuesday,decisionQuote:tuesday?'产品名就定为 Cimi One。':'',focused:tuesday,focusEnded:false,personal:tuesday,personalDone:false,progress:'待整理讲稿结构',watch:tuesday?'关注中':'未建立',watchDay:tuesday?1:0,detected:false,snooze:-1,connected:true,local:true,agent:true,prefs:[],msgs:[],tasks:[],versions:[],next:1,other:'方案关注调用范围及接口授权。',otherHistory:[],selection:null};}
let s=fresh();const DEFAULT_REVIEW='请用表格说明提醒如何转成任务';
function makeTask(type,title,request,target='Cimi One 产品蓝图'){const t={id:String(s.next++),type,title,request,target,status:'待验收',day:s.day,round:1,log:['已接收委托','已准备项目上下文','已生成候选成果'],notes:[]};s.tasks.push(t);return t}
function current(){return s.versions.filter(v=>v.status==='已验收').at(-1)}
function version(t,text,selection='全文',level='仅本次'){const v={n:(s.versions.at(-1)?.n||0)+1,task:t.id,base:current()?.n||0,text,selection,level,request:t.request,status:'待验收'};s.versions.push(v);return v}
function seed(){const n=makeTask('name','统一蓝图中的产品名','将蓝图名称统一为 Cimi One');version(n,baseText);n.status='已完成';s.versions[0].status='已验收';const t=makeTask('revision','修订主动工作章节',DEFAULT_REVIEW);version(t,tableText,'主动工作');}
try{const saved=localStorage.getItem(schemaKey);if(saved){s=JSON.parse(saved);if(!Array.isArray(s.versions)||!Array.isArray(s.tasks)||!Array.isArray(s.msgs))throw Error()}else{seed()}}catch{s=fresh();seed()}
function save(){try{localStorage.setItem(schemaKey,JSON.stringify(s))}catch{}}
function route(){const [page='home',id='']=location.hash.slice(1).split('/');return [Object.hasOwn(names,page)?page:'home',id]}
function go(r){closeModal();if(location.hash==='#'+r)render();else location.hash=r}
function note(msg){$('toast').textContent=msg;clearTimeout(note.timer);note.timer=setTimeout(()=>$('toast').textContent='',2800)}
function modal(title,html){$('dialog').classList.remove('right-drawer','work-panel-drawer');$('dialogBody').innerHTML=`<button class="ib close" data-action="close" aria-label="关闭">${i('close')}</button><h2 id="dialog-title">${esc(title)}</h2>${html}`;if(!$('dialog').open)$('dialog').showModal()}
function closeModal(){if($('dialog').open)$('dialog').close()}
function taskRow(t){return row('task/'+t.id,t.type==='analysis'?'watch':'task',t.title,t.target,pill(t.status,t.status==='待验收'?'amber':t.status==='已完成'?'green':'blue'))}
function draft(){return s.versions.filter(v=>v.status==='待验收').at(-1)}
function header(title,extra=''){return `<div class="head"><div><div class="date">${i('calendar')} 2026 年 11 月 ${23+s.day} 日 &nbsp; ${days[s.day]}</div><h1>${esc(title)}</h1></div>${extra}</div>`}
function shell(page) {
  const breadcrumb = page === 'home' ? '' : `<span class="crumb">${i('chev')}${esc(names[page])}</span>`;
  $('topbar').innerHTML = `<div class="identity"><a href="#home" class="wordmark"><span class="brandMark" aria-hidden="true"></span>Cimi One</a>${breadcrumb}</div>
    <div class="tools">${a('search','查找','btn','search')}${a('story','场景回放','btn','play')}</div>`;
}
function watchSummary(){return s.watch==='未建立'?'尚未建立关注':s.watch!=='关注中'?s.watch:!s.connected?'检查受阻，来源授权已到期':s.detected?'已发现接口变化':`${days[s.watchDay]} 09:00 已检查，无变化`;}
function messages(){return s.msgs.map(m=>`<div class="message ${m.who}">${esc(m.text)}${m.route?' '+href(m.route,'打开','link'):''}${m.act?' '+a(m.act,m.label||'选择对象','link'):''}</div>`).join('')}
function home(){
  const chatting=s.msgs.length>0;
  const transcript=chatting
    ? `<div class="messages" role="log" aria-label="主对话记录">${messages()}</div>`
    : `<div class="welcome"><span class="brandMark" aria-hidden="true"></span><h1>想一起推进什么工作？</h1>${a('try-delegate','试试：调研并撰写评审简报','chip','agent')}</div>`;
  return `<div class="workbench"><section class="chat-surface ${chatting?'has-messages':'is-empty'}" aria-label="主对话">
    <div class="chat-column">${transcript}
      <div class="compose"><textarea id="chat" rows="2" aria-label="对 Cimi One 说" placeholder="给 Cimi One 发消息…">${esc(s.chatDraft||'')}</textarea>
        <div class="composefoot"><small>Ctrl + Enter 发送</small><button class="ib send" aria-label="发送消息" data-action="send">${i('send')}</button></div>
      </div>
    </div></section>
    <aside class="task-rail" data-panel-host="desktop" aria-label="工作面板">${railPanel('desktop')}</aside></div>`;
}
function watchPanel(){return `${box('关联方案接口',`<div class="itemHead"><p>跟踪《接口协作方案》的字段与授权变化。</p>${pill(s.watch,s.watch==='关注中'?'green':'')}</div><div class="step"><strong>最近成功检查</strong><span>${s.watch==='未建立'?'尚无记录':'11 月 '+(23+s.watchDay)+' 日 09:00'}</span></div><div class="step"><strong>检查结果</strong><span>${esc(watchSummary())}</span></div>${s.detected?row('source','diff','接口授权有效期已调整','查看前后差异及分析进度'):''}<div class="actions">${s.watch==='未建立'||s.watch==='已结束'?a('watch-start','建立关注','btn primary','eye'):s.watch==='已暂停'?a('watch-start','恢复关注','btn primary','play'):a('watch-pause','暂停关注')}${s.watch!=='未建立'&&s.watch!=='已结束'?a('watch-end','结束关注'):''}${href('resources','查看来源授权','btn','plug')}</div>`)}`}
function allTasks(id){if(!id)return box('任务看板',kanban(),a('plan-task','新建任务','btn','task'));const filters=[['tasks','全部'],['tasks/review','待验收'],['tasks/done','已完成']];const ts=s.tasks.filter(t=>!id||(id==='review'?t.status==='待验收':t.status==='已完成')).slice().reverse();return tabs(filters,'tasks'+(id?'/'+id:''))+box('任务列表',ts.map(taskRow).join('')||empty('此状态下没有任务。'))}
function project(){return box('评审安排',`<p>11 月 27 日评审个人工作空间的产品蓝图，讲稿由我负责。</p><div class="actions">${a('overview','管理本人事项','btn','person')}${href('watch','查看关联关注','btn','eye')}</div>`)+box('项目资产',row('doc','doc','Cimi One 产品蓝图',current()?'当前有效版本 V'+current().n:'待统一命名')+row('other','doc','接口协作方案','关注来源'))+box('项目决定',s.decision?row('decision','flag','产品名定为 Cimi One','来自主对话，可回看原话'):a('record','从主对话确定命名','btn'))+box('关联任务',s.tasks.filter(t=>execution(t).project==='Cimi One 产品评审').slice().reverse().map(taskRow).join('')||empty('暂时没有执行任务。'))}
function passage(text){
 const lines=text.split('\n');
 if(!lines[0].includes('｜'))return esc(text);
 const cells=line=>line.split('｜').map(esc);
 const headers=cells(lines[0]).map(x=>'<th scope="col">'+x+'</th>').join('');
 const rows=lines.slice(1).filter(x=>x.includes('｜')).map(line=>'<tr>'+cells(line).map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('');
 const rest=lines.slice(1).filter(x=>!x.includes('｜')).map(x=>'<p>'+esc(x)+'</p>').join('');
 return '<table class="docTable"><thead><tr>'+headers+'</tr></thead><tbody>'+rows+'</tbody></table>'+rest;
}
function assetPage(id){const wanted=s.versions.find(v=>String(v.n)===id);const v=wanted||current()||draft();if(!v)return box('蓝图草稿',`<p>蓝图等待统一产品命名。</p><div class="actions">${a('name','委托统一命名','btn primary')}</div>`);const t=s.tasks.find(t=>t.id===v.task);const latest=draft();return box('Cimi One 产品蓝图',`<div class="itemHead"><span>${pill('V'+v.n,'blue')} ${pill(v.status,v.status==='已验收'?'green':'amber')}</span>${href('task/'+t.id,'来源任务','link')}</div><article class="doc"><h3>产品定位</h3><p>通过一个入口维护个人工作、委托 Agent 执行任务，并把成果沉淀到项目中。</p><h3>主动工作</h3><div class="passage" id="passage">${passage(v.text)}</div>${v.request&&v.n>1?`<small>修订要求：${esc(v.request)}　范围：${esc(v.level)}</small>`:''}</article><div class="actions">${a('revise:'+v.n,'选段修订','btn','edit')}${v.status==='待验收'?a('compare:'+v.n,'比较与验收','btn primary','diff'):latest?href('doc/'+latest.n,'查看 V'+latest.n+' 候选稿','btn primary'):''}</div>`)+box('版本记录',s.versions.slice().reverse().map(x=>row('doc/'+x.n,'history','V'+x.n+'　'+(x.n===1?'统一产品命名':x.selection),x.request,pill(x.status,x.status==='已验收'?'green':''))).join(''))}
function taskDetail(id){const t=s.tasks.find(x=>x.id===id);if(!t)return empty('任务不存在。')+href('tasks','返回任务');const v=s.versions.filter(v=>v.task===t.id).at(-1);return handoffPanel(t)+box(t.title,`<div class="itemHead"><span>${esc(t.target)}</span>${pill(t.status,t.status==='已完成'?'green':'amber')}</div><p class="sub">${esc(t.request)}</p>${v?row('doc/'+v.n,'doc','产品蓝图 V'+v.n,'查看本次交付与版本'):t.result?`<p class="passage long">${esc(t.result)}</p>`:''}<div class="actions">${t.status==='待验收'?(v?a('compare:'+v.n,'比较与验收','btn primary'):a('accept:'+id,'验收通过','btn primary','ok')):''}${t.status==='待验收'?a('return:'+id,'退回修改','btn'):''}${t.status==='未开始'&&t.type==='planned'?a('begin-plan:'+id,'开始执行','btn primary','play'):''}${t.status==='进行中'&&t.type!=='delegated'?(t.type==='planned'?a('deliver-plan:'+id,'提交候选成果','btn primary'):a('resubmit:'+id,'模拟提交修订稿','btn primary')):''}</div>`)+(execution(t).outputs.length?box('交付历史',execution(t).outputs.slice().reverse().map(x=>`<details><summary>V${x.n}　${esc(x.status)}</summary><p class="long">${esc(x.text)}</p></details>`).join('')):'')+box('执行记录',t.log.map(m=>`<div class="step">${i('ok')}<span>${esc(m)}</span></div>`).join(''))+box('关联依据',(execution(t).project==='Cimi One 产品评审'?row('project','project','Cimi One 产品评审','所属项目'):empty('归属个人通用空间'))+(t.type==='analysis'?row('source','link','接口变化提醒','影响分析来源'):s.decision?row('decision','flag','产品命名决定','来自主对话'):''))}
