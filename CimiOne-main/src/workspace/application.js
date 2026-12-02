import shell from './shell.html?raw';
import iconsUrl from './icons.svg?no-inline';
import './workspace.css';
import './service.css';
import './workbench.css';
import '../design/workspace.css';
import '../design/layouts.css';
import '../design/combined.css';
import { indexWorkerTasks, groupWorkerTasks } from './worker-board.js';
import { navItems, tabSets, seedProjects, seedTasks, assets, decisions, articles, additions, seedPreferences, priorFormats, formatTitle, useTypes, methods as sampleMethods, oldDemo, seedEvents, examples, resources, statuses, lifecycle, groupState } from './seed.js';
import { currentRoute, routeFromHash, workspaceUrl, writeRoute, readWorkspace } from './navigation.js';
import { localFileStore } from './local-files.js';
import { personalActions, workerAssignment } from './personal-work.js';
import { recentWorkerActivity, updateWorkbenchPane } from './workbench.js';
import { stepInterval, initialRun, stageRows, actionEvidence, recordAction } from './execution.js';

export function mountWorkspace(host) {
  host.innerHTML=shell;
  const root=host.querySelector('#cimi-workspace');
  const content=root.querySelector('#cw-content');
  const homeRoute = {screen:'home'};
  const fresh = () => ({changes:{},revisions:{},projects:[],tasks:[],events:[],confirmed:[],messages:[],workerNotes:{},toggles:{},decisions:[],threads:{},taskTalk:{},receipts:{},bases:{},results:{},priorities:{},affiliations:{},prefEdits:{},taskContexts:{},onceFormats:{},prompted:{},knowledgeEdits:{},disputes:{},watches:{},schedules:{},runDocs:{},insightChoices:{},runs:{},personalWorkers:[],hubBindings:{},focusItems:[],resourceAccess:{},taskMaterials:{},agentSettings:{},teamDrafts:{},capVersions:{},capChecks:{},equipmentState:{},addedDevices:[],addedResources:[],nextStep:'列出讲稿提纲',collectedKnowledge:[],clock:0});
  let store = fresh(), route = {...homeRoute}, trail = [], menuOpen = false, chatDraft = '', searchIndex = null;
  root.dataset.dock='queue';
  const compactWorkbench=window.matchMedia('(max-width:960px)');
  const inWorkbench=(view=route)=>view.screen==='home' || (view.screen==='task' && view.ctx==='home');
  const firstUse=new URLSearchParams(location.search).get('scenario')==='first';
  const sample=list=>firstUse?[]:list;
  const methods=sample(sampleMethods);
  const storageKey=firstUse?'cimi-one.first-workspace.v1':'cimi-one.workspace.v1';
  const files=localFileStore(storageKey);
  let materialDraft=[],materialPicker=false,filesLoading=0,materialError='';
  let draftScope='';
  const draftKey=(part,scope=draftScope)=>storageKey+'.'+part+(scope?'.project.'+scope:'');
  function savedMaterials(scope) {
    try {
      const items=JSON.parse(sessionStorage.getItem(draftKey('materials',scope)) || '[]');
      return Array.isArray(items)?items:[];
    } catch {return [];}
  }
  function readComposer(scope) {
    draftScope=scope;chatDraft='';materialDraft=savedMaterials(scope);materialPicker=false;materialError='';
    try {chatDraft=sessionStorage.getItem(draftKey('draft')) || '';} catch {}
  }
  function writeComposer() {
    sessionStorage.setItem(draftKey('draft'),chatDraft);
    sessionStorage.setItem(draftKey('materials'),JSON.stringify(materialDraft));
  }
  function composerScope(dest) {
    if (!dest.composeProject || !inWorkbench(dest)) return '';
    const scope=project(dest.composeProject),quoted=dest.talkTask && task(dest.talkTask);
    if (scope && (!quoted || belongsTo(quoted,scope.id))) return scope.id;
    delete dest.composeProject;return '';
  }
  function switchComposer(dest) {
    const next=composerScope(dest);
    if (next===draftScope) return;
    try {writeComposer();} catch {storageNote('浏览器尚未保存当前草稿。');}
    readComposer(next);
  }
  let storedData='',taskPickerQuery='',drawerFocus=null;
  let justFinishedOwn = false;
  const talkDrafts = new Map();
  let selectedPassage=null;
  const openFolders = new Map();
  function storageNote(message='') {
    const note=root.querySelector('#cw-storage-note');
    note.textContent=message;note.hidden=!message;
  }
  const saved=readWorkspace(storageKey);
  if (saved) {store=Object.assign(fresh(),saved);storedData=JSON.stringify({format:1,data:store});}
  route=currentRoute();
  function save() {
    writeRoute(route);
    try {
      const data=JSON.stringify({format:1,data:store});
      if (data!==storedData) {localStorage.setItem(storageKey,data);storedData=data;}
      writeComposer();
      storageNote();
    } catch {storageNote('浏览器尚未保存当前改动。');}
  }
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const encode = value => esc(JSON.stringify(value));
  const icon = name => '<svg aria-hidden="true" class="lucide" width="16" height="16" viewBox="0 0 24 24"><use href="'+iconsUrl+'#'+esc(name)+'"></use></svg>';
  const arrow = '<span class="arrow" aria-hidden="true">›</span>';
  const link = (dest,html,cls='link',attrs='') => '<button type="button" class="'+cls+'" data-go="'+encode(dest)+'" '+attrs+'>'+html+'</button>';
  const act = (action,html,cls='action',value='',attrs='') => '<button type="button" class="'+cls+'" data-act="'+action+'" data-value="'+esc(value)+'" '+attrs+'>'+html+'</button>';
  const more = (dest,title) => link(dest,esc(title)+' <span aria-hidden="true">›</span>','more');
  const pill = (title,cls='') => '<span class="pill '+cls+'">'+esc(title)+'</span>';
  const statePill = t => t.state==='environment' && localWait(t)?.tool?pill('等待本地能力','wait'):pill(...statuses[['environment','dispatch','resource'].includes(t.state)?t.state:groupState(t.state)]);
  const empty = message => '<p class="empty">'+esc(message)+'</p>';
  const block = (name,body,action='',meta='') => '<section class="block"><div class="block-head"><div class="group-title"><h2>'+esc(name)+'</h2>'+ (meta ? '<small>'+esc(meta)+'</small>' : '')+'</div>'+action+'</div>'+body+'</section>';
  const row = (dest,title,note='',end='') => link(dest,'<span class="row-main"><strong>'+esc(title)+'</strong>'+(note?'<small>'+esc(note)+'</small>':'')+'</span><span class="end">'+end+arrow+'</span>','row');
  const pageHeading = (name,sub='') => '<header class="page-heading"><h1>'+locatedText(name,'page-title')+'</h1>'+(sub?'<p>'+locatedText(sub,'page-summary')+'</p>':'')+'</header>';
  function projects() {
    if (!firstUse) return seedProjects.concat(store.projects);
    const used=new Set([...store.tasks,...store.addedResources,...store.decisions,...store.collectedKnowledge,...store.focusItems,...Object.values(store.affiliations),...scheduleList(),...watchList()].flatMap(item=>[item.p,item.resourceP,...(item.refs || [])]));
    return seedProjects.filter(p=>used.has(p.id)).concat(store.projects);
  }
  const project = id => projects().find(p => p.id === id);
  function taskRecord(raw) {
    const latest=(store.revisions[raw.id] || []).at(-1);
    const edit=store.affiliations[raw.id] || {}, p=edit.p ?? raw.p ?? '';
    const refs=(edit.refs ?? raw.refs ?? []).filter(id=>id!==p && project(id));
    const document=store.runDocs[raw.id] || raw.document,underlying=store.changes[raw.id] || raw.state;
    const state=underlying!=='running'?underlying:unavailableInput(raw)?'resource':localWait(raw)?'environment':'running';
    return {...raw,p,refs,document,asset:raw.asset || (document && 'doc-'+raw.id),resourceP:raw.resourceP ?? raw.p ?? '',
      state,ver:latest?.id || raw.ver || (document && 'v1')};
  }
  const allTasks=()=>store.tasks.slice().reverse().concat(sample(seedTasks)).map(taskRecord);
  function savedAssetIds() {
    const ids=store.tasks.flatMap(t=>[t.asset,t.reference,t.sourceAnchor?.id,...(t.watchOrigin?.refs || []).map(r=>r[0])]);
    ids.push(...store.collectedKnowledge.map(k=>k.asset));
    for (const watch of watchList()) {
      if (watch.source?.startsWith('asset:')) ids.push(watch.source.slice(6));
      else if (watch.source==='callback-feed') ids.push('fields-doc');
    }
    return new Set(ids.filter(Boolean));
  }
  function availableBaseAssets() {return firstUse?assets.filter(a=>savedAssetIds().has(a.id)):assets;}
  function task(id) {
    const owned=store.tasks.find(t=>t.id===id);
    if (owned) return taskRecord(owned);
    const original=seedTasks.find(t=>t.id===id);
    if (!original) return null;
    const referenced=!firstUse || store.tasks.some(t=>t.parent===id) || store.personalWorkers.some(a=>a.sourceTasks?.includes(id)) ||
      availableBaseAssets().some(a=>a.versions.some(v=>v.task===id));
    return referenced?taskRecord(original):null;
  }
  function assetCatalog() {
    const created=allTasks().filter(t=>t.document).map(t=>{
      const {p,title,kind}=t.document;
      const first={id:'v1',name:'V1',task:t.id,candidate:true,layout:t.document.layout,section:t.document.section || '本次交付',
        para:t.document.para || ('本次委托为“'+t.goal+'”。本稿按任务目标整理工作范围、可用资料及需要核对的问题，供发起人评审。'),
        change:t.document.change || ('按本次委托整理《'+title+'》并提交初稿。')};
      return {id:t.asset,p,title,kind,summary:'来自任务「'+t.title+'」。',versions:[first]};
    });
    return availableBaseAssets().concat(created);
  }
  function asset(id) {
    const a=assetCatalog().find(item => item.id===id);
    if (!a) return null;
    const versions=a.versions.slice();
    const generated=Object.entries(store.revisions).flatMap(([tid,revs])=>{
      const owner=task(tid);
      return owner?.asset===id?revs.map(r=>({owner,r})):[];
    }).sort((x,y)=>Number(x.r.id.slice(1))-Number(y.r.id.slice(1)));
    for (const {owner,r} of generated) {
      const previous=versions.find(v=>v.id===r.from) || a.versions.find(v=>v.task===owner.id) || a.versions.find(v=>v.base);
      versions.push({...previous,id:r.id,name:r.id.toUpperCase(),task:owner.id,base:false,candidate:true,layout:r.layout,
        section:r.section || (owner.parent?'关联修订':previous.section),para:r.para || previous.para+' 本轮修订要求为“'+r.note+'”。',
        change:'本轮按要求核对“'+r.note+'”。'});
    }
    versions.sort((x,y)=>Number(y.id.slice(1))-Number(x.id.slice(1)));
    return {...a,versions};
  }
  const allDecisions = () => store.decisions.concat(sample(decisions));
  const decision = id => allDecisions().find(d => d.id === id);
  const derivedRules = () => sample(additions).map(k => {
    const t=task(k.task);
    const collected=store.events.find(e=>e[4]==='knowledge' && e[5]===k.id);
    const p=collected ? collected[0] : t.p;
    const topics=project(p)?.topics || [];
    const topic=topics.indexOf(project(k.p).topics[k.topic]);
    const ver=k.fromResult ? k.ver : (store.receipts[t.id]?.ver || t.ver);
    return {...k,p,topic:topic<0?topics.length:topic,ver};
  });
  const baseKnowledge = p => sample(articles).concat(derivedRules().filter(k=>store.confirmed.includes(k.id)),store.collectedKnowledge).filter(k=>k.p===p);
  function editions(k) {
    let previous={...k,key:k.id,issue:'current',revision:0};
    const versions=[previous];
    for (const change of store.knowledgeEdits[k.id] || []) {
      previous={...previous,...change,revision:versions.length,issue:change.inactive?'invalid':'current'};
      versions.push(previous);
    }
    return versions.map((v,i)=>i===versions.length-1?v:{...v,id:k.id+'@'+i,issue:'replaced'});
  }
  const knowledge = p => baseKnowledge(p).map(k=>editions(k).at(-1)).filter(k=>k.issue==='current');
  const pendingRules = p => derivedRules().filter(k => k.p === p && task(k.task).state === 'done' && !store.confirmed.includes(k.id));
  const projectTopics = p => knowledge(p.id).some(k=>k.topic>=p.topics.length) ? p.topics.concat('工作规则') : p.topics;
  const belongsTo = (t,p) => t.p===p || t.refs.includes(p);
  const pName = p => project(p)?.name || '个人通用空间';
  const required = t => ['waiting','review','failed'].includes(groupState(t.state));
  function navKey() {
    if (navItems.some(n => n[0] === route.screen)) return route.screen;
    return route.ctx && navItems.some(n => n[0] === route.ctx) ? route.ctx : 'work';
  }
  const w = (tab='overview',extra={}) => ({screen:'work',tab,...extra});
  const pr = (p,tab='overview',extra={}) => ({screen:'project',p,tab,...extra});
  const dt = (id,extra={}) => {
    const from=route.screen==='project' ? route.p : route.screen==='task' && route.id===id ? route.fromProject : route.projectFilter;
    return {screen:'task',id,ctx:navKey(),...(from && project(from)?{fromProject:from}:{}),...extra};
  };
  const ar = (id,ver) => ({screen:'asset',id,ctx:navKey(),...(ver ? {ver} : {})});
  const kr = k => pr(k.p,'knowledge',{entry:k.id});
  const mr=(tab='personal',extra={})=>({screen:'memory',tab,...extra});
  const dr = d => pr(d.p,'decisions',{decision:d.id});
  function currentVersion(a) {
    return a.versions.find(v => {
      const t=task(v.task);
      return t && t.state==='done' && (store.receipts[t.id]?.ver || t.ver)===v.id;
    }) || a.versions.find(v=>v.base) || null;
  }
  function versionStatus(a,v) {
    if (currentVersion(a)?.id===v.id) return ['当前有效','live'];
    const t=task(v.task);
    if (!v.candidate || (t?.state==='done' && (store.receipts[t.id]?.ver || t.ver)===v.id)) return ['历史版本',''];
    if (t?.state==='cancelled') return ['已撤回',''];
    if (t?.state==='review' && t.ver===v.id) return ['待验收','wait'];
    return ['已退回',''];
  }
  function conflictsWithBaseline(t) {
    if (t.state!=='review' || !t.asset) return false;
    const a=asset(t.asset), baseline=store.bases[t.id] || t.baseVer || a.versions.find(v=>v.base)?.id;
    return !!baseline && baseline!==currentVersion(a)?.id;
  }
  function nextStamp() {
    store.clock++;
    return new Date(Date.UTC(2026,11,1,14,0) + store.clock*60000).toISOString().slice(0,16).replace('T',' ');
  }
  function addEvent(p,kind,title,type,id,ver='',audience) {
    const at=nextStamp();
    let refs=audience;
    if (!refs) {
      const owner=type==='task' ? id : type==='asset' ? asset(id)?.versions.find(v=>v.id===ver)?.task : null;
      refs=owner ? task(owner)?.refs : [];
    }
    const event=[p,at,kind,title,type,id,ver || ''];
    const others=[...new Set(refs || [])].filter(ref=>ref && ref!==p);
    if (others.length) event.push(others);
    store.events.push(event);
    if (type==='task') recordLifecycle(task(id),kind,at,title);
    else if (type==='asset' && kind==='验收通过') {
      const version=asset(id)?.versions.find(v=>v.id===ver);
      if (version) recordLifecycle(task(version.task),kind,at,title);
    }
    return at;
  }
  const eventsFor = p => sample(seedEvents).concat(store.events)
    .filter(e=>e[0]===p || e[7]?.includes(p)).sort((a,b)=>b[1].localeCompare(a[1]));
  const confirmedEvent = e => ['验收通过','产物归集','确认决策','知识收录','知识更正','知识停用','知识核实'].includes(e[2]);
  const milestone = e => confirmedEvent(e) || ['退回修改','建立项目','调整归属'].includes(e[2]);
  function personalTasks() {
    if (!firstUse) return allTasks();
    const own=new Set(store.tasks.map(t=>t.id));
    return allTasks().filter(t=>own.has(t.id));
  }
  function recentProjectActivity() {
    const list=firstUse?projects().filter(p=>store.projects.some(item=>item.id===p.id) || personalTasks().some(t=>belongsTo(t,p.id))):projects();
    return list.map(p=>({p,latest:eventsFor(p.id)[0]}))
      .sort((a,b)=>(b.latest?.[1] || '').localeCompare(a.latest?.[1] || '') || a.p.name.localeCompare(b.p.name));
  }
  function projectEventLabel(e,p,live=false) {
    let label=e[3];
    if (live && e[4]==='task') {
      const t=task(e[5]);
      if (e[2]==='提交验收' && t?.state==='review') label=(t.reviewScope || t.title)+'已提交，等我验收';
      else if (t && e[2]==='调整归属') label=t.title+'已归入'+pName(t.p);
      else if (t && ['暂停任务','恢复执行','启动任务','重新执行','取消任务','授权通过','授权未获准','补充要求'].includes(e[2]))
        label=t.title+' · '+e[2];
    }
    return label+(p!==e[0]?' · 来自 '+pName(e[0]):'');
  }
  const timeLabel = date => date.slice(5,10).replace('-','.')+' · '+date.slice(11);
  const countWords = n => n+' 条';
  function tabs(kind,active,panel,beforePanel='') {
    const controls = tabSets[kind].map(([key,title]) => {
      const dest = kind==='task' ? dt(route.id,{tab:key,...(route.person?{person:route.person}:{})}) : {screen:kind,tab:key,...(kind==='project' ? {p:route.p} : {})};
      return link(dest,esc(title),'tab','role="tab" id="cw-tab-'+key+'" aria-controls="cw-pane" aria-selected="'+(active === key)+'"');
    }).join('');
    return '<nav class="tabs" role="tablist" aria-label="页面视图">'+controls+'</nav>'+beforePanel+'<div id="cw-pane" role="tabpanel" aria-labelledby="cw-tab-'+active+'">'+panel+'</div>';
  }
  function crumbs(parts) {
    return parts.map(part => part[1] ? link(part[1],esc(part[0]),'crumb-link') : '<span>'+esc(part[0])+'</span>').join('<span class="slash" aria-hidden="true">/</span>');
  }
  const back = () => act('back','‹ 返回上一页','back');
  function announce(message) {root.querySelector('#cw-status').textContent = message}
  function navigate(dest,mode='push') {
    if (inWorkbench() && inWorkbench(dest)) {
      if (integrated()) {
        const chat=chatFor(),prior=route.boardWorker || (route.person && chat && workerScopeFor(chat.t,chat.person));
        const scope=dest.person?workerScopeFor(task(dest.id),dest.person) || prior:prior;
        const keepChat=chat && dest.screen==='task' && !dest.person && !dest.focusTalk && !Object.hasOwn(dest,'talkTask') && !Object.hasOwn(dest,'chatJob');
        dest={boardWorker:scope,boardView:route.boardView,boardStatus:route.boardStatus,...(keepChat?{chatJob:chat.t.id,chatAs:chat.person,feed:route.feed}:{}),...dest};
        if (dest.person) {delete dest.chatJob;delete dest.chatAs;}
      }
      dest={talkTask:route.talkTask,chosen:route.chosen,composeProject:route.composeProject,...dest};
      if (route.picker && dest.screen==='task' && !dest.person && !Object.hasOwn(dest,'picker')) dest.picker=true;
    }
    if (mode === 'root') trail = [];
    else if (mode === 'push' && JSON.stringify(route) !== JSON.stringify(dest)) trail = trail.concat(route).slice(-12);
    const previous=route;
    switchComposer(dest);
    route = dest; menuOpen = false; justFinishedOwn=false;
    if (route.screen==='task' && route.person) activateWorker(task(route.id),route.person);
    if (mode!=='replace' && workspaceUrl(previous)!==workspaceUrl(dest)) writeRoute(dest,true);
    if (route.screen==='task' && (!route.tab || route.tab==='progress') && !route.person) {
      const t=task(route.id), m=t && suggestionFor(t);
      if (m) store.prompted[m.id]=t.id;
    }
    render(); save();
  }
  function mainConversationRoute(talkTask) {
    const target=talkTask && task(talkTask);
    const composeProject=target && draftScope && !belongsTo(target,draftScope)?'':route.composeProject;
    if (!inWorkbench() || route.screen==='home') return {screen:'home',talkTask,composeProject,...(integrated() && inWorkbench()?{side:'center',boardWorker:route.boardWorker,boardView:route.boardView,boardStatus:route.boardStatus}:{})};
    const dest={...route,talkTask,composeProject,side:'center'};
    delete dest.person;delete dest.step;delete dest.cycle;delete dest.eventAt;delete dest.picker;
    if (integrated()) {dest.chatJob='';delete dest.chatAs;delete dest.feed;}
    return dest;
  }
  function goBack() {
    if (history.state?.workspaceDepth>0) {history.back();return;}
    navigate(trail.pop() || {...homeRoute},'replace');
  }
  function projectTasks(p) {
    return allTasks().filter(t=>belongsTo(t,p)).sort((a,b)=>taskWhen(b).localeCompare(taskWhen(a)));
  }
  function projectHighlights(p) {
    const tasks=projectTasks(p.id);
    const entries=[];
    const fact=eventsFor(p.id).find(confirmedEvent);
    if (fact) entries.push({label:'最近确认',text:projectEventLabel(fact,p.id),dest:eventTarget(fact)});
    const active=tasks.find(t=>t.state==='running') || tasks.find(t=>t.state==='pending') || tasks.find(t=>t.state==='paused');
    if (active) {
      const label=active.state==='running'?'正在推进':active.state==='pending'?'等待启动':'已暂停';
      entries.push({label,text:active.title+(active.p!==p.id?' · 来自'+pName(active.p):''),dest:dt(active.id)});
    }
    const needs=tasks.find(required);
    if (needs) entries.push({label:'需要我处理',text:needs.title+' · '+statuses[needs.state][0],dest:dt(needs.id)});
    return entries;
  }
  function projectSummary(p) {
    const entries=projectHighlights(p);
    return entries.length ? entries.map(entry=>entry.label+'，'+entry.text).join('。')+'。' :
      projectTasks(p.id).length?'当前没有正在推进的任务。':'项目已建立，可以从工作台发起第一项委托。';
  }
  function projectDeliveries(p) {
    const ids=new Set(assetCatalog().filter(a=>a.p===p && currentVersion(asset(a.id))).map(a=>a.id));
    const native=eventsFor(p).filter(e=>e[0]===p && e[4]==='asset' && confirmedEvent(e));
    native.forEach(e=>ids.add(e[5]));
    allTasks().filter(t=>t.p===p && t.state==='done' && t.asset).forEach(t=>ids.add(t.asset));
    return [...ids].map(asset).filter(Boolean);
  }
  function eventTarget(e) {
    if (e[4] === 'focus') return pr(e[0],'timeline',{eventAt:e[1],stream:'all'});
    if (e[4] === 'knowledge') {
      const base=baseKnowledge(e[0]).find(k=>k.id===e[5]);
      const edition=base && editions(base)[Number(e[6] || 0)];
      return pr(e[0],'knowledge',{entry:edition?.id || e[5],kState:edition?libraryState(edition):'current'});
    }
    if (e[4] === 'decision') return pr(e[0],'decisions',{decision:e[5]});
    if (e[4] === 'asset') return ar(e[5],e[6]);
    if (e[4] === 'project') return pr(e[0]);
    return dt(e[5]);
  }
  function timeline(p,limit) {
    const all=eventsFor(p), showAll=!limit && route.tab==='timeline' && route.stream==='all';
    const items=showAll ? all : all.filter(milestone);
    if (!items.length) return empty(all.length?'还没有已确认的项目变化。':'项目有进展时，相关记录会按时间出现在这里。');
    return '<ol class="timeline" aria-label="按时间倒序的项目事件">'+items.slice(0,limit || items.length).map(e => {
      const stamp='<time datetime="'+esc(e[1].replace(' ','T'))+'">'+timeLabel(e[1])+'</time><span class="event-note">'+esc(e[2])+'</span>';
      const entry=e[4]==='focus' && route.tab==='timeline'
        ? '<details '+(route.eventAt===e[1]?'open':'')+'><summary>'+esc(e[3])+'</summary><small>周五产品评审 · 由我更新</small><div>'+more(w(),'查看当前重点')+'</div></details>'
        : link(eventTarget(e),esc(projectEventLabel(e,p))+' '+arrow,'event-link');
      return '<li'+(route.eventAt===e[1]?' class="located-event" tabindex="-1" aria-current="true"':'')+'>'+stamp+entry+'</li>';
    }).join('')+'</ol>';
  }
  function timelinePage(p) {
    const all=route.stream==='all';
    const controls='<div class="view-switch" role="group" aria-label="时间线视图">'+
      [['key','关键变化'],['all','全部事件']].map(([value,label])=>act('timeline-view',label,'',value,'aria-pressed="'+(all===(value==='all'))+'"')).join('')+'</div>';
    return block('演进时间线',timeline(p.id),controls,'最近在前');
  }
  function taskEvents(t) {
    const execution=(store.runs[t.id]?.events || []).filter(e=>['start','result','read','context'].includes(e.kind))
      .map(e=>[t.p,e.at,'执行步骤',e.person+' · '+e.label,'task',t.id]);
    return sample(seedEvents).concat(store.events,execution).filter(e => {
      if (e[4]==='task') return e[5]===t.id;
      if (e[4]==='asset' && e[5]===t.asset) return asset(e[5])?.versions.find(v=>v.id===e[6])?.task===t.id;
      return e[4]==='decision' && decision(e[5])?.task===t.id;
    }).sort((a,b)=>b[1].localeCompare(a[1]));
  }
  function taskWhen(t) {
    return taskEvents(t)[0]?.[1] || t.created || ('2026-'+(t.date || '12.01').replace('.','-')+' 00:00');
  }
  function taskSummary(t) {
    const info=examples[t.id] || {}, last=taskEvents(t).find(e=>!['引用任务','调整归属','项目引用','任务归集'].includes(e[2]));
    switch (t.state) {
      case 'resource': return unavailableInput(t).message;
      case 'environment': return localWait(t).message;
      case 'dispatch': return t.dispatch.detail;
      case 'review': return t.asset ? '已提交《'+asset(t.asset).title+'》，等我验收。' : '本次结果已提交，等我核对目标。';
      case 'access': return '等我决定是否允许读取项目评审记录。';
      case 'clarify': case 'choose': return (t.request || t.goal)+'。';
      case 'blocked': return '原资料未获授权，等我指定替代来源。';
      case 'done': return (t.asset?'已验收《'+asset(t.asset).title+'》':'本次结果已验收')+'，可回看当时的依据。';
      case 'running': {
        const run=store.runs[t.id],stage=run?.plan[Math.floor(run.cursor/2)];
        if (stage) return stage.person+'正在'+stage.title+'。';
        if (run?.plan.length) return '执行步骤已完成，正在整理本轮交付。';
        if (last && !['任务开始','创建任务','任务归集'].includes(last[2])) return last[3];
        return info.stage || (t.parent?'已接到修订要求，正在核对原交付。':'正在整理完成这项委托所需的资料。');
      }
      case 'pending': return '目标已记录，等待启动。';
      case 'failed': return info.stage || '执行未完成，等待检查原因并重试。';
      case 'paused': return last?.[3] || '已保留阶段结果，等待恢复。';
      case 'cancelled': return info.stage || '剩余步骤已停止，可回看已有记录。';
      default: return t.goal;
    }
  }
  function taskPeople(t) {
    return members(t).map(m=>m.name);
  }
  function usedSources(t,onlyWorker=null) {
    const sources=(examples[t.id]?.sources || []).map(([id,ver,section])=>({id,ver,section,by:'任务参考'}));
    for (const [id,ver,by] of t.watchOrigin?.refs || []) {
      const item=asset(id),v=item?.versions.find(x=>x.id===ver);
      if (v) sources.push({id,ver,section:v.section,by});
    }
    if (t.parent && t.asset && t.sourceVer) sources.unshift({id:t.asset,ver:t.sourceVer,section:t.sourceAnchor?.section || '原任务验收的交付',by:'原任务'});
    if (t.reference && !sources.some(s=>s.id===t.reference)) {
      const a=asset(t.reference),v=a?.versions.find(x=>x.base) || a?.versions[0];
      if (v) sources.push({id:a.id,ver:v.id,section:v.section,by:'任务参考'});
    }
    for (const [person,messages] of Object.entries(store.threads[t.id] || {})) {
      if (onlyWorker && person!==threadKey(onlyWorker)) continue;
      for (const msg of messages) if (msg.ref && !msg.afterAcceptance && !sources.some(s=>s.id===msg.ref.id && s.ver===msg.ref.ver && s.by===threadName(person)))
        sources.push({...msg.ref,section:'对话中引用',by:threadName(person)});
    }
    return sources;
  }
  function deliveryFacts(t) {
    const accepted=store.receipts[t.id];
    if (accepted) return accepted;
    const info=t.run || t.watchOrigin ? proactiveFacts(t) : (specialistResult(t) || examples[t.id] || {}), a=t.asset && asset(t.asset), v=a?.versions.find(x=>x.id===t.ver);
    const lastResult=(store.results[t.id] || []).at(-1);
    return {ver:t.ver || '',criterion:t.parent ? '对照本次修订要求，核实变更并保留前次验收记录。' : (info.criterion || t.goal),
      summary:lastResult?.text || v?.change || info.result || '根据任务目标整理本次结果。',
      check:info.check || '已整理交付说明，内容需由发起人核对。',
      proof:info.proof || (t.parent?'本次要求为“'+t.goal+'”。可打开原任务与本轮交付逐项对照。':'任务目标与本次结果均保留在此，可逐项核查。'),
      open:info.open || (info.check?'本轮交付摘要未列出其他未决事项。':'发起人仍需核对内容是否满足实际使用要求。')};
  }
  function taskScopeLabel(t,scope) {
    return project(scope) && t.p!==scope && t.refs.includes(scope) ? '来自 '+pName(t.p) : pName(t.p);
  }
  function projectOriginLink(t,scope) {
    return t.p?link(pr(t.p),esc(taskScopeLabel(t,scope)),'project-origin'):link(dt(t.id,{form:'affiliation'}),esc(pName(t.p)),'project-origin');
  }
  function taskRows(items,showProject=false) {
    if (!items.length) return empty('这里暂时没有符合条件的任务。');
    return '<div class="rows">'+items.map(t => row(dt(t.id),t.title,showProject || (route.screen==='project' && t.p!==route.p) ? taskScopeLabel(t,route.p)+' · '+t.worker : t.worker,statePill(t))).join('')+'</div>';
  }
  function taskSelection(p) {
    const selected=p || route.projectFilter || 'all', filter=route.filter || 'all';
    const only=route.onlyMine || filter==='attention';
    const state=['attention','intervention'].includes(filter)?'all':groupState(filter), term=(route.term || '').trim().toLowerCase();
    return (p?allTasks():personalTasks()).filter(t=>{
      if (selected!=='all' && (selected==='personal' ? !!t.p : !belongsTo(t,selected))) return false;
      if ((state!=='all' && groupState(t.state)!==state) || (only && !required(t))) return false;
      if (filter==='intervention' && !['waiting','failed'].includes(groupState(t.state))) return false;
      if (!term) return true;
      const a=t.asset && asset(t.asset),version=a?.versions.find(v=>v.id===t.ver);
      const search=[t.title,t.goal,pName(t.p),...t.refs.map(pName),...taskPeople(t),taskSummary(t),a?.title,version?.section,version?.para,deliveryFacts(t).criterion,
        ...usedSources(t).map(ref=>asset(ref.id)?.title)].filter(Boolean).join(' ').toLowerCase();
      return search.includes(term);
    }).map(t=>({t,at:taskWhen(t)})).sort((a,b)=>b.at.localeCompare(a.at) || a.t.title.localeCompare(b.t.title));
  }
  function taskView() {
    if (['list','board','project','worker'].includes(route.view)) return route.view;
    return {focus:'board',folio:'project',studio:'worker'}[designId()] || 'list';
  }
  function taskViewSwitch() {
    const view=taskView(),labels={list:'列表',board:'看板',project:'按项目',worker:'按 Worker'};
    const keys=integrated() && route.screen==='work'?Object.keys(deskViews):['list','board'];
    const group={folio:'project',studio:'worker'}[designId()];
    if (group) keys.push(group);
    if (!keys.includes(view)) keys.push(view);
    return keys.map(key=>act('task-view',labels[key],'',key,'aria-pressed="'+(view===key)+'"')).join('');
  }
  function groupedTasks(matches,view) {
    const groups=new Map(),byProject=view==='project';
    if (integrated() && route.screen==='work' && !byProject) {
      const index=workspaceTasks().index,byTask=new Map(matches.map(row=>[row.t.id,row]));
      for (const group of groupWorkerTasks(matches.map(row=>row.t),index)) {
        groups.set(group.id,{name:group.name,items:group.tasks.map(t=>byTask.get(t.id))});
      }
    } else {
      for (const row of matches) {
        const name=byProject?pName(row.t.p):deskWorker(row.t) || '待分派';
        const key=byProject?row.t.p:name;
        if (!groups.has(key)) groups.set(key,{name,items:[]});
        groups.get(key).items.push(row);
      }
    }
    return '<div class="grouped-tasks by-'+view+'">'+[...groups.values()].map(({name,items})=>{
      const rows=items.map(({t,at})=>'<div class="grouped-task-row">'+link(dt(t.id),esc(t.title),'grouped-title')+
        '<small>'+esc(byProject?t.worker || '待分派':pName(t.p))+'</small>'+statePill(t)+'<time>'+esc(shortTime(at))+'</time></div>').join('');
      return '<section><header>'+icon(byProject?'folder':'bot')+'<h3>'+esc(name)+'</h3><small>'+items.length+' 项</small></header>'+rows+'</section>';
    }).join('')+'</div>';
  }
  function taskListResults(matches,view=taskView()) {
    if (!matches.length) return empty('没有符合当前条件的任务。');
    const scope=route.screen==='project'?route.p:route.projectFilter;
    if (view==='project' || view==='worker') return groupedTasks(matches,view);
    if (view==='board') {
      const lanes=lifecycle.map(key=>{
        const group=matches.filter(({t})=>groupState(t.state)===key);
        if (!group.length) return '';
        const cards=group.map(({t,at})=>'<div class="lane-item">'+
          link(dt(t.id),'<strong>'+esc(t.title)+'</strong><small>'+esc(taskSummary(t))+'</small>','lane-open')+
          '<small>'+projectOriginLink(t,scope)+' · '+timeLabel(at)+'</small></div>').join('');
        return '<section class="task-lane"><h3>'+statuses[key][0]+'<small>'+group.length+'</small></h3>'+cards+'</section>';
      }).join('');
      return '<div class="task-board" aria-label="按状态分列的任务看板">'+lanes+'</div>';
    }
    const limit=route.limit || 6;
    const rows=matches.slice(0,limit).map(({t,at})=>{
      const main=link(dt(t.id),'<strong>'+esc(t.title)+'</strong><small>'+esc(taskSummary(t))+'</small>','row-main task-main task-open');
      const meta='<span class="task-owner">'+projectOriginLink(t,scope)+'<small>'+esc(t.worker)+'</small></span>';
      return '<div class="row task-line">'+main+meta+'<span class="task-state">'+statePill(t)+'</span><time class="task-when" datetime="'+at.replace(' ','T')+'">'+timeLabel(at)+'</time></div>';
    }).join('');
    const next=matches.length>limit ? '<div class="task-page-end">'+act('more-tasks','显示更多任务（剩余 '+(matches.length-limit)+' 项）','more')+'</div>' : '';
    return '<div class="rows task-rows"><div class="task-legend" aria-hidden="true"><span>任务与最近进展</span><span>项目 / 执行者</span><span>状态</span><span>最近更新 ↓</span></div>'+rows+'</div>'+next;
  }
  function tasksPage(p) {
    const selected=p || route.projectFilter || 'all', raw=route.filter || 'all', filter=raw==='attention'?'all':groupState(raw);
    const states=[['all','全部状态'],['intervention','需要介入'],...lifecycle.map(key=>[key,statuses[key][0]])];
    const projectsList=[['all','全部项目'],...projects().map(item=>[item.id,item.name]),['personal','个人通用空间']];
    function select(label,aria,change,options,value) {
      return '<label>'+label+'<select class="small-select" aria-label="'+aria+'" data-change="'+change+'">'+options.map(([key,title])=>'<option value="'+esc(key)+'" '+(key===value?'selected':'')+'>'+esc(title)+'</option>').join('')+'</select></label>';
    }
    const matches=taskSelection(p);
    const switcher='<div class="view-switch" data-layout-task-views role="group" aria-label="任务视图">'+taskViewSwitch()+'</div>';
    const search='<label class="task-query"><input type="search" id="cw-task-query" maxlength="100" aria-label="在任务中搜索" placeholder="搜索任务、目标或产物" value="'+esc(route.term || '')+'"></label>';
    const controls='<div class="task-controls">'+search+(p?'':select('项目','筛选所属项目','project-filter',projectsList,selected))+select('状态','筛选任务状态','task-filter',states,filter)+'<label><input type="checkbox" data-change="task-attention" '+(route.onlyMine || raw==='attention'?'checked':'')+'>只看需要我处理</label></div>';
    return '<section class="block"><div class="block-head"><div class="group-title"><h2>'+(p?'项目任务':'全部任务')+'</h2><small id="cw-task-count">'+matches.length+' 项</small></div>'+switcher+'</div>'+controls+'<div id="cw-task-results" aria-live="polite">'+taskListResults(matches)+'</div></section>';
  }
  function directoryPreview(p) {
    const list = knowledge(p.id);
    if (!list.length) return empty('已确认的项目知识将按主题收录。');
    return '<div class="knowledge-index">'+projectTopics(p).map((title,i) => {
      const leaves = list.filter(k => k.topic === i);
      if (!leaves.length) return '';
      return '<div class="topic-row"><div class="topic-name">'+icon('folder')+esc(title)+'</div><div class="leaves">'+leaves.slice(0,2).map(k => link(kr(k),esc(k.title),'leaf')).join('')+'</div></div>';
    }).join('')+'</div>';
  }
  function projectOverview(p) {
    const items=projectTasks(p.id).filter(t=>!['done','cancelled'].includes(t.state)).sort((a,b)=>Number(required(b))-Number(required(a)));
    const approved=eventsFor(p.id).find(e=>e[0]===p.id && e[4]==='asset' && confirmedEvent(e));
    const main=asset(approved?.[5] || p.asset) || projectDeliveries(p.id)[0];
    const linked=main?'<div class="caption">当前采用的产物　'+link(ar(main.id,approved?.[6]),esc(main.title),'link')+'</div>':'';
    const signals=projectHighlights(p);
    const progress=signals.length?'<dl class="project-facts">'+signals.map(s=>'<div><dt>'+esc(s.label)+'</dt><dd>'+link(s.dest,esc(s.text),'fact-link')+'</dd></div>').join('')+'</dl>':'<p>'+esc(projectSummary(p))+'</p>';
    return '<section class="summary-line"><h2>当前进展</h2>'+progress+linked+'</section>'+
      block('项目知识',directoryPreview(p),more(pr(p.id,'knowledge'),'完整目录'),countWords(knowledge(p.id).length)+(pendingRules(p.id).length?' · '+pendingRules(p.id).length+' 条待确认':''))+
      '<div class="lower">'+block('当前工作',items.length ? taskRows(items.slice(0,2)) : empty('当前没有正在推进的任务。'),more(pr(p.id,'tasks'),'全部任务'))+
      block('最近演进',timeline(p.id,2),more(pr(p.id,'timeline'),'完整时间线'))+'</div>';
  }
  function sourceLinks(k) {
    const links = [];
    if (k.asset) links.push(link(ar(k.asset,k.ver),icon('file-text')+esc(asset(k.asset).title)+(k.ver?' '+esc(k.ver.toUpperCase()):'')+(k.section?' · '+esc(k.section):''),'link'));
    if (k.decision) links.push(link(dr(decision(k.decision)),icon('scale')+esc(decision(k.decision).title),'link'));
    if (k.task) links.push(link(dt(k.task),icon('list-checks')+esc(task(k.task).title),'link'));
    return '<div class="reference"><h3>来源</h3>'+links.join('')+'</div>';
  }
  const kLabels={current:'当前有效',pending:'待确认',history:'历史记录'};
  function libraryEntries(p) {
    const records=baseKnowledge(p.id).flatMap(editions);
    for (const k of pendingRules(p.id)) records.push({...k,key:k.id,issue:'pending'});
    if (!firstUse && p.id==='h') {
      records.push({id:'old-lookup',p:p.id,topic:2,issue:'replaced',next:'ids',title:'旧版样例按任务编号检索',body:'早期走查样例只按任务编号检索记录。',use:'旧版执行回调样例。',task:oldDemo.tid});
      records.push({id:'old-success',p:p.id,topic:0,issue:store.disputes.callback?'invalid':'pending',next:'callback',dispute:true,
        title:'成功回调能否直接标记任务完成',body:oldDemo.quote,use:'旧版演示流程，与当前交付规则的描述有出入。',task:oldDemo.tid});
    }
    for (const m of preferences().filter(x=>x.scope===p.id && x.state==='on'))
      records.push({id:'pref/'+m.id,p:p.id,topic:-1,issue:'current',pref:m.id,title:m.text,body:m.text,use:useTypes[m.type]});
    return records;
  }
  const libraryState=k=>['replaced','invalid'].includes(k.issue)?'history':k.issue;
  function kRoute(k,reset=false) {
    const extra={entry:k.id,kState:libraryState(k)};
    if (!reset && route.kTerm) extra.kTerm=route.kTerm;
    return route.screen==='memory' && route.tab==='knowledge'?mr('knowledge',extra):pr(k.p,'knowledge',extra);
  }
  function kTopic(k) {return k.pref?'项目偏好':(project(k.p)?.topics[k.topic] || '工作规则')}
  function disputePanel(p,expanded) {
    const authoritative=asset('plan').versions.find(v=>v.id==='v2');
    return '<details class="source-dispute" '+(expanded?'open':'')+'><summary>对照两份来源 · 回调成功后是否完成任务</summary><div class="sources-compare">'+
      '<section><small>已验收的协作方案 · 11.28</small><p>'+esc(authoritative.para)+'</p>'+more(ar('plan','v2'),'Agent 协作方案 · V2')+'</section>'+
      '<section><small>此前的演示记录 · 11.25</small><p>'+esc(oldDemo.quote)+'</p>'+more(dt(oldDemo.tid,{tab:'records'}),'查看走查原话')+'</section></div>'+
      (store.disputes.callback?'<small>'+esc(store.disputes.callback==='kept'?'已核实，沿用现行规则。':'已核实，现行说明已更正。')+'</small>':
        '<div class="actions">'+act('keep-knowledge','沿用当前规则','action')+act('edit-knowledge','更正当前说明','action','callback')+'</div>')+'</details>';
  }
  function kEditor(k) {
    return '<form class="form" data-form="knowledge-edit" data-id="'+esc(k.key)+'" data-p="'+esc(k.p)+'"><label class="field">标题<input name="title" required maxlength="65" value="'+esc(k.title)+'"></label>'+
      '<label class="field">知识内容<textarea name="body" required maxlength="360">'+esc(k.body)+'</textarea></label><label class="field">适用范围<textarea name="use" required maxlength="180">'+esc(k.use)+'</textarea></label>'+
      '<label class="field">状态<select name="valid"><option value="current">当前有效</option><option value="invalid" '+(k.issue==='invalid'?'selected':'')+'>已失效</option></select></label>'+
      '<div class="actions">'+act('local-submit','保存更正','primary')+act('close-form','取消','action')+'</div><span class="form-error" role="alert"></span></form>';
  }
  function knowledgeReader(k) {
    const status={current:'当前有效',pending:'待确认',replaced:'已被替代',invalid:'已失效'}[k.issue];
    const top='<header><div class="meta">'+esc(pName(k.p))+' · '+esc(kTopic(k))+' '+pill(status,k.issue==='current'?'live':k.issue==='pending'?'wait':'')+'</div><h2>'+locatedText(k.title,'knowledge-title')+'</h2></header>';
    if (k.pref) return '<article class="article">'+top+'<p>'+esc(k.use)+'采用这项偏好。</p>'+more(mr('personal',{entry:k.pref}),'查看来源与适用范围')+'</article>';
    const base=baseKnowledge(k.p).find(x=>x.id===k.key), last=base && editions(base).at(-1);
    const history=base?editions(base).filter(v=>v.id!==k.id):[];
    if (route.form==='knowledge-edit' && last?.id===k.id) return '<article class="article">'+top+kEditor(k)+'</article>';
    const next=last?.id!==k.id && last || (k.next && libraryEntries(project(k.p)).find(x=>x.id===k.next));
    const replacement=next?link(kRoute(next,true),'查看现行说明 · '+esc(next.title),'more'):'';
    const pending=k.issue==='pending' && !k.dispute;
    const detail='<p>'+locatedText(k.body,'knowledge-body')+'</p><div class="read-section"><h3>适用范围</h3><p>'+locatedText(k.use,'knowledge-use')+'</p></div>';
    const controls=pending?act('confirm-rule','确认收录','primary',k.id):last?.id===k.id?act('edit-knowledge','更正条目','action',k.key):'';
    const disputed=(k.key==='callback' && k.issue==='current' && !store.disputes.callback) || k.dispute;
    const previous=history.filter(v=>v.issue==='replaced').reverse();
    return '<article class="article">'+top+detail+(k.at?'<small>我于 '+esc(k.at)+(k.collected && !k.revision?' 收录':' 更正')+'</small>':'')+(disputed?disputePanel(project(k.p),!!k.dispute):'')+
      (replacement?'<div>'+replacement+'</div>':'')+sourceLinks(k)+(controls?'<div class="actions">'+controls+'</div>':'')+
      (previous.length?'<details class="check-note"><summary>此前的说明</summary>'+previous.map(v=>'<div>'+more(kRoute(v,true),v.title+' · '+(v.at || '初次收录'))+'</div>').join('')+'</details>':'')+'</article>';
  }
  function libraryResult(fixed) {
    const records=(fixed?[fixed]:projects()).flatMap(libraryEntries);
    const requested=records.find(k=>k.id===route.entry);
    const state=route.kState || (requested?libraryState(requested):'current');
    const term=(route.kTerm || '').trim().toLocaleLowerCase();
    const matches=records.filter(k=>libraryState(k)===state && (!term || [k.title,k.body,k.use,kTopic(k),pName(k.p)].join(' ').toLocaleLowerCase().includes(term)));
    if (!matches.length) return empty(term?'没有找到符合条件的知识。':'这里暂时没有'+kLabels[state]+'。');
    const chosen=matches.find(k=>k.id===route.entry) || matches[0];
    function folder(id,label,children,open) {
      const expanded=!!term || (openFolders.get(id) ?? open);
      return '<details data-folder="'+esc(id)+'" '+(expanded?'open':'')+'><summary>'+esc(label)+'</summary>'+children+'</details>';
    }
    const branches=(fixed?[fixed]:projects()).map(p=>{
      const local=matches.filter(k=>k.p===p.id);
      if (!local.length) return '';
      const topics=[...new Set(local.map(kTopic))];
      const nodes=topics.map(name=>{
        const leaves=local.filter(k=>kTopic(k)===name).map(k=>
          link(kRoute(k),esc(k.title),'tree-item','aria-current="'+(chosen.id===k.id)+'"')).join('');
        return folder('topic:'+p.id+':'+name,name,leaves,true);
      }).join('');
      return fixed?nodes:folder('library:'+p.id,p.name,nodes,chosen.p===p.id);
    }).join('');
    return '<div class="knowledge-view"><nav class="tree library-tree" aria-label="项目知识目录"><h2>知识目录 <small>'+matches.length+' 条</small></h2>'+branches+'</nav>'+knowledgeReader(chosen)+'</div>';
  }
  function knowledgeBrowser(fixed) {
    const requested=route.entry && (fixed?[fixed]:projects()).flatMap(libraryEntries).find(k=>k.id===route.entry);
    const state=route.kState || (requested?libraryState(requested):'current');
    const toolbar='<div class="library-controls"><input type="search" aria-label="搜索项目知识" id="cw-library-search" maxlength="100" value="'+esc(route.kTerm || '')+'" placeholder="'+(fixed?'搜索本项目的知识':'搜索项目、知识或关键词')+'"><label>状态<select class="small-select" data-change="knowledge-state">'+
      Object.entries(kLabels).map(([key,title])=>'<option value="'+key+'" '+(key===state?'selected':'')+'>'+title+'</option>').join('')+'</select></label></div>';
    const pending=fixed && state==='current' && !route.kTerm?pendingRules(fixed.id):[];
    const notices=pending.map(k=>'<div class="notice"><h3>待确认的知识</h3><p>'+esc(k.title)+'</p><small>'+esc(k.fromResult?'来自已验收的任务「'+task(k.task).title+'」':'来自已验收的《'+asset(k.asset).title+'》')+'</small><div class="actions">'+
      link(k.fromResult?dt(k.task,{tab:'delivery'}):ar(k.asset,k.ver),'核对来源','action')+act('confirm-rule','确认收录','primary',k.id)+'</div></div>').join('');
    return toolbar+'<div id="cw-library-notices">'+notices+'</div><div id="cw-library-results" aria-live="polite">'+libraryResult(fixed)+'</div>';
  }
  function knowledgePage(p) {return knowledgeBrowser(p)}
  function decisionsPage(p) {
    const list = allDecisions().filter(d => d.p === p.id);
    if (!list.length) return empty('这个项目还没有确认的决策。');
    const selected = route.decision || list[0].id;
    return block('决策记录','<div class="details-list">'+list.map(d=>{
      const show=(value,part)=>d.id===selected?locatedText(value,part):esc(value);
      return '<details '+(selected===d.id?'open':'')+'><summary>'+show(d.title,'decision-title')+' <small>· '+esc(d.date)+'</small></summary><div><p><strong>依据</strong>　'+show(d.why,'decision-why')+'</p><p><strong>适用范围</strong>　'+show(d.scope,'decision-scope')+'</p><div class="doc"><small>'+esc(d.messageId?'主对话原话':'项目讨论原话')+'</small><p>“'+show(d.quote,'decision-quote')+'”</p></div><div class="actions">'+(d.messageId?more({screen:'home',messageId:d.messageId},'回到主对话原话'):'')+(d.task && task(d.task)?link(dt(d.task),'关联任务 · '+esc(task(d.task).title),'link'):'')+(d.asset?link(ar(d.asset,d.ver),'查看依据产物','link'):'')+'</div></div></details>';
    }).join('')+'</div>');
  }
  function projectPage() {
    const p = project(route.p), tab = route.tab || 'overview';
    const rCount = ownedResources().filter(r => r.p === p.id).length;
    const tasks=projectTasks(p.id), active=tasks.some(t=>t.state==='running');
    const state=active?'推进中':tasks.some(t=>!['done','cancelled'].includes(t.state))?'有待跟进任务':tasks.length?'当前工作已收尾':'尚无任务';
    const top = '<header class="project-command-head"><div class="project-command-info"><div class="project-heading"><span class="project-sign '+(p.id==='o'?'one':'')+'" aria-hidden="true">'+esc(p.mark)+'</span><div><div class="title-row"><h1>'+esc(p.name)+'</h1>'+pill(state,active?'live':'')+'</div><p>'+esc(p.goal)+'</p></div></div><div class="heading-tools"><span>'+esc(p.origin)+'</span>'+(rCount ? more({screen:'resources',p:p.id},'关联资源 '+rCount) : '')+'</div></div>'+link({screen:'home',composeProject:p.id,focusTalk:true},icon('plus')+'在此项目发起委托','primary')+'</header>';
    let panel;
    if (tab === 'overview') panel = '<div data-project-layout>'+projectLayout(p,designId())+'</div>'+projectOverview(p);
    if (tab === 'knowledge') panel = knowledgePage(p);
    if (tab === 'tasks') panel = tasksPage(p.id);
    if (tab === 'timeline') panel = timelinePage(p);
    if (tab === 'decisions') panel = decisionsPage(p);
    if (tab === 'assets') {
      const list = projectDeliveries(p.id);
      panel = block('项目产物',list.length ? '<div class="rows">'+list.map(a => row(ar(a.id),a.title,a.summary+(a.p!==p.id?' · 来自 '+pName(a.p):''),pill(a.kind))).join('')+'</div>' : empty('项目的交付产物会在这里归集。'));
    }
    const returnToSearch=trail.at(-1)?.screen==='search'?act('back','‹ 返回查找结果','back'):'';
    return returnToSearch+top+tabs('project',tab,panel || '');
  }
  function reviewActions(t) {
    if (conflictsWithBaseline(t)) return '<div class="notice"><strong>当前有效产物已更新</strong><p>先对照当前有效内容重新核对本次改动，保留原候选稿和前次验收记录。</p><div>'+act('recheck','基于当前产物重新核对','action',t.id)+'</div></div>';
    if (route.form!=='return') return '<div class="actions">'+act('accept','验收通过','primary',t.id)+act('return-form','退回修改','action',t.id)+'</div>';
    return '<form class="form" data-form="return" data-task="'+esc(t.id)+'"><label class="field">修改意见<textarea name="note" maxlength="180" required placeholder="写下需要调整的地方"></textarea></label><div class="actions"><button class="primary" type="button" data-act="local-submit">提交修改意见</button>'+act('close-form','取消')+'</div><span class="form-error" role="alert"></span></form>';
  }
  function collectedFrom(a,v) {
    return store.collectedKnowledge.filter(k=>k.p===a.p && k.asset===a.id && k.ver===v.id && k.section===v.section);
  }
  function assetKnowledgeActions(a,v) {
    const p=project(a.p);if (!p) return '';
    const entries=collectedFrom(a,v),current=currentVersion(a)?.id===v.id;
    const read=entries.length===1?more(kRoute(editions(entries[0]).at(-1),true),'查看已收录知识'):
      entries.length?more({...ar(a.id,v.id),form:'collected-knowledge'},'查看已收录知识 · '+entries.length+' 条'):'';
    if (!current) return read;
    const collect=link({...ar(a.id,v.id),form:'asset-knowledge'},icon('book-open')+(entries.length?'继续提炼':'提炼为项目知识'),'more');
    const source='asset:'+a.id;
    const matches=watchList().filter(w=>w.source===source);
    const watch=matches.find(isWatchLive) || matches.find(w=>w.mode!=='ended');
    const track=watch?more(autoPage('watch',watch.id),'查看版本关注'):
      more(autoPage('watch',null,{form:'new',draft:{title:a.title+'的验收版本',source}}),'关注验收版本');
    return read+collect+track;
  }
  function assetKnowledgeForm(a,v) {
    const p=project(a.p);
    if (!p) return '';
    if (route.form==='collected-knowledge') {
      const links=collectedFrom(a,v).map(entry=>{const k=editions(entry).at(-1);return link(kRoute(k,true),esc(k.title),'row','aria-label="'+esc(k.title)+'"');}).join('');
      return block('本段已收录知识','<div class="rows">'+links+'</div>',link(ar(a.id,v.id),'收起','more'));
    }
    if (route.form!=='asset-knowledge' || currentVersion(a)?.id!==v.id) return '';
    const topics=[...p.topics,'工作规则'];
    return '<form class="form asset-knowledge-form" data-form="asset-knowledge" data-ver="'+esc(v.id)+'"><h3>收录到「'+esc(p.name)+'」</h3>'+
      '<p class="caption">依据《'+esc(a.title)+'》 '+esc(v.name)+' · '+esc(v.section)+'</p>'+
      field('知识标题','<input required maxlength="65" name="title" value="'+esc(v.section.slice(0,65))+'">')+
      field('知识内容','<textarea name="body" required maxlength="360">'+esc(v.para.slice(0,360))+'</textarea>')+
      field('知识目录','<select name="topic">'+topics.map((name,i)=>opt(String(i),name,String(topics.length-1))).join('')+'</select>')+
      '<div class="actions">'+act('local-submit','收录到项目','primary')+link(ar(a.id,v.id),'取消','more')+'</div><span class="form-error" role="alert"></span></form>';
  }
  function collectAssetKnowledge(form,values,error) {
    const a=route.screen==='asset' && asset(route.id),v=a?.versions.find(x=>x.id===form.dataset.ver),p=a && project(a.p);
    if (!p || !v) return;
    if (currentVersion(a)?.id!==v.id) {error('产物已更新，请对照当前有效版本收录。');return;}
    const title=String(values.get('title') || '').trim(),body=String(values.get('body') || '').trim(),topic=Number(values.get('topic'));
    if (!title || !body || !Number.isInteger(topic) || topic<0 || topic>p.topics.length) {error('请填写标题、知识内容并选择目录。');return;}
    let entry=collectedFrom(a,v).find(k=>editions(k).at(-1).title===title);
    if (entry && editions(entry).at(-1).body!==body) {error('本段已收录同名知识，可以更正原条目或另取标题。');return;}
    if (!entry) {
      entry={id:'knowledge-'+crypto.randomUUID(),p:p.id,title,body,topic,use:p.name+' 项目',asset:a.id,ver:v.id,section:v.section,task:v.task,collected:true};
      entry.at=addEvent(p.id,'知识收录','从《'+a.title+'》'+v.name+'收录「'+title+'」','knowledge',entry.id);
      store.collectedKnowledge.push(entry);
    }
    openFolders.set('topic:'+p.id+':'+kTopic(entry),true);openFolders.set('library:'+p.id,true);
    navigate(kRoute(editions(entry).at(-1),true),'replace');announce('已收录到项目知识');
  }
  function assetPage() {
    const a = asset(route.id), v = a.versions.find(x => x.id === route.ver) || currentVersion(a) || a.versions[0];
    const t=task(v.task);
    const facts=deliveryFacts(t);
    const review=t.state==='review' && t.ver===v.id ? '<div class="read-section"><h3>按任务目标验收</h3><p>'+esc(facts.criterion)+'</p>'+evidenceBlock(facts)+reviewActions(t)+'</div>' : '';
    const current=currentVersion(a),other=current?.id!==v.id?current:a.versions.find(x=>x.id!==v.id && Number(x.id.slice(1))<Number(v.id.slice(1))) || a.versions.find(x=>x.id!==v.id);
    const compare=other?act('compare-version',route.compare?'收起对比':'对比版本','action','','aria-expanded="'+!!route.compare+'"'):'';
    const diff=other && route.compare?'<div class="version-diff">'+[other,v].map(x=>'<section><div class="group-title"><h3>'+esc(x.name)+'</h3>'+pill(...versionStatus(a,x))+'</div><p>'+esc(x.para)+'</p></section>').join('')+'</div>':'';
    const passageAction='<div class="passage-actions">'+(t.state==='cancelled'?'':act('ask-passage',icon('message-circle')+'问这段','more',v.id))+assetKnowledgeActions(a,v)+'</div>'+assetKnowledgeForm(a,v);
    const conversation=route.talk?taskConversation(t,null,passageContext(t)):'';
    const versions = a.versions.map(item => link(ar(a.id,item.id),esc(item.name)+' · '+esc(versionStatus(a,item)[0]),'action','aria-pressed="'+(item.id===v.id)+'"')).join('');
    return back()+pageHeading(a.title,a.summary)+'<div class="article"><div class="meta">'+esc(a.kind)+' · '+(a.p?link(pr(a.p),esc(pName(a.p)),'link'):esc(pName(a.p)))+'</div><div class="version-bar" aria-label="版本记录"><h3>版本记录</h3>'+versions+compare+'</div>'+diff+'<div class="doc"><div class="group-title"><h2>'+locatedText(v.section,'asset-section')+'</h2>'+pill(...versionStatus(a,v))+'</div><p class="asset-text" data-passage>'+locatedText(v.para,'asset-body')+'</p>'+passageAction+reportEvidence(t)+businessSources(t)+formattedDelivery(t,v.layout)+'</div>'+conversation+'<div class="read-section"><h3>本次变化</h3><p>'+locatedText(v.change,'asset-change')+'</p></div>'+review+'<div class="reference"><h3>来源任务</h3>'+more(dt(v.task),t.title)+'</div>'+(t.state==='done'?generatedFrom(t):'')+'</div>';
  }
  function evidenceBlock(facts) {
    return '<div class="read-section"><h3>验证依据</h3><p>'+esc(facts.check)+'</p><details class="check-note"><summary>查看检查记录</summary><p>'+esc(facts.proof)+'</p></details></div><div class="read-section"><h3>遗留问题</h3><p>'+esc(facts.open)+'</p></div>';
  }
  function taskEnvironment(t,person) {
    return members(t).find(m=>m.name===person)?.env || '云端工作环境';
  }
  const workerDest=(t,name,step) => dt(t.id,{tab:'progress',person:name,...(step!=null?{step:String(step)}:{})});
  function sourceFor(t,person) {
    const provided=(store.taskMaterials[t.id] || []).filter(m=>m.kind==='file' || (canAttach(resourceById(m.id)) && !inputIssueFor(t,m.id)));
    if (provided.length) return {label:provided.map(m=>'《'+m.name+'》').join('、')};
    const ref=usedSources(t,person).find(item=>asset(item.id));
    return ref?{id:ref.id,ver:ref.ver,section:ref.section,label:'《'+asset(ref.id).title+'》'+ref.ver.toUpperCase()}:null;
  }
  function runFor(t,persist=false,fresh=false) {
    if (store.runs[t.id]) return store.runs[t.id];
    const base=seedEvents.filter(e=>(e[4]==='task' && e[5]===t.id) || (e[4]==='asset' && e[5]===t.asset && e[6]===t.ver)).map(e=>e[1]).sort().at(-1);
    const at=t.created || base || ('2026-'+(t.date || '12.01').replace('.','-')+' 09:30');
    const record=initialRun(t,basePlan(t),sourceFor(t,t.worker),at,fresh);
    if (persist) store.runs[t.id]=record;
    return record;
  }
  function planSteps(t) {
    const run=store.runs[t.id];
    return run?.plan.length?stageRows(run,t.state):basePlan(t);
  }
  function activateWorker(t,person) {
    if (!t || !taskPeople(t).includes(person)) return;
    const run=runFor(t,true);
    if (t.state==='running' && !run.nextAt) run.nextAt=Date.now()+stepInterval;
  }
  function registerRun(t) {
    if (t.state==='running' && taskPeople(t).length) {
      const run=runFor(t,true,true);
      run.nextAt=Date.now()+stepInterval;
    }
  }
  function recordLifecycle(t,kind,at,label) {
    if (!t) return;
    const run=store.runs[t.id];
    if (!run?.plan.length) return;
    const index=Math.min(Math.floor(run.cursor/2),run.plan.length-1),stage=run.plan[index];
    if (kind==='提交验收') {
      run.cursor=run.plan.length*2;run.nextAt=0;
      recordAction(run,at,run.plan.at(-1).person,run.plan.length-1,'delivery','已提交候选结果',label,t.asset && t.ver?{id:t.asset,ver:t.ver}:null);
    } else if (kind==='验收通过') {
      run.nextAt=0;
      recordAction(run,at,run.plan.at(-1).person,run.plan.length-1,'accepted','发起人已验收',label);
    } else if (['取消任务','暂停任务','执行失败','等待设备','授权未获准','恢复执行','重新执行','启动任务','授权通过'].includes(kind)) {
      run.nextAt=t.state==='running'?Date.now()+stepInterval:0;
      recordAction(run,at,stage.person,index,'state',kind,label);
    }
  }
  function applyRunInput(run,index,position=0) {
    const [input]=run.inputs.splice(position,1);
    const upcoming=run.plan.findIndex((s,i)=>i>=index && s.person===input.person);
    const target=upcoming>=0?upcoming:run.plan.findLastIndex(s=>s.person===input.person);
    const file=input.file?'引用附件《'+input.file.name+'》。'+(input.file.excerpt?'摘录为“'+input.file.excerpt.slice(0,140)+'”。':''):'';
    const ref=input.ref && asset(input.ref.id);
    const detail='本轮核对已纳入“'+input.q+'”。'+file+(ref?'引用《'+ref.title+'》'+input.ref.ver.toUpperCase()+'。':'');
    const event=recordAction(run,nextStamp(),input.person,target<0?index:target,'context','已采用你的补充',detail,input.ref);
    if (input.turnAt) event.turnAt=input.turnAt;
  }
  function advanceWorker(t) {
    if (!t || t.state!=='running' || localWait(t)) return false;
    const run=runFor(t,true),index=Math.min(Math.floor(run.cursor/2),run.plan.length-1),stage=run.plan[index];
    if (!stage) return false;
    const pending=run.inputs.findIndex(input=>input.person===stage.person || !run.plan.slice(index).some(s=>s.person===input.person));
    if (pending>=0) applyRunInput(run,index,pending);
    else if (run.cursor<run.plan.length*2) {
      const phase=run.cursor%2?'result':'start',fact=actionEvidence(t,stage,phase,sourceFor(t,stage.person));
      recordAction(run,nextStamp(),stage.person,index,phase,fact.label,fact.detail,fact.ref);
      run.cursor++;
    } else {
      submitResult(t);
      return true;
    }
    run.nextAt=Date.now()+stepInterval;
    return true;
  }
  function paintLive() {
    if (inWorkbench()) {render();return;}
    const field=document.activeElement;
    if (field && root.contains(field) && field.matches('input,textarea,select')) {
      const t=route.person && task(route.id),feed=root.querySelector('.execution-feed');
      if (t && feed) {
        const bottom=feed.scrollHeight-feed.clientHeight-feed.scrollTop<32;
        const position=feed.scrollTop,open=[...feed.querySelectorAll('details[open][data-event-key]')].map(el=>el.dataset.eventKey);
        feed.innerHTML=workerFeed(t,route.person);
        for (const el of feed.querySelectorAll('[data-event-key]')) if (open.includes(el.dataset.eventKey)) el.open=true;
        feed.scrollTop=bottom?feed.scrollHeight:position;
        const assignment=assignmentFor(t,route.person);
        const state=root.querySelector('.worker-live-state');if(state) state.innerHTML=pill(assignment.label,assignment.tone);
        const hint=root.querySelector('.worker-current');if(hint) hint.textContent=assignment.detail;
        if (!assignment.active) root.querySelector('[data-act="advance-worker"]')?.remove();
      }
      if (field.closest('.talk-composer,.main-composer')) {
        const copy=document.createElement('template');
        if (route.screen==='task') {
          copy.innerHTML=taskPage();
          for (const selector of ['.task-detail-head','#cw-pane']) {
            const existing=content.querySelector(selector),updated=copy.content.querySelector(selector);
            if (existing && updated) existing.replaceWith(updated);
          }
        } else if (route.screen==='home') {
          copy.innerHTML=homePage();
          for (const selector of ['.dialogue','.board']) {
            const existing=content.querySelector(selector),updated=copy.content.querySelector(selector);
            if (existing && updated) existing.replaceWith(updated);
          }
        }
      }
      return;
    }
    const feed=root.querySelector('.execution-feed'),pos=feed?.scrollTop || 0,bottom=!feed || feed.scrollHeight-feed.clientHeight-pos<32;
    const details=feed?[...feed.querySelectorAll('details[open]')].map(x=>x.dataset.eventKey):[];
    render();
    const freshFeed=root.querySelector('.execution-feed');
    if (freshFeed) {
      for(const d of freshFeed.querySelectorAll('details')) if(details.includes(d.dataset.eventKey)) d.open=true;
      freshFeed.scrollTop=bottom?freshFeed.scrollHeight:pos;
    }
  }
  function scheduleSimulation() {
    const tick=()=>{
      if (document.hidden) return;
      let initialized=false;
      for (const raw of store.tasks) {
        if (!store.runs[raw.id] && task(raw.id)?.state==='running') {registerRun(task(raw.id));initialized=true;}
      }
      const due=Object.keys(store.runs).filter(id=>store.runs[id].nextAt && store.runs[id].nextAt<=Date.now() && task(id)?.state==='running');
      const advanced=due.map(id=>advanceWorker(task(id)));
      if (initialized || advanced.includes(true)) {save();paintLive();}
    };
    window.setInterval(()=>{
      if (document.hidden) return;
      if (navigator.locks) navigator.locks.request(storageKey+'.runner',{ifAvailable:true},lock=>{if(lock) tick();}).catch(()=>{});
      else tick();
    },1200);
  }
  function basePlan(t) {
    if (t.state==='dispatch') return [];
    if (t.crew?.length>1) {
      const submitted=['done','review'].includes(t.state);
      const steps=t.crew.map((m,i)=>[m.duty,m.name,submitted?'已完成':i?'等待上一步':statuses[t.state][0],i?'使用上一步的核对结论与已确认来源。':'按本次引用资料核对原文、字段与示例。']);
      steps.push(['人工验收','我',t.state==='done'?'已通过':t.state==='review'?'等我验收':'等待交付','核对本次交付的内容和来源。']);return steps;
    }
    const detail=examples[t.id] || {}, plan=detail.plan;
    if (plan) return plan.map(([label,owner,state,note])=>{
      if (['review','done'].includes(t.state)) state='已完成';
      else if (state==='进行中' && t.state!=='running') state=statuses[groupState(t.state)][0];
      return [label,owner,state,note];
    });
    const active=t.state==='running';
    const submitted=['review','done'].includes(t.state);
    const stage=active && t.asset && t.ver?'按反馈修订交付':'执行并核对结果';
    return [
      ['确认目标与资料',t.worker,t.state==='pending'?'待开始':'已记录',t.reference?'已关联项目参考资料。':'使用本任务的目标和补充要求。'],
      [stage,t.worker,submitted?'已完成':active?'进行中':statuses[groupState(t.state)][0],detail.checkpoint?'已保留'+detail.checkpoint+'。':'执行结果和补充说明保存在本任务。'],
      ['人工验收','我',t.state==='done'?'已通过':t.state==='review'?'等我验收':'等待交付','对照目标、交付与验证记录作出验收决定。']
    ];
  }
  function fromTask(t,dest) {
    const origin=route.screen==='task' && route.id===t.id?route:dt(t.id,{tab:'progress'});
    return {...dest,returnTo:workspaceUrl(origin)};
  }
  function taskControls(t) {
    const controls=[];
    if (t.state==='resource') controls.push(more(fromTask(t,agentRoute('resources',unavailableInput(t).id)),'处理资源授权'));
    if (t.state==='environment') {const issue=localWait(t);controls.push(more(fromTask(t,agentRoute('devices',issue.device.id)),issue.tool?'去接入 '+issue.tool:'查看设备并恢复连接'));}
    if (t.state==='dispatch') {
      controls.push(more(t.dispatch.dest?.tab==='resources'?fromTask(t,t.dispatch.dest):t.dispatch.dest,t.dispatch.code==='data'?'查看企业授权范围':'查看可用范围'));
      if (t.dispatch.code==='data') controls.push(act('staff-narrow','按华东 11 月订单与收入汇总查询','primary'));
      else if (t.dispatch.code==='scope') controls.push(act('staff-directory','允许本任务只读此目录','primary'));
      else controls.push(act('staff-retry','重新分派','primary'));
      if (t.dispatch.requested && t.dispatch.code==='worker') controls.push(act('staff-auto','改由 Cimi One 选择','action'));
    }
    if (t.state==='pending') controls.push(act('start','启动任务','primary',t.id));
    if (t.state==='running') {
      controls.push(act('pause','暂停任务','action',t.id));
      controls.push(act('resubmit',t.ver || (store.results[t.id] || []).length?'模拟 Worker 再次交付':'模拟 Worker 提交结果','action',t.id));
    }
    if (t.state==='paused') controls.push(act('resume','恢复执行','primary',t.id));
    if (t.state==='failed') controls.push(act('retry-task','从保留步骤重试','primary',t.id));
    if (t.state==='review' || t.state==='done') controls.push(more(dt(t.id,{tab:'delivery'}),'查看交付与验收'));
    if (t.state==='access') controls.push(act('grant','允许本次读取','primary',t.id),act('deny','拒绝本次申请','action',t.id));
    if (t.state==='blocked') controls.push(act('alternate','改用已授权的产品蓝图','primary',t.id));
    if (t.state==='choose') controls.push(...t.options.map(value=>act('choose',esc(value),'action',value)));
    if (t.state==='clarify') return '<form class="form" data-form="clarify"><label class="field">评审听众<textarea name="note" maxlength="180" required></textarea></label><div>'+act('local-submit','提交说明','primary')+'</div><span class="form-error" role="alert"></span></form>';
    return controls.length?'<div class="actions">'+controls.join('')+'</div>':'';
  }
  function taskSettings(t) {
    if (['done','cancelled'].includes(t.state)) return '';
    const priority=store.priorities[t.id] || '普通';
    const priorityField='<label class="field">优先级<select class="small-select" data-change="priority">'+['高','普通','低'].map(s=>'<option '+(priority===s?'selected':'')+'>'+s+'</option>').join('')+'</select></label>';
    const cancel=route.form==='cancel' ? '<div><p>取消会停止剩余步骤，已有记录和中间结果可以继续查阅。</p><div class="actions">'+act('cancel-task','确认取消任务','action',t.id)+act('close-form','继续保留任务','more')+'</div></div>' : act('cancel-form','取消任务','action',t.id);
    return '<details class="task-options" '+(route.form==='cancel'?'open':'')+'><summary>任务设置</summary><div>'+priorityField+cancel+'</div></details>';
  }
  function taskProgress(t,inspector=false) {
    let summary=taskSummary(t);
    if (t.state==='access') summary='申请只读访问《Cimi One 评审记录》，仅在本任务内核对已有决定。';
    if (t.state==='blocked') summary='本次读取授权已拒绝，可以指定已授权的产品蓝图继续工作。';
    const stage='<section class="summary-line"><h2>当前进展</h2><p>'+esc(summary)+'</p>'+taskControls(t)+'</section>';
    const run=runFor(t);
    const steps=planSteps(t).map(([name,owner,state,note],index)=>{
      const latest=run.events.filter(e=>e.person===owner && e.step===index && e.cycle===run.cycle).at(-1);
      const jump=owner==='我'?'':link(workerDest(t,owner,index),'查看执行','link','aria-label="查看执行 · '+esc(name)+' · '+esc(owner)+'"');
      return '<li class="execution-step"><div class="block-head"><strong>'+esc(name)+'</strong>'+pill(state,state==='进行中'?'info':state==='已完成'?'live':'')+'</div>'+
        '<div class="meta"><span>'+esc(owner)+'</span>'+(latest?'<time>'+esc(timeLabel(latest.at))+'</time>':'')+jump+'</div><p>'+esc(latest?.detail || note)+'</p></li>';
    }).join('');
    const supporting=localUse(t)+taskFormatPrompt(t)+(crewReason(t) && t.state!=='dispatch'?'<div class="read-section"><h3>分派依据</h3><p>'+esc(crewReason(t))+'</p></div>':'');
    const timeline=steps?'<div class="read-section"><h3>执行时间线</h3><ol class="stage-list">'+steps+'</ol></div>':'';
    return '<div class="task-sheet">'+stage+(inspector?timeline+supporting:supporting+timeline)+taskSettings(t)+'</div>';
  }
  function revisionEntry(t) {
    if (route.form==='revision') return '<form class="form" data-form="revision"><label class="field">本轮修订要求<textarea name="note" maxlength="180" required placeholder="希望在已验收的结果上改什么"></textarea></label><div class="actions">'+act('local-submit','创建修订任务','primary')+act('close-form','取消')+'</div><span class="form-error" role="alert"></span></form>';
    return act('revision-form','发起关联修订','action',t.id);
  }
  function taskDelivery(t) {
    const facts=deliveryFacts(t), done=t.state==='done', review=t.state==='review';
    const info='<div class="read-section"><h3>验收标准</h3><p>'+esc(facts.criterion)+'</p></div>';
    const a=t.asset && asset(t.asset), ver=store.receipts[t.id]?.ver || t.ver;
    const out=a && ver ? row(ar(a.id,ver),a.title,done?'打开本任务验收时的交付':'打开本轮交付内容',pill(a.kind)) : '';
    const earlier=(store.results[t.id] || []).at(-1);
    if (!done && !review) {
      const prev=t.parent ? more(dt(t.parent,{tab:'delivery'}),'查看原任务的验收结果') : '';
      return '<div class="task-sheet">'+info+'<p class="caption">'+(out || earlier?'上次交付保存在任务记录中。':'当前尚未提交待验收结果。')+'</p>'+out+(earlier?'<p>'+esc(earlier.text)+'</p>':'')+prev+more(dt(t.id,{tab:'progress'}),'查看任务进展')+'</div>';
    }
    const acceptedEvent=done && taskEvents(t).find(e=>['验收通过','产物归集'].includes(e[2]));
    const when=store.receipts[t.id]?.at || acceptedEvent?.[1] || '';
    const filed=acceptedEvent && project(acceptedEvent[0])?more(pr(acceptedEvent[0],'timeline',{eventAt:acceptedEvent[1]}),'查看本次归集'):'';
    const receipt=done?'<div class="meta">'+pill('验收通过','live')+'<span>验收人　我</span>'+(when?'<time>'+esc(timeLabel(when))+'</time>':'')+filed+'</div>':'';
    const children=allTasks().filter(x=>x.parent===t.id);
    const revisions=children.map(k=>more(dt(k.id),'关联修订 · '+k.title)).join('');
    const openKnowledge=done && pendingRules(t.p).some(k=>k.task===t.id) ? more(pr(t.p,'knowledge'),'查看从本次交付提炼的知识') : '';
    return '<div class="task-sheet">'+receipt+info+'<div class="read-section"><h3>本次交付</h3><p>'+esc(facts.summary)+'</p>'+out+(!a?formattedDelivery(t,earlier?.layout):'')+'</div>'+businessSources(t)+evidenceBlock(facts)+
      (review?reviewActions(t):'<div class="reference">'+revisionEntry(t)+revisions+openKnowledge+'</div>')+(done?generatedFrom(t):'')+'</div>';
  }
  function talkVersion(t,anchor) {
    const id=anchor?.id || t.asset, ver=anchor?.ver || store.receipts[t.id]?.ver || t.ver;
    const a=id && asset(id), v=a?.versions.find(item=>item.id===ver);
    return v?{a,v}:null;
  }
  function passageContext(t) {
    if (route.screen!=='asset' || !route.talk) return null;
    const picked=talkVersion(t,{id:route.id,ver:route.ver});
    if (!picked || picked.v.task!==t.id) return null;
    const quote=route.quote && picked.v.para.includes(route.quote)?route.quote:picked.v.para;
    return {id:picked.a.id,ver:picked.v.id,section:picked.v.section,quote:quote.slice(0,180)};
  }
  function talkDraftKey(t,person,anchor) {
    return JSON.stringify([t.id,person || '',anchor?.ver || '',anchor?.quote || '']);
  }
  function talkSource(ref,label='依据') {
    const a=ref && asset(ref.id), v=a?.versions.find(item=>item.id===ref.ver);
    return v?more(ar(a.id,v.id),label+' · '+a.title+' '+v.name+(ref.section?' · '+ref.section:'')):'';
  }
  function talkTurn(m,person) {
    const when=m.at?timeLabel(m.at):'';
    const quote=m.anchor?.quote?'<blockquote class="talk-quote">'+esc(m.anchor.quote)+'</blockquote>':'';
    const refs=talkSource(m.ref,'引用');
    const sources=talkSource(m.cite);
    const decisionLink=m.decision && decision(m.decision)?more(dr(decision(m.decision)),'决策 · '+decision(m.decision).title):'';
    const trace=m.execution && task(m.execution.id);
    const step=trace?more(workerDest(trace,m.execution.person,m.execution.step),'查看这一步'):'';
    const record=m.record && task(m.record)?more(dt(m.record,{tab:'records'}),'查看任务核对记录'):'';
    const child=m.child && task(m.child);
    const action=child?more(dt(child.id,{tab:'progress'}),'查看修订任务 · '+child.title):'';
    return '<div class="message user"><small>我 · '+esc(when)+'</small>'+quote+'<p>'+esc(m.q)+'</p>'+refs+(m.file?'<details><summary>'+icon('paperclip')+esc(m.file.name)+'</summary><p>'+esc(m.file.excerpt || '已附上文本资料。')+'</p></details>':'')+'</div>'+
      '<div class="message"><small>'+esc(m.by || person || 'Cimi One')+'</small><p>'+esc(m.answer)+'</p>'+
      (sources || decisionLink || action || record || step?'<div class="talk-related">'+sources+decisionLink+record+step+action+'</div>':'')+'</div>';
  }
  function assignmentFor(t,person) {
    return workerAssignment(t,person,planSteps(t),taskSummary(t));
  }
  function adoption(t,person,run,turn) {
    const used=run.events.find(e=>e.turnAt===turn.at && e.person===person);
    if (used) return '<div class="input-status">'+pill('已采用','live')+more({...workerDest(t,person,used.step),cycle:used.cycle,eventAt:used.at},'定位采用记录')+'</div>';
    if (run.inputs.some(input=>input.turnAt===turn.at && input.person===person))
      return '<div class="input-status">'+(t.state==='cancelled'?pill('任务已取消'):pill('待采用','wait'))+'</div>';
    return '';
  }
  function workerFeed(t,person) {
    const run=runFor(t);
    const onlyTalk=route.feed==='talk';
    const entries=(onlyTalk?[]:run.events.filter(e=>e.person===person)).map((e,i)=>({
      at:e.at,html:'<li class="exec-event" data-cycle="'+e.cycle+'" data-step="'+e.step+'" data-event-at="'+esc(e.at)+'"><time>'+esc(timeLabel(e.at))+'</time><div><strong>'+esc(e.label)+'</strong>'+
        '<details data-event-key="'+esc(e.at+'-'+i)+'"><summary>执行明细</summary><p>'+esc(e.detail)+'</p>'+talkSource(e.ref,e.kind==='delivery'?'交付':'来源')+'</details></div></li>'
    }));
    for (const m of taskThread(t,person)) entries.push({at:m.at,html:'<li class="feed-turn">'+talkTurn(m,person)+adoption(t,person,run,m)+'</li>'});
    entries.sort((a,b)=>a.at.localeCompare(b.at));
    return entries.map(e=>e.html).join('') || '<li class="empty">'+(onlyTalk?'还没有对话。可以在下方提问或补充要求。':'等待这位 Worker 接手。')+'</li>';
  }
  function stageNavigator(t,run) {
    if (!run.plan.length) return '';
    const stages=run.plan.map((stage,index)=>{
      const event=run.events.findLast(e=>e.cycle===run.cycle && e.step===index && e.person===stage.person);
      const label='<small>'+String(index+1).padStart(2,'0')+'</small>'+esc(stage.title);
      if (!event) return '<span class="stage-future">'+label+'</span>';
      return link({...workerDest(t,stage.person,index),cycle:event.cycle,eventAt:event.at},label,'stage-link',
        'aria-label="查看'+esc(stage.person)+'的'+esc(stage.title)+'记录"');
    });
    return '<nav class="studio-stages design-only" aria-label="按执行步骤定位">'+stages.join('')+'</nav>';
  }
  function workerNotebook(t,person) {
    const inputs=usedSources(t,person).filter(ref=>asset(ref.id)).slice(0,3);
    const related=t.p?knowledge(t.p).filter(k=>k.task===t.id || (k.asset && inputs.some(ref=>ref.id===k.asset))).slice(0,3):[];
    return '<aside class="worker-notebook" aria-label="本次工作资料"><h3>本次工作资料</h3>'+
      (inputs.map(ref=>link(ar(ref.id,ref.ver),icon('file-text')+esc(asset(ref.id).title),'note-ref')).join('') || '<p>暂无引用产物</p>')+
      (related.length?'<h3>相关知识</h3>'+related.map(k=>link(kr(k),esc(k.title),'note-ref')).join(''):'')+
      (t.p?more(pr(t.p),'打开项目'):'')+'</aside>';
  }
  function workerWindow(t,person,center=false) {
    const run=runFor(t),assignment=assignmentFor(t,person),canAdvance=assignment.active;
    const filter=(key,label)=>act('worker-feed',label,'feed-choice',key,'aria-pressed="'+((route.feed || 'all')===key)+'"');
    const filters='<div class="feed-filters" role="group" aria-label="工作记录显示范围">'+filter('all','全部记录')+filter('talk','只看对话')+'</div>';
    const controls=center?act('worker-close','<span aria-hidden="true">‹</span>'+'返回主对话','action return-main'):
      act('worker-expand',icon(route.expanded?'minimize-2':'maximize-2'),'icon-btn','', 'aria-label="'+(route.expanded?'收回到右侧':'展开为整页')+'"')+
      act('worker-close',icon('x'),'icon-btn','','aria-label="关闭 Worker 窗口"');
    return '<section class="worker-window" aria-labelledby="cw-worker-name"><header class="worker-head"><div class="worker-headline"><span class="window-label">'+icon('bot')+'Worker 工作窗口</span><div class="actions">'+controls+
      '</div></div><div class="title-row"><h2 id="cw-worker-name" tabindex="-1">'+esc(person)+'</h2><span class="worker-live-state">'+pill(assignment.label,assignment.tone)+'</span></div>'+
      '<p>'+esc(t.title)+'</p><div class="meta">'+esc(taskEnvironment(t,person))+(run.cycle>1?' · 第 '+run.cycle+' 轮执行':'')+'</div>'+materialLinks(store.taskMaterials[t.id],'委托资料',t)+filters+stageNavigator(t,run)+'</header>'+
      '<div class="worker-stage"><span class="worker-current">'+esc(assignment.detail)+'</span>'+(canAdvance?act('advance-worker','模拟下一步','more',t.id):'')+'</div>'+
      (center?workerNotebook(t,person):'')+'<ol class="execution-feed" aria-label="执行和对话时间线">'+workerFeed(t,person)+'</ol><footer class="worker-footer">'+taskConversation(t,person)+'</footer></section>';
  }
  function focusRoute() {
    const feed=root.querySelector('.execution-feed');
    const chat=chatFor();
    if (feed && chat) {
      root.querySelector('#cw-worker-name')?.focus({preventScroll:true});
      const run=runFor(chat.t);
      const matches=[...feed.querySelectorAll('.exec-event')].filter(el=>Number(el.dataset.cycle)===Number(route.cycle || run.cycle) && Number(el.dataset.step)===Number(route.step));
      const chosen=route.step!=null?(matches.find(el=>el.dataset.eventAt===route.eventAt) || matches[0]):null;
      if (chosen) {chosen.querySelector('details')?.setAttribute('open','');chosen.scrollIntoView({block:'nearest'});}
      else feed.scrollTop=feed.scrollHeight;
    } else if (route.focusTalk) focusTalk();
  }
  function closeWorker() {
    const dest={...route};
    delete dest.person;delete dest.step;delete dest.cycle;delete dest.eventAt;delete dest.expanded;delete dest.focusTalk;
    if (inWorkbench()) dest.side='center';
    if (integrated()) {dest.chatJob='';delete dest.chatAs;delete dest.feed;}
    navigate(dest,'replace');
    const trigger=[...content.querySelectorAll('[data-go]')].find(el=>el.dataset.go===drawerFocus);
    const fallback=inWorkbench()?content.querySelector('#cw-chat'):content.querySelector('.talk-jump');
    (trigger?.checkVisibility()?trigger:fallback)?.focus({preventScroll:true});
    drawerFocus=null;
  }
  function focusTalk() {
    const chat=chatFor();
    const field=chat?root.querySelector('#cw-worker-input'):route.screen==='home' || inWorkbench()?content.querySelector('#cw-chat'):content.querySelector('textarea[data-talk-draft]');
    if (field) field.focus({preventScroll:!!chat});
  }
  function taskConversation(t,person=null,anchor=null) {
    const onHome=route.screen==='home',onAsset=route.screen==='asset';
    const turns=person?taskThread(t,person):(store.taskTalk[t.id] || []);
    const archive=person===t.worker?(store.workerNotes[t.id] || []).filter(n=>n.kind==='我给 Worker 的补充要求'):[];
    const old=archive.map(n=>'<div class="doc"><small>我 · 此前补充</small><p>'+esc(n.text)+'</p></div>').join('');
    const recent=turns.slice(-3).map(m=>talkTurn(m,person)).join('');
    const earlier=old+turns.slice(0,-3).map(m=>talkTurn(m,person)).join('');
    const history=(earlier?'<details class="talk-history"><summary>更早的对话</summary><div class="talk-transcript">'+earlier+'</div></details>':'')+'<div class="talk-transcript">'+recent+'</div>';
    const tools=[];
    if (person || onAsset) tools.push(more(dt(t.id,{focusTalk:true}),'打开任务对话'));
    if (!onHome && !onAsset) tools.push(more({screen:'home',talkTask:t.id,focusTalk:true},'在主对话继续'));
    if (onHome) tools.push(more(dt(t.id,{tab:'progress'}),'查看进展'),act('release-talk','退出任务对话','more'));
    if (onAsset) tools.push(act('close-passage','收起','more'));
    const heading=person?'与'+person+'对话':'继续聊这项任务';
    const version=(anchor || ['done','review'].includes(t.state))?talkVersion(t,anchor):null;
    const scope='<div class="talk-scope"><span>'+esc(onHome || onAsset?t.title:person?taskEnvironment(t,person):'Cimi One')+'</span>'+
      (version?talkSource({id:version.a.id,ver:version.v.id},anchor?'选中段落':t.state==='done'?'已验收':'候选稿'):'')+'</div>';
    const draftKey=talkDraftKey(t,person,anchor),draft=talkDrafts.get(draftKey) || {};
    const choices=assetCatalog().filter(item=>item.p===t.resourceP && currentVersion(asset(item.id)));
    const attachment=person && t.state!=='done'?'<label class="attachment-button">'+icon('paperclip')+'<span>'+esc(draft.file?.name || '附上文件')+'</span><input type="file" name="localFile" accept=".md,.txt,.json,.csv,.yml,.yaml,.log" aria-label="给此 Worker 附上文本资料"></label>'+(draft.file?act('remove-talk-file','移除附件','more'):''):'';
    const ref=choices.length?'<details '+(draft.ref?'open':'')+'><summary>引用项目产物</summary><select aria-label="引用项目产物" name="ref"><option value="">选择产物</option>'+
      choices.map(a=>'<option value="'+esc(a.id)+'" '+(draft.ref===a.id?'selected':'')+'>'+esc(a.title)+'</option>').join('')+'</select></details>':'';
    const prompt=anchor?'针对这段内容提问，或写下希望如何修改…':t.state==='done'?'追问交付细节，或说说你希望怎么改…':'问进度、补资料，或直接写下修改要求…';
    const fieldId=person?'cw-worker-input':'cw-talk';
    const form=t.state==='cancelled'?'<p class="caption">任务已取消，对话记录可继续查阅。</p>':
      '<form class="talk-composer" data-form="task-talk" data-task="'+esc(t.id)+'" data-person="'+esc(person || '')+'">'+
      (anchor?'<blockquote class="talk-quote">'+esc(anchor.quote)+'</blockquote>':'')+
      '<label class="sr" for="'+fieldId+'">给'+esc(person || 'Cimi One')+'的任务消息</label><textarea id="'+fieldId+'" data-talk-draft="'+esc(draftKey)+'" name="note" maxlength="220" required placeholder="'+prompt+'">'+esc(person && inWorkbench()?'':draft.text || '')+'</textarea>'+
      '<div class="talk-tools">'+ref+attachment+act('local-submit',person?'发送给 Worker':'发送','primary')+'</div><span class="form-error" role="alert"></span></form>';
    if (person) return form;
    return '<section class="task-chat" aria-label="'+esc(heading)+'"><header class="talk-header"><h2 class="talk-heading">'+icon('messages-square')+esc(heading)+'</h2><div class="actions">'+tools.join('')+'</div></header>'+
      scope+history+form+'</section>';
  }
  function presentation(t) {
    const ctx=taskContext(t);
    const local=formatUses()[t.id];
    return {table:local?local.table!==false:ctx.prefs.some(m=>m.table),method:ctx.methods.includes('two-runs')};
  }
  function deliveryTable(t,layout) {
    if (!layout?.table) return null;
    const sample=layout.method;
    return {caption:sample?'核对样例 · 执行回调字段表验收记录':'本次交付核对表',
      headings:sample?['任务编号','执行编号','回调状态']:['核对项','内容'],
      rows:sample?[['T-18','R-01','失败'],['T-18','R-02','成功']]:[['委托目标',t.goal],['验收标准',deliveryFacts(t).criterion]]};
  }
  function formattedDelivery(t,layout) {
    const table=deliveryTable(t,layout);
    if (!table) return '';
    const cell=value=>locatedText(value,'asset-table');
    return '<table class="format-table"><caption>'+cell(table.caption)+'</caption><thead><tr>'+table.headings.map(h=>'<th scope="col">'+cell(h)+'</th>').join('')+'</tr></thead><tbody>'+
      table.rows.map(r=>'<tr>'+r.map(c=>'<td>'+cell(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  }
  function contextRecords(t) {
    const ctx=taskContext(t), once=formatUses()[t.id];
    const lines=[];
    const line=(label,text,dest)=>'<div class="context-line"><small>'+esc(label)+'</small>'+(dest?link(dest,esc(text),'link'):'<span>'+esc(text)+'</span>')+'</div>';
    for (const m of ctx.prefs) lines.push(line('记忆 · '+scopeName(m.scope),m.text,preference(m.id)?mr('personal',{entry:m.id}):null));
    if (once) lines.push(line('要求 · 仅本次任务',once.quote));
    for (const id of ctx.methods) {
      const x=methods.find(x=>x.id===id);
      if (x) lines.push(line('工作经验',x.title,mr('experience',{entry:id})));
    }
    for (const [p,id,rev] of ctx.facts) {
      const base=baseKnowledge(p).find(k=>k.id===id),k=base && editions(base)[rev];
      if (k) lines.push(line('项目知识 · '+pName(p),k.body,pr(p,'knowledge',{entry:k.id,kState:k.issue==='current'?'current':'history'})));
    }
    const editable=['running','pending','review'].includes(t.state);
    const hasTable=presentation(t).table;
    const projectHasTable=t.p && preferences().some(m=>m.state==='on' && m.scope===t.p && m.slot==='format' && usesTable(m.text));
    const localChoice=hasTable?act('local-plain','本次改用文字','action',t.id):act('local-table','仅本次用表格','action',t.id);
    const remember=t.p && !projectHasTable?act('project-table',once?'以后在本项目也用表格':'记为项目偏好','action',t.id):'';
    const settings=editable?'<details class="task-format"><summary>调整表格的适用范围</summary><div class="actions">'+localChoice+remember+'</div></details>':'';
    return '<section class="read-section task-context"><h3>实际采用的记忆与经验</h3>'+(lines.join('') || empty('本任务未记录采用的记忆或工作经验。'))+settings+'</section>';
  }
  function citedTaskNotes(t) {
    const notes=seedPreferences.map(m=>m.source).filter(s=>s?.tid===t.id);
    const choice=formatUses()[t.id];
    if (choice) notes.push(choice);
    if (oldDemo.tid===t.id) notes.push(oldDemo);
    for (const pref of preferences()) if (pref.confirmation?.tid===t.id) notes.push(pref.confirmation);
    const proof=methods.filter(x=>x.source===t.id).map(x=>'<div class="doc"><small>已验证的做法 · '+esc(x.at)+'</small><p>'+esc(x.proof)+'</p>'+more(mr('experience',{entry:x.id}),x.title)+'</div>').join('');
    if (!notes.length && !proof) return '';
    return '<section class="read-section"><h3>来源摘录</h3>'+notes.map(n=>'<div class="doc"><small>'+esc(n===oldDemo?'旧版走查记录':'我的原话')+' · '+esc(n.at)+'</small><p>'+esc(n.quote)+'</p></div>').join('')+proof+'</section>';
  }
  function taskRecords(t) {
    const src=usedSources(t).map(s=>'<div class="row"><div class="row-main">'+more(ar(s.id,s.ver),asset(s.id).title+' · '+s.section)+'<small>'+esc(s.by)+'</small></div></div>').join('');
    const links=allDecisions().filter(d=>d.task===t.id).map(d=>more(dr(d),d.title)).join('');
    const related=[];
    if (t.parent && task(t.parent)) related.push(more(dt(t.parent,{tab:'delivery'}),'原任务 · '+task(t.parent).title));
    for (const child of allTasks().filter(k=>k.parent===t.id)) related.push(more(dt(child.id),'后续修订 · '+child.title));
    const notes=(store.workerNotes[t.id] || []).map(n=>'<div class="doc"><small>'+esc(n.kind)+'</small><p>'+esc(n.text)+'</p></div>').join('');
    const chats=taskPeople(t).filter(person=>taskThread(t,person).length).map(person=>more(workerDest(t,person),person+' · 本任务对话')).join('');
    const events=taskEvents(t);
    const history=events.length?'<ol class="timeline">'+events.map(e=>'<li><time>'+esc(timeLabel(e[1]))+'</time><span class="event-note">'+esc(e[2])+'</span><p>'+esc(e[3])+'</p></li>').join('')+'</ol>':empty('本任务尚无执行事件。');
    return '<div class="task-sheet"><div class="read-section"><h3>原始委托</h3><p>'+locatedText(t.originalRequest || t.goal,'task-original')+'</p></div>'+(t.originalRequest?'<div class="read-section"><h3>已确认的执行范围</h3><p>'+esc(t.goal)+'</p></div>':'')+proactiveOrigin(t)+businessSources(t)+localUse(t)+crewRecords(t)+contextRecords(t)+citedTaskNotes(t)+materialLinks(store.taskMaterials[t.id],'本任务的委托资料')+'<div class="read-section"><h3>引用依据</h3>'+(src || empty('尚未引用项目资料。'))+'</div>'+
      (t.sourceAnchor?.quote?'<div class="read-section"><h3>本轮修订引用的原文</h3><blockquote class="talk-quote">'+esc(t.sourceAnchor.quote)+'</blockquote>'+talkSource(t.sourceAnchor,'原稿')+'</div>':'')+
      (links || related.length?'<div class="reference"><h3>关联决策与任务</h3>'+links+related.join('')+'</div>':'')+
      '<div class="read-section"><h3>执行与验收记录</h3>'+history+'</div>'+(notes || chats?'<div class="reference"><h3>补充要求与意见</h3>'+notes+chats+'</div>':'')+'</div>';
  }
  function assignmentReason(t) {
    if (Object.hasOwn(store.affiliations[t.id] || {},'p')) return '你已将这条任务的主要归属设为「'+pName(t.p)+'」。';
    if (t.matchReason) return t.matchReason;
    if (!t.p) return '当前委托还没有足够信息匹配到具体项目，先保存在个人通用空间。';
    if (t.parent && task(t.parent)) return '这次修订承接原任务「'+task(t.parent).title+'」，发起时沿用它的主要项目。';
    const source=asset(t.reference || t.asset || examples[t.id]?.sources?.[0]?.[0]);
    if (source && source.p===t.p) return '这项任务'+(t.asset?'交付':'使用')+'《'+source.title+'》，与「'+pName(t.p)+'」的项目资料对应。';
    return '委托目标「'+t.goal+'」与「'+pName(t.p)+'」的工作相关。';
  }
  function affiliationForm(t) {
    const primary='<option value="" '+(!t.p?'selected':'')+'>个人通用空间</option>'+projects().map(p=>
      '<option value="'+esc(p.id)+'" '+(p.id===t.p?'selected':'')+'>'+esc(p.name)+'</option>').join('');
    const refs=projects().map(p=>'<label '+(p.id===t.p?'hidden':'')+'><input type="checkbox" name="refs" value="'+esc(p.id)+'" '+
      (p.id===t.p?'disabled ':'')+(t.refs.includes(p.id)?'checked':'')+'>'+esc(p.name)+'</label>').join('');
    const refNote=t.id==='callbacks' && t.refs.includes('o') ? '<small>Cimi One 的任务进展展示引用了这次字段核对。</small>' : '';
    const origin=t.p ? more(pr(t.p),'打开 '+pName(t.p)) : '';
    return '<form class="form affiliation-form" data-form="affiliation" data-task="'+esc(t.id)+'"><div><h3>归类依据</h3><p>'+esc(assignmentReason(t))+'</p>'+refNote+'</div>'+
      '<label class="field">主要归属<select name="primaryProject">'+primary+'</select></label><fieldset><legend>引用这条任务的项目</legend><div class="project-checks">'+refs+'</div></fieldset>'+
      '<div class="actions">'+act('local-submit','保存归属','primary')+act('close-form','取消','action')+origin+'</div><span class="form-error" role="alert"></span></form>';
  }
  function updateAffiliation(t,primary,refs) {
    const valid=[...new Set(refs)].filter(id=>id!==primary && project(id));
    const added=valid.filter(id=>!t.refs.includes(id)), removed=t.refs.filter(id=>id!==primary && !valid.includes(id));
    const edit={...(store.affiliations[t.id] || {}),refs:valid};
    const changes=[];
    if (t.p!==primary) {
      edit.p=primary;
      changes.push('主要归属从'+pName(t.p)+'调整为'+pName(primary));
    }
    if (added.length) changes.push(added.map(pName).join('、')+'开始引用');
    if (removed.length) changes.push(removed.map(pName).join('、')+'结束引用');
    if (changes.length) {
      store.affiliations[t.id]=edit;
      addEvent(primary,t.p!==primary?'调整归属':'项目引用','「'+t.title+'」'+changes.join('，'),'task',t.id,'',[t.p,...t.refs,...valid]);
    }
    const dest={...route};delete dest.form;navigate(dest,'replace');announce('项目归属已保存');
    content.querySelector('[data-act=affiliation]')?.focus({preventScroll:true});
  }
  function defaultTaskTab(t) {
    return ['review','done'].includes(t.state)?'delivery':t.state==='cancelled'?'records':'progress';
  }
  function taskPage(inspector=false,model=null,board=null) {
    const t=task(route.id), people=taskPeople(t);
    const defaultTab=defaultTaskTab(t);
    const active=tabSets.task.some(([k])=>k===route.tab)?route.tab:defaultTab;
    const person=people.includes(route.person)?route.person:null;
    const open=route.form==='affiliation';
    const projectName=t.p?link(pr(t.p),esc(pName(t.p)),'link'):esc(pName(t.p));
    const pLink=projectName+' '+act('affiliation','调整归属','more affiliation-toggle','','aria-expanded="'+open+'"');
    const refs=t.refs.length ? '<span class="ref-projects">由 '+t.refs.map(id=>link(pr(id,'tasks'),esc(pName(id)),'link')).join('、')+' 引用</span>' : '';
    const peopleLinks=crewLinks(t) || '待分派';
    const head='<header class="task-detail-head"><div class="meta">任务详情 · '+pLink+refs+'</div><div class="title-row"><h1>'+locatedText(t.title,'task-title')+'</h1>'+statePill(t)+'</div><p>'+locatedText(t.goal,'task-goal')+'</p><div class="meta"><span>执行者　'+peopleLinks+'</span><span>最近更新　'+esc(timeLabel(taskWhen(t)))+'</span>'+(t.state==='cancelled' || inspector?'':act('focus-talk',icon('message-square')+'任务对话','link talk-jump','','aria-controls="cw-talk"'))+'</div></header>';
    const panel=active==='records'?taskRecords(t):active==='delivery'?taskDelivery(t):taskProgress(t,inspector);
    if (inspector) {
      const selected=model?.index.members.get(t.id)?.get(board.scope);
      const worker=selected || person || deskWorker(t),chat=chatFor();
      const following=chat?.t.id===t.id && chat.person===worker;
      const follow=worker && !following?link({...workerDest(t,worker),tab:active,side:'center'},icon('bot')+(t.state==='review' || t.state==='done'?'询问交付':'跟进执行'),'primary desk-follow'):'';
      const quote=t.state==='cancelled'?'':act('pin-task',icon('at-sign')+'在主对话引用','action',t.id);
      const top='<div class="inspector-nav">'+act('desk-board','<span aria-hidden="true">‹</span>'+'返回任务看板','more')+'</div>';
      return top+(board?taskSelector(t,board):'')+head+(open?affiliationForm(t):'')+'<div class="inspector-actions">'+follow+quote+'</div>'+tabs('task',active,panel);
    }
    const brief='<div data-task-layout>'+taskLayout(t,designId())+'</div>';
    return back()+head+(open?affiliationForm(t):'')+tabs('task',active,panel)+'<div class="task-sidegroup">'+brief+(person?'':taskConversation(t))+'</div>';
  }
  function taskStep(t,steps=planSteps(t)) {
    return steps.find(step=>step[2]==='进行中') || steps.find(step=>step[2]==='等我验收');
  }
  function taskReceipt(t) {
    const step=taskStep(t),delivered=['review','done'].includes(t.state);
    const document=delivered && t.asset && asset(t.asset);
    const version=document?.versions?.find(v=>v.id===(store.receipts[t.id]?.ver || t.ver));
    const stage=step && !delivered?step[0]+' · '+step[1]:taskSummary(t);
    const crew=members(t).map((m,i)=>'<div><small>'+(i?'协作':'负责')+'</small>'+link(workerDest(t,m.name),esc(m.name),'link')+'<span>'+esc(m.duty)+'</span></div>').join('');
    const file=version?link(ar(document.id,version.id),icon('file-text')+'<span><strong>'+esc(document.title)+'</strong><small>'+esc(version.name)+' · '+esc(version.section)+'</small></span>'+arrow,'receipt-file'):'';
    const action=t.state==='review'?'查看并验收':t.state==='done'?'查看验收结果':'查看进展';
    const dest=dt(t.id,{tab:delivered?'delivery':'progress'});
    return '<div class="task-receipt"><div class="group-title"><strong>'+esc(t.title)+'</strong>'+statePill(t)+'</div>'+
      (file || '<p>'+esc(stage)+'</p>')+(crew?'<div class="receipt-crew">'+crew+'</div>':'')+materialLinks(store.taskMaterials[t.id],'委托资料',t)+
      '<div class="receipt-actions">'+link(dest,esc(action),delivered?'primary':'action')+act('pin-task','继续聊这项任务','link',t.id)+'</div></div>';
  }
  function canAttach(r) {
    return r && !store.resourceAccess[r.id] && r.id!=='sales' && !resourceRights(r).includes('按任务');
  }
  function materialIssue(list,p) {
    for (const m of list.filter(m=>m.kind==='resource')) {
      const r=resourceById(m.id);
      if (!canAttach(r)) return '「'+m.name+'」当前不可用。请移除资料或恢复资源授权。';
      if (r.p && r.p!==p) return '「'+r.title+'」的授权项目是「'+pName(r.p)+'」。请调整委托项目或移除该资料。';
    }
    return '';
  }
  function materialLinks(items,label,t=null) {
    if (!items?.length) return '';
    const links=items.map(m=>{
      if (m.kind==='resource' && resourceById(m.id)) {
        const dest=agentRoute('resources',m.id);
        const state=store.resourceAccess[m.id]?accessLabel(m.id):t && inputIssueFor(t,m.id)?'等待项目授权':'';
        return more(t?fromTask(t,dest):dest,m.name+(state?' · '+state:''));
      }
      return m.kind==='file'?act('download-material',icon('paperclip')+esc(m.name),'more',m.id,'title="下载原文件"'):esc(m.name);
    });
    return '<div class="material-links"><small>'+esc(label)+'</small>'+links.join('')+'</div>';
  }
  function materialChips() {
    return materialDraft.length?'<div class="material-chips">'+materialDraft.map(m=>'<span>'+esc(m.name)+
      act('remove-material',icon('x'),'icon-btn',m.id,'aria-label="移除 '+esc(m.name)+'"')+'</span>').join('')+'</div>':'';
  }
  function materialDialog() {
    const available=ownedResources().filter(r=>canAttach(r) && (!draftScope || !r.p || r.p===draftScope));
    const choices=available.map(r=>'<label class="material-choice"><input type="checkbox" data-material="'+esc(r.id)+'" '+(materialDraft.some(m=>m.kind==='resource' && m.id===r.id)?'checked':'')+'><span>'+esc(r.title)+'<small>'+esc(resourceProject(r))+' · '+esc(resourceRights(r))+'</small></span></label>').join('');
    const fileList=materialDraft.filter(m=>m.kind==='file').map(m=>'<div class="material-file">'+esc(m.name)+act('remove-material','移除','more',m.id)+'</div>').join('');
    return '<section class="material-picker reference-picker" role="dialog" aria-label="添加资料"><div class="block-head"><h3>添加资料</h3>'+
      act('close-materials','完成','action','',filesLoading?'disabled':'')+'</div><label class="field">本地文件<input type="file" multiple data-main-files aria-label="添加本地文件"></label>'+fileList+
      '<div><h3>已授权的工作资源</h3>'+ (choices || empty('可以在「工作资源」中接入仓库、知识库或文档。'))+'</div></section>';
  }
  function taskPickerRows(term) {
    const q=term.trim().toLowerCase();
    const tasks=personalTasks().filter(t=>t.state!=='cancelled' && (!draftScope || belongsTo(t,draftScope)))
      .filter(t=>(t.title+' '+pName(t.p)+' '+statuses[t.state][0]).toLowerCase().includes(q))
      .sort((a,b)=>taskWhen(b).localeCompare(taskWhen(a)));
    return tasks.length?tasks.map(t=>act('quote-task','<span><strong>'+esc(t.title)+'</strong><small>'+esc(pName(t.p))+'</small></span>'+statePill(t),'picker-row',t.id)).join(''):empty('没有匹配的任务。');
  }
  function referencePicker() {
    return '<section class="reference-picker" role="dialog" aria-label="引用任务"><div class="talk-header"><h3>引用任务</h3>'+act('close-picker',icon('x'),'icon-btn','','aria-label="关闭任务选择"')+'</div>'+
      '<label class="sr" for="cw-reference-query">按任务名或项目查找</label><input id="cw-reference-query" placeholder="按任务名或项目查找" value="'+esc(taskPickerQuery)+'">'+
      '<div id="cw-reference-results">'+taskPickerRows(taskPickerQuery)+'</div></section>';
  }
  function setupLinks() {
    return '<section class="setup-links"><div class="talk-header"><h3>准备工作环境</h3>'+act('close-form','收起','more')+'</div><div class="actions">'+more(agentRoute('resources'),'接入工作资源')+more(agentRoute('devices'),'接入本地设备')+more(agentRoute('workers'),'选择 Worker')+'</div></section>';
  }
  function deskWorker(t) {
    const people=taskPeople(t);
    if (!people.length) return null;
    const current=taskStep(t)?.[1],delivery=runFor(t).events.findLast(e=>e.kind==='delivery')?.person;
    return [current,delivery,t.worker].find(name=>people.includes(name)) || people[0];
  }
  function recentWorkbenchWorkers(tasks) {
    const since=asDate(demoNow());
    since.setUTCDate(since.getUTCDate()-7);
    return recentWorkerActivity(tasks,runFor,members,stamp(since));
  }
  function workerActivityList(tasks) {
    const workers=recentWorkbenchWorkers(tasks);
    if (!workers.length) return '';
    const jobLink=({task:t,event})=>{
      const dest={...workerDest(t,event.person,event.step),tab:event.kind==='delivery' && ['review','done'].includes(t.state)?'delivery':'progress',cycle:event.cycle,eventAt:event.at};
      return link(dest,'<span><strong>'+esc(t.title)+'</strong><small>'+esc(event.label)+'</small></span>'+arrow,'activity-task',
        'aria-label="查看 '+esc(event.person)+' 执行 '+esc(t.title)+' 的记录"');
    };
    const workerRow=worker=>{
      const [latest,...rest]=worker.jobs;
      const moreJobs=rest.length?'<details class="activity-others" data-fold="worker-'+esc(worker.key)+'"><summary>另外 '+rest.length+' 项任务</summary>'+rest.map(jobLink).join('')+'</details>':'';
      return '<div class="worker-activity"><div class="activity-head"><span>'+icon('bot')+'<b>'+esc(worker.name)+'</b></span><time datetime="'+esc(latest.event.at.replace(' ','T'))+'">'+esc(timeLabel(latest.event.at))+'</time></div>'+jobLink(latest)+moreJobs+'</div>';
    };
    const rest=workers.slice(3);
    return '<section class="recent-workers" aria-label="最近工作的 Worker"><div class="block-head"><h2>最近工作的 Worker</h2><small>近 7 天</small></div>'+workers.slice(0,3).map(workerRow).join('')+
      (rest.length?'<details data-fold="more-workers"><summary>查看其余 '+rest.length+' 位 Worker</summary>'+rest.map(workerRow).join('')+'</details>':'')+'</section>';
  }
  function boardView(tasks,preview=false) {
    const board = (key,title) => {
      const items=tasks.filter(t=>t.state===key);
      const rows=items.slice(0,3).map(t=>{
        const person=preview?deskWorker(t):taskPeople(t)[0];
        const dest={...dt(t.id),ctx:'home',...(preview?{side:'details'}:{})};
        const work=person && {...workerDest(t,person),...(preview?{tab:defaultTaskTab(t)}:{})};
        return '<div class="board-entry">'+link(dest,esc(t.title),'board-title')+'<div class="meta"><span>'+esc(pName(t.p))+'</span>'+
          (work?link(work,icon('bot')+esc(person)+(preview?' · '+(key==='review'?'询问交付':'跟进执行')+' '+arrow:''),'link worker-shortcut','aria-label="查看 '+esc(person)+' 执行 '+esc(t.title)+'"'):'')+'</div></div>';
      }).join('');
      return '<div class="board-section" data-state="'+key+'"><h3>'+esc(title)+' <small>'+items.length+'</small></h3>'+(rows || empty('当前没有'+title+'的任务。'))+
        (items.length>3?more(w('tasks',{filter:key}),'查看全部'):'')+'</div>';
    };
    const tag=preview?'section':'aside';
    const activity=preview?workerActivityList(tasks):'';
    const dockTab=(key,label)=>act('design-dock',label,'dock-choice',key,'aria-pressed="'+(root.dataset.dock===key)+'"');
    const dock=preview && activity?'<div class="studio-dock-tabs design-only" role="group" aria-label="停靠栏内容">'+dockTab('queue','任务队列')+dockTab('workers','最近 Worker')+'</div>':'';
    return '<'+tag+' class="board" aria-label="任务看板"><div class="block-head"><h2>任务看板</h2>'+more(w('tasks'),'全部任务')+'</div>'+
      dock+board('review','待验收')+board('running','进行中')+activity+'</'+tag+'>';
  }
  function mainReplyPart(m) {
    const t=m.assigned && task(m.assigned);
    const receipt=t?taskReceipt(t):m.dest?more(m.dest,m.label):'';
    const projectChoices=m.pendingDecision?projects().filter(p=>!m.projectOptions?.length || m.projectOptions.includes(p.id)).map(p=>act('choose-decision-project',esc(p.name),'action',p.id,'data-message="'+esc(m.id)+'"')).join('') || more(w('projects',{form:'project'}),'新建项目'):'';
    const choices=projectChoices+(m.choices || []).filter(id=>task(id)).map(id=>act('resolve-task',esc(task(id).title)+' · '+esc(pName(task(id).p)),'action',id,'data-question="'+esc(m.q)+'"')).join('');
    return '<p>'+esc(m.text)+'</p>'+receipt+(!t?materialLinks(m.materials,'本次资料'):'')+(choices?'<div class="actions">'+choices+'</div>':'');
  }
  const integrated = () => document.documentElement.hasAttribute('data-integrated');
  const deskViews={list:'列表',board:'看板',project:'按项目',worker:'按 Worker'};
  function workspaceTasks() {
    const tasks=personalTasks().map(t=>({t,at:taskWhen(t)})).sort((a,b)=>b.at.localeCompare(a.at) || a.t.title.localeCompare(b.t.title)).map(row=>row.t);
    const index=indexWorkerTasks(workers(),tasks,members,(t,m)=>assignmentFor(t,m.name).active);
    return {tasks,index};
  }
  function chatFor(view=route) {
    const linked=view.screen==='task' && view.person;
    const detached=integrated() && inWorkbench(view) && view.chatJob && view.chatAs;
    if (!linked && !detached) return null;
    const t=task(linked?view.id:view.chatJob),person=linked?view.person:view.chatAs;
    return t && taskPeople(t).includes(person)?{t,person}:null;
  }
  function workerScopeFor(t,name) {
    const member=t && members(t).find(m=>m.name===name);
    return member && (member.id || workers().find(w=>w.name===name)?.id || 'history:'+name);
  }
  function selectedDeskWorker(index) {
    if (route.boardWorker) return index.byId.has(route.boardWorker)?route.boardWorker:'all';
    if (route.person) {
      const assigned=index.members.get(route.id);
      if (assigned) for (const [id,name] of assigned) if (name===route.person) return id;
    }
    return 'all';
  }
  function deskBoardState(model) {
    const scope=selectedDeskWorker(model.index);
    const tasks=scope==='all'?model.tasks:model.index.byId.get(scope).tasks;
    const status=['running','review','done','other'].includes(route.boardStatus)?route.boardStatus:'all';
    const matches=tasks.filter(t=>status==='all' || (status==='other'?!['running','review','done'].includes(t.state):t.state===status));
    const view=Object.hasOwn(deskViews,route.boardView)?route.boardView:'list';
    return {scope,tasks,matches,status,view};
  }
  function deskQueueDestination(extra={}) {
    const chat=chatFor();
    const scope=route.boardWorker || (chat && workerScopeFor(chat.t,chat.person));
    return {screen:'home',side:'details',boardWorker:scope || 'all',boardView:route.boardView,boardStatus:route.boardStatus,
      ...(route.picker?{picker:true}:{}),...(route.form==='setup'?{form:'setup'}:{}),
      ...(chat?{chatJob:chat.t.id,chatAs:chat.person,feed:route.feed}:{}),...extra};
  }
  function workerDirectory(model,scope) {
    const groupNames={busy:'执行中',idle:'闲置',disabled:'已停用',history:'历史 Worker'};
    const mark={tech:'研',write:'文',know:'知',data:'数'};
    const all=act('desk-worker',icon('users')+'<span>全部 Worker</span><b>'+model.index.rows.length+'</b>','roster-all','all','aria-pressed="'+(scope==='all')+'"');
    const groups=Object.entries(groupNames).map(([key,title])=>{
      const rows=model.index.rows.filter(r=>r.availability===key);
      if (!rows.length) return '';
      const people=rows.map(r=>{
        const symbol=mark[r.person?.area] || [...r.name][0] || 'W';
        const subtitle=r.active?r.active+' 项执行中':r.tasks.length?r.tasks.length+' 项关联任务':r.availability==='idle'?'可接收任务':'暂无关联任务';
        const label='<span class="roster-avatar" data-area="'+esc(r.person?.area || '')+'" aria-hidden="true">'+esc(symbol)+'</span><span class="roster-copy"><strong>'+esc(r.name)+'</strong><small>'+esc(subtitle)+'</small></span>';
        return act('desk-worker',label,'roster-person',r.id,'aria-pressed="'+(scope===r.id)+'"');
      }).join('');
      return '<section class="roster-group" data-availability="'+key+'"><h3><i aria-hidden="true"></i>'+title+'<small>'+rows.length+'</small></h3>'+people+'</section>';
    }).join('');
    return '<div class="roster-head"><h2>Worker 列表</h2>'+more(agentRoute('workers'),'管理')+'</div>'+all+groups;
  }
  const deskTaskDest=id=>({screen:'task',id,ctx:'home',tab:'progress',side:'details',...(route.form==='setup'?{form:'setup'}:{})});
  function boardTaskRow(t,index,scope,card=false) {
    const assigned=index.members.get(t.id),name=assigned?.get(scope) || deskWorker(t);
    const title=link(deskTaskDest(t.id),esc(t.title),'board-title');
    const person=name?link({...workerDest(t,name),ctx:'home',side:'center'},icon('bot')+esc(name),'worker-shortcut',
      'aria-label="查看 '+esc(name)+' 执行 '+esc(t.title)+'"'):'<span>待分派</span>';
    return '<article class="desk-task-row'+(card?' desk-task-card':'')+'" data-task-id="'+esc(t.id)+'"><div class="desk-task-title">'+title+
      (card?'':statePill(t))+'</div><div class="desk-task-meta"><span>'+esc(pName(t.p))+'</span>'+person+'</div></article>';
  }
  function renderTaskBoard(model,board) {
    const {view,scope,status,tasks,matches}=board,person=model.index.byId.get(scope);
    const modes=Object.entries(deskViews).map(([id,label])=>act('desk-view',label,'board-mode',id,'aria-pressed="'+(view===id)+'"')).join('');
    const filters=[['all','全部'],['running','进行中'],['review','待验收'],['done','已完成'],['other','其他']];
    const filterBar=filters.map(([id,label])=>act('desk-status',label,'board-filter',id,'aria-pressed="'+(status===id)+'"')).join('');
    const rows=(items,id=scope,card=false)=>items.map(t=>boardTaskRow(t,model.index,id,card)).join('');
    const group=(label,items,html,symbol='')=>'<section class="desk-task-group"><header>'+(symbol?icon(symbol):'')+'<h3>'+esc(label)+'</h3><small>'+items.length+'</small></header>'+html+'</section>';
    let body;
    if (!matches.length) {
      body='<div class="desk-board-empty">'+icon('list-checks')+'<p>'+esc(tasks.length?'当前状态下没有任务。':person?person.name+' 还没有关联任务。':'还没有任务。可以在主对话中发起委托。')+'</p>'+
        (tasks.length?act('desk-status','查看全部状态','more','all'):person?act('desk-worker','查看全部 Worker','more','all'):'')+'</div>';
    } else if (view==='board') {
      const order=['running','review','waiting','done',...lifecycle.filter(s=>!['running','review','waiting','done'].includes(s))];
      body='<div class="desk-kanban">'+order.map(id=>{
        const items=matches.filter(t=>groupState(t.state)===id);
        return items.length?group(statuses[id][0],items,rows(items,scope,true)):'';
      }).join('')+'</div>';
    } else if (view==='project') {
      const groups=new Map();
      for (const t of matches) {if (!groups.has(t.p)) groups.set(t.p,[]);groups.get(t.p).push(t);}
      body=[...groups].map(([id,items])=>group(pName(id),items,rows(items),'folder')).join('');
    } else if (view==='worker') {
      body=groupWorkerTasks(matches,model.index,scope).map(g=>group(g.name,g.tasks,rows(g.tasks,g.id),'bot')).join('');
    } else body=rows(matches);
    const heading='<div class="desk-board-heading"><h2>任务看板</h2>'+more(w('tasks'),'全部任务')+'</div>';
    const context='<div class="desk-board-scope">'+(person?icon('bot')+esc(person.name):'全部 Worker')+'<span>· '+tasks.length+' 项任务</span>'+
      (person?act('desk-worker',icon('x'),'clear-roster','all','aria-label="清除 Worker 筛选"'):'')+'</div>';
    return '<section class="integrated-board" aria-label="任务看板">'+heading+context+'<div class="desk-board-modes" role="group" aria-label="看板视图">'+modes+'</div>'+
      '<div class="desk-board-filters" role="group" aria-label="任务状态筛选">'+filterBar+'</div><div class="desk-board-results" data-board-view="'+view+'">'+body+'</div></section>';
  }
  function taskSelector(t,board) {
    const options=board.matches.some(item=>item.id===t.id)?board.matches:[t,...board.matches];
    return '<label class="desk-task-select"><span>切换任务</span><select data-change="desk-task" aria-label="切换任务">'+options.map(item=>
      '<option value="'+esc(item.id)+'"'+(item.id===t.id?' selected':'')+'>'+esc(item.title)+'</option>').join('')+'</select></label>';
  }

  function designId() {return document.documentElement.dataset.design || '';}
  const landingDesk = () => ({screen:'home',talkTask:null,composeProject:'',chosen:null});
  const chatDesk = () => ({screen:'home',desk:'chat',side:'center',focusTalk:true});
  const onBenchTask = (t,params={}) => ({...dt(t.id),ctx:'home',side:'details',...params});
  function benchMode(t,person) {
    if (person) return 'worker';
    if (t) return 'task';
    return route.desk==='chat' || route.side || route.composeProject || route.talkTask || route.chosen || route.picker ||
      route.focusTalk || route.messageId || route.form || materialPicker ? 'chat' : 'overview';
  }
  function boardLanes(tasks,p=null) {
    const waiting=t=>['waiting','failed'].includes(groupState(t.state));
    const columns=[['review','待验收',t=>t.state==='review'],['running','执行中',t=>t.state==='running'],['waiting','需要介入',waiting]];
    return '<div class="triage-board">'+columns.map(([key,label,include])=>{
      const list=tasks.filter(include).sort((a,b)=>taskWhen(b).localeCompare(taskWhen(a)));
      const filter=key==='waiting'?'intervention':key;
      const target=p?pr(p.id,'tasks',{filter}):w('tasks',{filter});
      const cards=list.slice(0,p?2:3).map(t=>{
        const person=deskWorker(t),doc=t.asset && asset(t.asset);
        const dest=p?dt(t.id):onBenchTask(t),stage=key==='review' && doc?doc.title:taskSummary(t);
        const footer=person?link(p?workerDest(t,person):onBenchTask(t,{person,side:'center',tab:defaultTaskTab(t)}),
          icon('bot')+esc(person),'ticket-worker','aria-label="查看 '+esc(person)+' 执行 '+esc(t.title)+'"'):'<small>待分派</small>';
        return '<article class="triage-ticket"><div class="ticket-scope">'+icon('folder')+esc(pName(t.p))+'</div>'+
          link(dest,esc(t.title),'triage-ticket-title')+'<p>'+esc(stage)+'</p><div class="ticket-foot">'+footer+
          '<time datetime="'+esc(taskWhen(t).replace(' ','T'))+'">'+esc(shortTime(taskWhen(t)))+'</time></div></article>';
      }).join('');
      return '<section class="triage-lane" data-lane="'+key+'"><header><i aria-hidden="true"></i><h2>'+label+'</h2><span>'+list.length+'</span></header>'+
        (cards || empty('暂无'+label+'的任务。'))+(list.length>(p?2:3)?more(target,'查看全部 '+list.length+' 项'):'')+'</section>';
    }).join('')+'</div>';
  }
  function recentWorkerStrip(tasks) {
    const workers=recentWorkbenchWorkers(tasks).slice(0,3);
    if (!workers.length) return '';
    const rows=workers.map(worker=>{
      const {task:t,event}=worker.jobs[0];
      const dest=onBenchTask(t,{person:event.person,tab:defaultTaskTab(t),cycle:event.cycle,step:event.step,eventAt:event.at,side:'center'});
      return link(dest,icon('bot')+'<span><strong>'+esc(worker.name)+'</strong><small>'+esc(t.title)+'</small></span><time>'+esc(timeLabel(event.at))+'</time>','recent-execution');
    }).join('');
    return '<section class="triage-activity"><header><h2>最近工作的 Worker</h2><small>近 7 天</small></header>'+rows+'</section>';
  }
  function triageHome(tasks) {
    return '<div class="layout-focus-home"><header class="layout-heading"><div><h1>任务工作台</h1><p>'+esc(new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric',weekday:'long',timeZone:'UTC'}).format(asDate(demoNow())))+'</p></div><div class="actions">'+
      more(w('tasks'),'全部任务')+link(chatDesk(),icon('message-square')+'打开主对话','primary')+'</div></header>'+boardLanes(tasks)+recentWorkerStrip(tasks)+'</div>';
  }
  function notebookIndex(p) {
    const entries=knowledge(p.id);
    return '<div class="notebook-index"><header><h2>知识目录</h2>'+more(pr(p.id,'knowledge'),'完整目录')+'</header>'+
      (entries.length?projectTopics(p).map((name,i)=>{
        const list=entries.filter(k=>k.topic===i);
        return list.length?'<section><h3>'+icon('folder')+esc(name)+'</h3>'+list.slice(0,3).map(k=>link(kr(k),esc(k.title)+arrow,'index-leaf')).join('')+'</section>':'';
      }).join(''):empty('该项目还没有收录知识。'))+'</div>';
  }
  function projectShelf(p) {
    const list=projectDeliveries(p.id),items=projectTasks(p.id);
    const docs=list.slice(0,2).map(a=>link(ar(a.id),icon('file-text')+'<span><strong>'+esc(a.title)+'</strong><small>'+esc(a.kind)+'</small></span>'+arrow,'shelf-file')).join('');
    return '<aside class="notebook-margin"><header><h2>项目产物</h2>'+more(pr(p.id,'assets'),'全部')+'</header>'+
      (docs || empty('暂无产物。'))+'<hr><header><h2>最近演进</h2>'+more(pr(p.id,'timeline'),'时间线')+'</header>'+timeline(p.id,2)+
      '<div class="notebook-task-link">'+more(pr(p.id,'tasks'),'相关任务 · '+items.length)+'</div></aside>';
  }
  function folioHome() {
    const all=projects(),p=project(route.book) || all[0];
    const chat=link(chatDesk(),icon('message-square')+'主对话','action book-chat-link');
    if (!p) return '<div class="layout-folio-home"><header class="layout-heading"><h1>项目书桌</h1>'+chat+'</header><div class="layout-empty">'+empty('创建一个项目，就能在这里翻阅它的知识、任务和产物。')+link(w('projects',{form:'project'}),'创建项目','primary')+'</div></div>';
    const files=all.map(item=>link({screen:'home',book:item.id},icon('folder')+esc(item.name),'file-tab','aria-pressed="'+(item.id===p.id)+'"')).join('');
    return '<div class="layout-folio-home"><header class="folio-shelf-head"><h2>项目书桌</h2>'+more(w('projects'),'项目目录')+chat+'</header><nav class="notebook-tabs" aria-label="选择项目">'+files+'</nav>'+
      '<section class="notebook-sheet"><header class="notebook-cover"><div><small>'+esc(p.origin)+'</small><h1>'+esc(p.name)+'</h1><p>'+esc(p.goal)+'</p>'+
      '<div class="book-actions">'+link(pr(p.id),'进入项目 '+arrow,'book-open')+link({screen:'home',composeProject:p.id,focusTalk:true},'在此项目发起委托','book-commission')+'</div></div></header><div class="notebook-spread">'+notebookIndex(p)+projectShelf(p)+'</div></section></div>';
  }
  function sessionItems(tasks) {
    return tasks.filter(t=>deskWorker(t)).sort((a,b)=>Number(b.state==='running')-Number(a.state==='running') || taskWhen(b).localeCompare(taskWhen(a)));
  }
  function sessionIndex(items,selected,person) {
    const main=link(chatDesk(),icon('message-square')+'主对话','session-main','aria-pressed="'+(root.dataset.deskScene==='chat')+'"');
    const shown=items.filter(t=>t.state==='running' || t.state==='review').slice(0,8);
    if (selected && !shown.some(t=>t.id===selected.id) && selected.state!=='done') shown.push(selected);
    const itemRow=t=>{
      const name=selected?.id===t.id && person?person:deskWorker(t);
      if (!name) return '';
      const dest=onBenchTask(t,{person:name,side:'center',tab:defaultTaskTab(t)});
      return link(dest,'<span class="session-bullet" data-state="'+esc(t.state)+'"></span><span><strong>'+esc(t.title)+'</strong><small>'+esc(name)+'</small></span>','session-entry','aria-pressed="'+(t.id===selected?.id && root.dataset.deskScene!=='chat')+'"');
    };
    const completed=items.filter(t=>t.state==='done').slice(0,3);
    if (selected?.state==='done' && !completed.some(t=>t.id===selected.id)) completed.push(selected);
    const earlier=completed.length?'<details class="session-archive" data-fold="completed-sessions"'+(selected?.state==='done'?' open':'')+'><summary>最近完成</summary>'+completed.map(itemRow).join('')+'</details>':'';
    return '<header><h2>会话</h2>'+link(landingDesk(),icon('monitor'),'icon-btn','aria-label="回到执行总览"')+'</header>'+main+
      '<div class="session-list"><h3>Worker 会话</h3>'+(shown.map(itemRow).join('') || empty('暂无进行中或待验收的会话。'))+'</div>'+earlier+more(w('tasks'),'全部任务');
  }
  function executionStrip(t) {
    const steps=planSteps(t),run=runFor(t);
    return '<ol class="run-strip" aria-label="执行步骤">'+steps.map(([label,person,status],i)=>{
      const event=run.events.findLast(e=>e.step===i && e.cycle===run.cycle && e.person===person);
      const text='<small>'+esc(status)+'</small><strong>'+esc(label)+'</strong>';
      return '<li data-step-state="'+esc(status)+'">'+(event?link({...workerDest(t,person,i),cycle:event.cycle,eventAt:event.at,side:'center'},text,'strip-step'):'<span class="strip-step">'+text+'</span>')+'</li>';
    }).join('')+'</ol>';
  }
  function studioHome(t) {
    if (!t) return '<div class="layout-studio-home"><header class="layout-heading"><h1>执行总览</h1></header><div class="layout-empty">'+empty('发起委托后，可以在这里跟进 Worker 的工作。')+link(chatDesk(),'发起委托','primary')+'</div></div>';
    const run=runFor(t),person=deskWorker(t),entries=run.events.filter(e=>e.cycle===run.cycle).slice(-8).reverse();
    const jump=onBenchTask(t,{person,side:'center',tab:defaultTaskTab(t)});
    const log=entries.map(e=>link({...onBenchTask(t),person:e.person,step:e.step,cycle:e.cycle,eventAt:e.at,tab:'progress',side:'center'},
      '<time>'+esc(timeLabel(e.at))+'</time><span>'+esc(e.person)+'</span><strong>'+esc(e.label)+'</strong>'+arrow,'run-event')).join('');
    return '<div class="layout-studio-home"><header class="layout-heading"><h1>执行总览</h1></header>'+
      '<section class="run-monitor"><div class="run-kicker">'+icon('bot')+esc(person)+statePill(t)+'</div><h2>'+esc(t.title)+'</h2><p>'+esc(t.goal)+'</p>'+
      '<div class="run-context">'+(t.p?link(pr(t.p),icon('folder')+esc(pName(t.p)),'link'):'<span>'+icon('folder')+esc(pName(t.p))+'</span>')+'<span>'+icon('monitor')+esc(taskEnvironment(t,person))+'</span>'+'</div>'+
      '<div class="run-actions">'+link(jump,icon('message-square')+'进入 Worker 工作窗口','primary open-session')+link(onBenchTask(t),'任务详情 '+arrow,'more')+'</div>'+executionStrip(t)+'</section>'+
      '<section class="run-ledger"><header><h2>执行记录</h2><small>第 '+run.cycle+' 轮</small></header><div class="run-ledger-legend"><span>时间</span><span>Worker</span><span>操作</span></div>'+
      (log || empty('等待第一条执行记录。'))+'</section></div>';
  }
  function projectLayout(p,design) {
    if (design==='focus') return '<div class="project-triage"><header class="layout-section-head"><h2>任务看板</h2>'+more(pr(p.id,'tasks'),'全部任务')+'</header>'+boardLanes(projectTasks(p.id),p)+'</div>';
    if (design==='folio') {
      const entries=knowledge(p.id),k=entries.find(k=>k.id===route.read) || entries[0];
      const contents=entries.map(item=>link(pr(p.id,'overview',{read:item.id}),esc(item.title),'reader-index-link','aria-pressed="'+(k?.id===item.id)+'"')).join('');
      const text=k?'<small>'+esc(projectTopics(p)[k.topic] || '项目知识')+'</small><h2>'+esc(k.title)+'</h2><p>'+esc(k.body)+'</p>'+link(kr(k),'阅读全文与来源 '+arrow,'book-open'):empty('项目知识将按主题收录。');
      return '<section class="reading-spread"><nav aria-label="概况知识目录"><h2>知识目录</h2>'+contents+more(pr(p.id,'knowledge'),'浏览完整目录')+'</nav><article>'+text+'</article></section>';
    }
    if (design==='studio') {
      const items=sessionItems(projectTasks(p.id)).filter(t=>t.state==='running' || t.state==='review').slice(0,3);
      return '<section class="project-dispatch"><header class="layout-section-head"><h2>项目执行会话</h2>'+more(pr(p.id,'tasks'),'全部任务')+'</header>'+
        (items.map(t=>'<div class="dispatch-line"><div><small>'+esc(deskWorker(t))+'</small>'+link(workerDest(t,deskWorker(t)),esc(t.title),'dispatch-task')+'</div>'+executionStrip(t)+'</div>').join('') || empty('当前没有待跟进的会话。'))+'</section>';
    }
    return '';
  }
  function taskLayout(t,design) {
    if (design==='focus') {
      const queue=personalTasks().filter(item=>item.state==='review').sort((x,y)=>taskWhen(y).localeCompare(taskWhen(x)));
      const index=queue.findIndex(item=>item.id===t.id),start=Math.max(0,index-1);
      const items=queue.slice(start,start+3).map(item=>item.id===t.id?
        '<div class="queue-current" aria-current="true"><small>正在查看</small><strong>'+esc(item.title)+'</strong></div>':
        link(dt(item.id,{tab:'delivery'}),'<span>'+esc(item.title)+'</span>'+arrow,'queue-next')).join('');
      return '<aside class="task-brief focus-brief"><header><h2>待验收队列</h2><small>'+queue.length+' 项</small></header>'+
        (items || empty('当前没有待验收任务。'))+more(w('tasks',{filter:'review'}),'全部待验收任务')+'</aside>';
    }
    if (design==='folio') {
      const entries=t.p?knowledge(t.p).filter(k=>k.task===t.id || (t.asset && k.asset===t.asset)).slice(0,2):[];
      return '<aside class="task-brief folio-brief"><div><small>所属项目</small><h2>'+(t.p?link(pr(t.p),esc(pName(t.p))+' '+arrow,'link'):esc(pName(t.p)))+'</h2></div><div><small>相关知识</small>'+
        (entries.length?entries.map(k=>link(kr(k),esc(k.title)+' '+arrow,'link')).join(''):t.p?more(pr(t.p,'knowledge'),'浏览项目知识目录'):'<p>暂无关联知识</p>')+'</div></aside>';
    }
    if (design==='studio') return '<section class="task-brief studio-brief"><h2>执行步骤</h2>'+executionStrip(t)+'</section>';
    return '';
  }
  function syncBenchLayout() {
    if (integrated()) return;
    const host=content.querySelector('#cw-layout-desk');
    if (!host) return;
    const design=designId(),t=route.screen==='task'?task(route.id):null;
    const person=t && taskPeople(t).includes(route.person)?route.person:null;
    const mode=benchMode(t,person),sessions=content.querySelector('#cw-session-index');
    root.dataset.deskScene=mode;
    host.hidden=!design || mode!=='overview';sessions.hidden=design!=='studio';
    if (!design) return;
    const tasks=personalTasks();
    const items=design==='studio'?sessionItems(tasks):[];
    const current=t || items[0];
    if (!sessions.hidden) updateWorkbenchPane(sessions,sessionIndex(items,current,person),'sessions');
    if (!host.hidden) {
      const home=design==='focus'?triageHome(tasks):design==='folio'?folioHome():studioHome(current);
      updateWorkbenchPane(host,home,design+'|'+(route.book || ''));
    }
  }

  function deskHomeHeading(tasks) {
    if (integrated()) return '<header class="page-heading desk-heading combined-chat-head"><span class="chat-mark" aria-hidden="true">'+icon('message-square')+'</span><div><small>Cimi One</small><h1>主对话</h1></div></header>';
    const active=tasks.filter(t=>t.state==='running'),review=tasks.filter(t=>t.state==='review');
    const countLink=(items,label,key)=>link(w('tasks',{filter:key}),'<b>'+items.length+'</b>'+label,'queue-count count-'+key);
    const date=asDate(demoNow());
    const day=new Intl.DateTimeFormat('zh-CN',{timeZone:'UTC',year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(date);
    const t=active.find(item=>deskWorker(item)),person=t && deskWorker(t);
    const p=project(draftScope) || project(t?.p) || projects()[0];
    const ribbon='<div class="focus-queue design-only"><span>'+icon('message-square')+'主对话</span>'+
      (tasks.length?countLink(review,'待验收','review')+countLink(active,'进行中','running'):'')+'</div>';
    const journal='<time class="folio-date design-only" datetime="'+stamp(date).slice(0,10)+'">'+esc(day)+'</time>';
    const bookmark=p?link(pr(p.id),icon('folder')+esc(p.name)+arrow,'folio-bookmark design-only','aria-label="打开项目 '+esc(p.name)+'"'):'';
    const thread=t?link({...workerDest(t,person),ctx:'home',side:'center'},icon('bot')+'<span>'+esc(person)+'</span><small class="studio-thread-task">'+esc(t.title)+'</small>','studio-thread',
      'title="'+esc(t.title)+'" aria-label="切换到 '+esc(person)+' 的任务 '+esc(t.title)+'"'):'';
    const tabs='<div class="studio-threads design-only" aria-label="工作线程"><span class="studio-active">'+icon('message-square')+'主对话</span>'+thread+'</div>';
    return '<header class="page-heading desk-heading">'+journal+'<h1>工作台</h1><h2 class="margin-chat-title">主对话</h2>'+link({screen:'home',desk:'chat',side:'details'},'任务看板 '+arrow,'margin-board')+bookmark+ribbon+tabs+link(landingDesk(),'返回工作台首页','back-to-desk')+'</header>';
  }
  function homePage(centerOnly=false) {
    const tasks = personalTasks();
    const pinned=route.talkTask && task(route.talkTask);
    const messages=(firstUse?[]:[{q:'帮我补齐 Cimi Harness 的重试策略。',text:'已将这项委托归入 Cimi Harness。',assigned:'retry'}]).concat(store.messages);
    const conversation=messages.map(m=>{
      if (m.turnAt) {
        const turn=(store.taskTalk[m.taskId] || []).find(entry=>entry.at===m.turnAt);
        if (turn) return talkTurn(turn,null)+act('pin-task',esc(task(m.taskId).title)+' · 继续聊','more',m.taskId);
      }
      const parts=m.parts || [m];
      return '<div class="message user"'+(m.id?' data-message-id="'+esc(m.id)+'" tabindex="-1"':'')+'><p>'+esc(m.q)+'</p></div><div class="message"><small>Cimi One</small>'+parts.map(mainReplyPart).join('')+'</div>';
    }).join('');
    const selected=route.chosen && workerId(route.chosen);
    const dispatchChip=selected?'<div class="selected-worker"><span>指定 Worker　'+esc(selected.name)+'</span>'+act('staff-unpick','取消指定','more')+'</div>':'';
    const scope=project(draftScope);
    const projectChip=scope?'<div class="task-chip project-chip">'+icon('folder')+link(pr(scope.id),esc(scope.name),'link')+'<small>项目委托</small>'+link({screen:'home',composeProject:'',talkTask:null,chosen:null,focusTalk:true},icon('x'),'icon-btn','aria-label="收起项目委托，返回通用草稿"')+'</div>':'';
    const context=pinned?'<div class="task-chip">'+icon('at-sign')+link(dt(pinned.id),esc(pinned.title),'link')+act('release-talk',icon('x'),'icon-btn','','aria-label="取消引用任务"')+'</div>':dispatchChip;
    const picker=materialPicker?materialDialog():route.picker?referencePicker():'';
    const composer='<form class="composer main-composer" data-form="chat">'+projectChip+context+materialChips()+'<label class="sr" for="cw-chat">给 Cimi One 发消息</label><textarea id="cw-chat" name="chat" maxlength="220" required placeholder="'+(pinned?'询问这项任务的进度、结果，或继续补充…':scope?'想为这个项目交付什么？':'给 Cimi One 发消息…')+'">'+esc(centerOnly?'':chatDraft)+'</textarea><div class="actions"><div>'+act('open-picker',icon('at-sign')+'引用任务','more','','aria-haspopup="dialog" aria-expanded="'+!!route.picker+'"')+
      act('open-materials',icon('paperclip')+'添加资料','more','','aria-haspopup="dialog" aria-expanded="'+materialPicker+'"')+'</div>'+act('local-submit',filesLoading?'正在读取…':'发送','primary','',filesLoading?'disabled':'')+'</div><span class="form-error" role="alert">'+esc(materialError)+'</span></form>';
    const options=pinned || scope?'':'<div class="options">'+act('prompt','核对回调字段，写差异说明','action',sampleCommission)+
      (!firstUse || tasks.length?act('prompt','哪些任务待我验收？','action','哪些任务待我验收？'):'')+'</div>';
    const intro=firstUse && !messages.length?'<div class="first-intent"><h2>今天想推进哪件事？</h2>'+act('prepare-work','准备工作环境','more')+'</div>':'';
    const history=intro+(route.form==='setup'?setupLinks():'')+'<div class="dialogue">'+conversation+'</div>'+(!firstUse?workbenchAlerts():'')+options;
    if (centerOnly) return deskHomeHeading(tasks)+'<div class="desk-main-history chat-panel" role="region" aria-label="主对话消息" tabindex="0">'+history+'</div>'+
      '<footer class="desk-main-footer">'+picker+composer+'</footer>';
    const chat='<section class="chat-panel" aria-label="主对话">'+history+picker+composer+'</section>';
    const boardPanel=!firstUse || tasks.length?boardView(tasks):'';
    return pageHeading('工作台')+'<div class="desk'+(boardPanel?'':' no-board')+'">'+chat+boardPanel+'</div>';
  }
  function projectsPage() {
    const list=recentProjectActivity();
    const form = route.form === 'project' ? '<form class="form" data-form="project"><label class="field">项目名称<input name="name" maxlength="36" required placeholder="例如，客户研究"></label><label class="field">项目目标<input name="goal" maxlength="110" required placeholder="这个项目想解决什么问题"></label><div class="actions"><button type="button" data-act="local-submit" class="primary">创建项目</button>'+act('close-form','取消')+'</div><span class="form-error" role="alert"></span></form>' : '';
    const rows=list.map(({p,latest})=>{
      const change=latest ? projectEventLabel(latest,p.id,true) : '尚无项目活动';
      const stamp=latest ? '<time datetime="'+esc(latest[1].replace(' ','T'))+'">'+esc(timeLabel(latest[1]))+'</time>' : '<span></span>';
      const sign='<span class="directory-sign '+(p.id==='o'?'one':'')+'" aria-hidden="true">'+esc(p.mark)+'</span>';
      const name='<span class="project-name">'+sign+'<strong>'+esc(p.name)+'</strong></span>';
      return link(pr(p.id),name+'<span class="project-change">'+esc(change)+'</span>'+stamp+arrow,'row project-line');
    }).join('');
    const legend='<div class="project-legend" aria-hidden="true"><span>项目</span><span>最近变化</span><span>更新时间 ↓</span></div>';
    return block('我的项目',form+'<div class="rows project-directory">'+legend+rows+'</div>',act('new-project',icon('plus')+'新建项目'),list.length+' 个');
  }
  function focusSection(scope=null) {
    if (scope?.by==='project' && scope.id!=='o') return '';
    const delegated=task('materials');
    const follow=watchById('fields');
    const heading='<div class="focus-title"><h3>周五产品评审</h3><div class="meta">'+link(pr('o'),'Cimi One','link')+'<time datetime="2026-12-04">12 月 4 日 · 周五</time></div></div>';
    if (scope?.by==='worker' && scope.id!=='unassigned') {
      if (!scope.tasks.some(t=>t.id===delegated.id)) return '';
      return '<div class="work-focus">'+heading+'<div class="focus-related">'+link(dt(delegated.id),icon('list-checks')+'<span>已委托 · '+esc(delegated.title)+'</span>'+statePill(delegated),'link')+'</div></div>';
    }
    let own;
    if (store.toggles.personalDone) {
      own=justFinishedOwn ? '<div class="focus-owner"><small class="feedback">已标记完成</small>'+act('toggle-own','撤销完成','more')+'</div>' : '';
    } else if (route.form==='focus-step') {
      own='<form class="focus-edit" data-form="focus-step"><label class="field">准备评审讲稿的下一步<input name="step" maxlength="80" required value="'+esc(store.nextStep)+'"></label><div class="actions"><button type="button" class="primary" data-act="local-submit">保存下一步</button>'+act('close-form','取消')+'</div><span role="alert" class="form-error"></span></form>';
    } else {
      own='<div class="focus-owner"><div><strong>我负责准备评审讲稿</strong><span>下一步　'+esc(store.nextStep)+'</span></div><div class="actions">'+act('edit-step','更新下一步','more')+act('toggle-own','标记完成','action')+'</div></div>';
    }
    if (scope?.by==='worker') return own?'<div class="work-focus">'+heading+own+'</div>':'';
    const related='<div class="focus-related">'+
      link(dt(delegated.id),icon('list-checks')+'<span>已委托 · 讲稿资料整理</span><small>'+esc(statuses[delegated.state][0])+'</small>','link')+
      link(autoPage('watch','fields'),icon('radar')+'<span>关注 · 执行回调字段表</span><small>'+esc(shortTime(follow.success))+' 检查 · '+esc(watchState(follow).label)+'</small>','link')+'</div>';
    return '<div class="work-focus">'+heading+own+related+'</div>';
  }
  function requestFor(t) {
    if (t.state==='resource') {const r=unavailableInput(t);return {title:'恢复「'+r.title+'」以继续任务',symbol:'key-round',dest:fromTask(t,agentRoute('resources',r.id))};}
    if (t.state==='environment') {const issue=localWait(t);return {title:issue.tool?'在'+issue.device.title+'接入 '+issue.tool:'恢复「'+issue.device.title+'」以继续任务',symbol:'monitor',dest:fromTask(t,agentRoute('devices',issue.device.id))};}
    if (t.state==='dispatch') return {title:'确认「'+t.title+'」的执行条件',symbol:'users',dest:dt(t.id)};
    if (t.state==='review') {
      const delivery=asset(t.asset);
      if (!delivery) return {title:'验收「'+t.title+'」的结果',symbol:'list-checks',dest:dt(t.id)};
      return {title:'验收《'+delivery.title+'》'+(t.reviewScope?'的'+t.reviewScope:''),symbol:'file-check-2',dest:ar(delivery.id,task(t.id).ver)};
    }
    const types={
      access:['决定是否允许读取《Cimi One 评审记录》','key-round'],
      clarify:[t.request,'message-circle-question'],choose:[t.request,'list-checks'],
      blocked:['为评审材料选择替代来源','circle-alert'],failed:['处理「'+t.title+'」的执行失败','circle-alert']
    };
    const [title,symbol]=types[t.state];
    return {title,symbol,dest:dt(t.id)};
  }
  function attentionItems(p) {
    const tasks=personalTasks().filter(t=>required(t) && (!p || belongsTo(t,p))).map(t=>({...requestFor(t),p:t.p,taskId:t.id,review:t.state==='review',at:taskWhen(t),context:pName(t.p)+' · '+t.worker}));
    const sources=watchList().filter(v=>(!p || v.p===p) && watchState(v).key==='blocked').map(v=>({title:'恢复「'+v.title+'」的来源连接',
      p:v.p,symbol:'key-round',dest:watchAccessIssue(v)?agentRoute('resources',watchResource(v),{returnTo:workspaceUrl(autoPage('watch',v.id))}):autoPage('watch',v.id),at:v.checks[0]?.[0] || v.success,context:pName(v.p)+' · 持续关注'}));
    return tasks.concat(sources).sort((a,b)=>b.at.localeCompare(a.at));
  }
  function attentionSection(group=null) {
    const p=!group && project(route.attentionProject);
    const ids=group && new Set(group.tasks.map(t=>t.id));
    const items=attentionItems(p?.id).filter(item=>!group || (item.taskId?ids.has(item.taskId):group.by==='project'?(item.p || 'personal')===group.id:group.id==='unassigned'));
    const showAll=!!route.allRequests;
    const shown=showAll ? items : items.slice(0,3);
    const rows=shown.map(request => {
      const body='<span class="request-object">'+icon(request.symbol)+'<span class="row-main"><strong>'+esc(request.title)+'</strong><small>'+esc(request.context)+'</small></span></span>'+arrow;
      return link(request.dest,body,'row request-row');
    }).join('');
    const toggle=items.length>3 ? act('requests',showAll?'收起':'展开其余 '+(items.length-shown.length)+' 项','more','', 'aria-expanded="'+showAll+'"') : '';
    const scope=p?'<div class="meta">'+esc(p.name)+' '+more(w('overview',{allRequests:true,section:'attention'}),'所有项目')+'</div>':'';
    return '<section class="block"><div class="block-head"><div class="group-title"><h2 tabindex="-1" id="cw-attention-heading">需要我处理</h2><small>'+items.length+' 项</small></div>'+toggle+'</div>'+scope+(rows?'<div class="rows">'+rows+'</div>':empty('当前没有需要你处理的事项。'))+'</section>';
  }
  function recentProjectsSection(scope=null) {
    if (scope?.by==='worker' && scope.id!=='unassigned') return workerRecentProjects(scope);
    const visible=scope?.by==='worker'?new Set([...scope.tasks.map(t=>t.p),...store.focusItems.map(f=>f.p),...(!firstUse?['o']:[])]):null;
    const recent=recentProjectActivity().filter(({p,latest})=>latest && (!scope || (visible?visible.has(p.id):p.id===scope.id)));
    const rows=recent.slice(0,3).map(({p,latest}) => {
      const when=latest[1], t=latest[4]==='task' && task(latest[5]);
      const dest=t && t.asset && t.state==='review' && latest[2]==='提交验收' ? ar(t.asset,task(t.id).ver) : eventTarget(latest);
      const title=link(pr(p.id),esc(p.name),'recent-name');
      const event=latest[4]==='project' ? '<small>'+esc(latest[3])+'</small>' : link(dest,esc(projectEventLabel(latest,p.id,true))+' '+arrow,'recent-event');
      const date=Number(when.slice(5,7))+' 月 '+Number(when.slice(8,10))+' 日 · '+when.slice(11);
      return '<div class="recent-row"><div class="recent-lines">'+title+event+'</div><time datetime="'+esc(when.replace(' ','T'))+'">'+date+'</time></div>';
    }).join('');
    return block('最近项目',rows?'<div class="rows">'+rows+'</div>':empty('项目有新进展时会出现在这里。'),more(w('projects'),'全部项目'));
  }
  function workOverview(scope=null) {
    const rows=store.focusItems.filter(f=>(!f.done || f.id===route.focusId) && (!scope || (scope.by==='project'?(f.p || 'personal')===scope.id:scope.id==='unassigned'))).map(f=>
      '<article class="personal-focus" data-focus-id="'+esc(f.id)+'" tabindex="-1"><div class="group-title"><strong>'+esc(f.title)+'</strong>'+
      (f.kind==='own'?pill('本人事项'):'')+(f.p?more(pr(f.p),pName(f.p)):'')+'</div><details><summary>我的原话</summary><p>'+esc(f.quote)+'</p>'+more({screen:'home',messageId:f.messageId || f.id},'回到主对话原话')+'</details>'+
      (f.done?pill('已完成','live'):act('finish-focus','标记完成','more',f.id))+'</article>').join('');
    const sample=firstUse?'':focusSection(scope);
    const fallback=scope?'这个范围内还没有当前重点。':'可以在主对话中告诉我，当前最想推进什么。';
    return block('当前重点',rows+sample || empty(fallback))+attentionSection(scope)+recentProjectsSection(scope);
  }
  function overviewScope() {
    const by=route.summaryBy;
    if (!['project','worker'].includes(by)) return null;
    const {tasks,index}=workspaceTasks();
    let options;
    if (by==='project') {
      options=recentProjectActivity().map(({p})=>({id:p.id,name:p.name,tasks:tasks.filter(t=>t.p===p.id)}));
      if (tasks.some(t=>!t.p) || store.focusItems.some(f=>!f.p)) options.push({id:'personal',name:'个人通用空间',tasks:tasks.filter(t=>!t.p)});
    } else {
      options=index.rows.map(({id,name,tasks})=>({id,name,tasks}));
      options.push({id:'unassigned',name:'本人及未委托',tasks:tasks.filter(t=>!index.members.get(t.id)?.size)});
    }
    const selected=options.find(item=>item.id===route.summaryId) || options[0] || {id:'',name:'',tasks:[]};
    return {by,options,index,...selected};
  }
  function overviewControls(scope) {
    const modes=[['all','整体'],['project','按项目'],['worker','按 Worker']].map(([id,label])=>
      act('summary-by',label,'',id,'aria-pressed="'+((scope?.by || 'all')===id)+'"')).join('');
    let selector='';
    if (scope) {
      const label=scope.by==='project'?'选择项目':'选择 Worker';
      selector=scope.options.length?'<label class="summary-scope">'+icon(scope.by==='project'?'folder':'bot')+'<select data-change="summary-scope" aria-label="'+label+'">'+scope.options.map(o=>
        '<option value="'+esc(o.id)+'"'+(o.id===scope.id?' selected':'')+'>'+esc(o.name)+' · '+o.tasks.length+' 项任务</option>').join('')+'</select></label>':'<small>还没有可选项目</small>';
    }
    return '<div class="overview-controls"><div class="view-switch" role="group" aria-label="概况查看维度">'+modes+'</div>'+selector+'</div>';
  }
  function workerRecentProjects(scope) {
    const recent=new Map();
    for (const t of scope.tasks) {
      const p=project(t.p),person=scope.index.members.get(t.id)?.get(scope.id);
      if (!p || !person) continue;
      const event=runFor(t).events.findLast(e=>e.person===person) || {at:t.created || '',label:'已参与任务'};
      const prior=recent.get(p.id);
      if (!prior || prior.event.at<event.at) recent.set(p.id,{p,t,person,event});
    }
    const rows=[...recent.values()].sort((a,b)=>b.event.at.localeCompare(a.event.at)).slice(0,3).map(({p,t,person,event})=>{
      const dest=workerDest(t,person,event.step);
      if (event.step!=null) {dest.cycle=event.cycle;dest.eventAt=event.at;}
      return '<div class="recent-row"><div class="recent-lines">'+link(pr(p.id),esc(p.name),'recent-name')+link(dest,esc(t.title+' · '+event.label)+' '+arrow,'recent-event')+'</div>'+
        (event.at?'<time datetime="'+esc(event.at.replace(' ','T'))+'">'+esc(timeLabel(event.at))+'</time>':'')+'</div>';
    }).join('');
    return block('最近项目',rows?'<div class="rows">'+rows+'</div>':empty('这位 Worker 还没有参与项目任务。'),more(w('projects'),'全部项目'));
  }
  function workPage() {
    const tab=route.tab || 'overview',showControls=integrated() && tab==='overview';
    const scope=showControls?overviewScope():null;
    const panel=tab==='projects'?projectsPage():tab==='tasks'?tasksPage():workOverview(scope);
    return pageHeading('我的工作')+tabs('work',tab,panel,showControls?overviewControls(scope):'');
  }
  const scopeName = scope => scope==='all'?'所有项目':pName(scope);
  const formatUses = () => ({...(firstUse?{}:priorFormats),...store.onceFormats});
  function preferences() {
    const uses=Object.entries(formatUses()).filter(([,u])=>u.table!==false), ids=new Set(uses.map(([,u])=>u.p).filter(Boolean));
    for (const id of Object.keys(store.prefEdits)) if (id.startsWith('table:')) ids.add(id.slice(6));
    const items=seedPreferences.filter(m=>!firstUse || store.prefEdits[m.id]).map(m=>({...m,state:'on',origin:'explicit'}));
    for (const p of ids) {
      const evidence=uses.filter(([,u])=>u.p===p).map(([tid,u])=>({tid,...u})).sort((a,b)=>b.at.localeCompare(a.at));
      const id='table:'+p;
      if (evidence.length<2 && !store.prefEdits[id]) continue;
      items.push({id,text:formatTitle,scope:p,type:'compare',slot:'format',origin:'inferred',state:'pending',evidence,at:evidence[0]?.at || ''});
    }
    for (const id of Object.keys(store.prefEdits).filter(id=>id.startsWith('brief:')))
      items.push({id,scope:id.slice(6),text:seedPreferences[0].text,slot:'structure',type:'review',origin:'explicit',state:'on'});
    return items.map(m=>({...m,...store.prefEdits[m.id]})).filter(m=>!['deleted','dismissed'].includes(m.state));
  }
  const preference=id=>preferences().find(m=>m.id===id);
  function fitsUse(type,t) {
    const subject=t.title+' '+t.goal;
    if (type==='review') return /评审|汇报|讲稿|报告|方案/.test(subject);
    if (type==='compare') return /比[较对]|对[照比]|差异|字段|回调|重试/.test(subject);
    return true;
  }
  function applicablePrefs(t) {
    const matches=preferences().filter(m=>m.state==='on' && (m.scope==='all' || m.scope===t.p) && fitsUse(m.type,t));
    const bySlot=new Map();
    matches.sort((a,b)=>Number(a.scope!=='all')-Number(b.scope!=='all') || a.at.localeCompare(b.at));
    for (const m of matches) bySlot.set(m.slot,m);
    return [...bySlot.values()];
  }
  function usesTable(text) {
    return /表格|对照表/.test(text) && !/(?:不用|不要|不再|别用|取消|无需|不使用|停用).{0,8}(?:表格|对照表)/.test(text);
  }
  const freezePref=m=>({id:m.id,text:m.text,scope:m.scope,...(m.slot==='format' && usesTable(m.text)?{table:true}:{})});
  function taskContext(t) {
    if (Object.hasOwn(store.taskContexts,t.id)) return store.taskContexts[t.id];
    const prefs=t.id==='flow'?[freezePref(seedPreferences[0])]:t.id==='materials'?seedPreferences.map(freezePref):[];
    return {prefs,methods:[],facts:[]};
  }
  function prepareContext(t) {
    const subject=t.title+' '+t.goal, ctx={prefs:applicablePrefs(t).map(freezePref),methods:[],facts:[]};
    if (!firstUse && /回调|重试|执行编号/.test(subject) && t.p==='h') ctx.methods.push('two-runs');
    if (!firstUse && /工作台|任务空间|交互边界/.test(subject) && t.p==='o') ctx.methods.push('entry-check');
    for (const k of knowledge(t.p)) {
      const words=k.title.match(/回调|编号|子任务|验收|任务空间|产品名|重试/g);
      if (words?.some(word=>subject.includes(word))) ctx.facts.push([k.p,k.key,k.revision]);
      if (ctx.facts.length===2) break;
    }
    store.taskContexts[t.id]=ctx;
  }
  function useInTask(t,m) {
    const ctx=taskContext(t);
    const prefs=ctx.prefs.filter(x=>x.id!==m.id && !((m.slot==='format' && x.table) || preference(x.id)?.slot===m.slot));
    store.taskContexts[t.id]={...ctx,prefs:prefs.concat(freezePref(m))};
  }
  function noteLocalFormat(t,quote,table=true) {
    const ctx=taskContext(t);
    if (ctx.prefs.some(m=>m.table)) store.taskContexts[t.id]={...ctx,prefs:ctx.prefs.filter(m=>!m.table)};
    store.onceFormats[t.id]={p:t.p,quote,at:nextStamp(),...(table?{}:{table:false})};
  }
  function updatePref(id,change) {
    store.prefEdits[id]={...store.prefEdits[id],...change,at:nextStamp()};
  }
  function confirmFormat(p,quote,t,personal=false,applyNow=true) {
    const id='table:'+p, at=nextStamp();
    const observation={...(t?{tid:t.id}:{}),quote,at};
    store.prefEdits[id]={state:'on',text:formatTitle,scope:p,type:'compare',slot:'format',at,
      origin:personal?'explicit':(preference(id)?.origin || 'explicit'),confirmation:observation};
    const m=preference(id);
    if (applyNow && t && (p==='all' || t.p===p)) useInTask(t,m);
    return m;
  }
  function matchesSuggestion(m,t) {
    return t && t.state==='running' && t.p===m.scope && fitsUse(m.type,t) &&
      !formatUses()[t.id] && !applicablePrefs(t).some(pref=>pref.slot==='format');
  }
  function suggestionTask(m) {
    if (m.state!=='pending') return null;
    const seen=store.prompted[m.id];
    if (seen) return matchesSuggestion(m,task(seen))?task(seen):null;
    return allTasks().find(t=>matchesSuggestion(m,t)) || null;
  }
  function suggestionFor(t) {
    return preferences().find(m=>m.state==='pending' && suggestionTask(m)?.id===t.id);
  }
  function chooseFormat(t,id,choice) {
    const m=preference(id);
    if (!m || suggestionFor(t)?.id!==id || !['project','once','skip'].includes(choice)) return;
    if (choice==='project') confirmFormat(t.p,'以后这个项目的方案和字段对照都用表格。',t);
    else {
      if (choice==='once') noteLocalFormat(t,'这次用表格，只用于当前任务。');
      updatePref(id,{state:'dismissed'});
    }
    store.prompted[id]=t.id;
    render();save();announce(choice==='project'?'已记为项目偏好':choice==='once'?'已记录本次要求':'已沿用当前安排');
  }
  function taskFormatPrompt(t) {
    const m=suggestionFor(t);
    if (!m) {
      const once=formatUses()[t.id], saved=taskContext(t).prefs.find(x=>x.table);
      if (!once && !saved) return '';
      const label=once?'本次格式 · '+(once.table===false?'文字说明':'表格'):'已采用 '+scopeName(saved.scope)+'的表格偏好';
      return '<div class="format-receipt">'+icon('check')+'<span>'+esc(label)+'</span>'+more(dt(t.id,{tab:'records'}),'查看本次依据')+'</div>';
    }
    return '<aside class="preference-prompt"><div class="meta">'+icon('message-square')+'Cimi One 推测 · '+esc(pName(t.p))+'</div><h3>这次也用表格列出差异吗？</h3><p>此前有 '+m.evidence.length+' 条任务明确要求用表格。'+more(mr('personal',{entry:m.id}),'查看依据')+'</p><div class="actions">'+
      act('format-project','记为项目偏好','primary',m.id)+act('format-once','仅本次用表格','action',m.id)+act('format-skip','沿用当前安排','more',m.id)+'</div></aside>';
  }
  function prefOrigin(m) {
    if (m.origin!=='inferred') return '我明确说过';
    return m.state==='pending'?'Cimi One 推测':'Cimi One 推测 · 我已确认';
  }
  function prefEditor(m) {
    const scopes=[['all','所有项目'],...projects().map(p=>[p.id,p.name])];
    const options=(items,selected)=>items.map(([key,label])=>'<option value="'+esc(key)+'" '+(key===selected?'selected':'')+'>'+esc(label)+'</option>').join('');
    return '<form class="form memory-form" data-form="pref-edit" data-id="'+esc(m.id)+'"><label class="field">记忆内容<textarea name="text" maxlength="120" required>'+esc(m.text)+'</textarea></label>'+
      '<div class="memory-fields"><label class="field">适用范围<select name="scope">'+options(scopes,m.scope)+'</select></label><label class="field">何时采用<select name="use">'+options(Object.entries(useTypes),m.type)+'</select></label></div>'+
      '<div class="actions">'+act('local-submit',m.state==='pending'?'确认并保存':'保存修改','primary')+act('close-form','取消','action')+'</div><span class="form-error" role="alert"></span></form>';
  }
  function sourceQuote(s) {
    const t=s.tid && task(s.tid);
    const where=t?more(dt(t.id,{tab:'records'}),t.title):'<span>主对话</span>';
    return '<div class="memory-source"><blockquote>“'+esc(s.quote)+'”</blockquote><div class="meta">'+where+'<time>'+esc(s.at)+'</time></div></div>';
  }
  function personalDetail(m) {
    const pending=m.state==='pending', target=pending?suggestionTask(m):null;
    const state=pending?'待确认':m.state==='off'?'已停用':'使用中';
    const sources=[m.confirmation,m.source,...(m.evidence || [])].filter(Boolean);
    let controls='';
    if (route.form==='pref-edit') controls=prefEditor(m);
    else if (route.form==='pref-delete') controls='<div class="notice"><h3>删除这条记忆？</h3><p>后续任务会停止引用这条记忆。历史任务保留当时的使用记录。</p><div class="actions">'+act('pref-delete','确认删除','action',m.id)+act('close-form','取消','more')+'</div></div>';
    else controls='<div class="actions">'+(pending && target?link(dt(target.id,{tab:'progress'}),'到任务中确认','primary'):'')+
      act('pref-edit-form',pending?'确认并选择范围':'编辑内容与范围','action',m.id)+
      (!pending?act('pref-switch',m.state==='off'?'恢复使用':'停用','action',m.id):'')+act('pref-delete-form','删除','more',m.id)+'</div>';
    const used=allTasks().filter(t=>taskContext(t).prefs.some(p=>p.id===m.id));
    return back()+'<article class="article memory-article"><header><div class="meta">'+esc(prefOrigin(m))+pill(state,pending?'wait':m.state==='on'?'live':'')+'</div><h2>'+esc(m.text)+'</h2>'+
      '<div class="meta"><span>适用范围　'+esc(scopeName(m.scope))+'</span><span>何时采用　'+esc(useTypes[m.type])+'</span><span>更新于 '+esc(m.at)+'</span></div></header>'+controls+
      '<section class="read-section"><h3>来源原话</h3>'+sources.map(sourceQuote).join('')+'</section>'+
      (used.length?'<section class="reference"><h3>采用过这条记忆的任务</h3>'+used.map(t=>more(dt(t.id,{tab:'records'}),t.title)).join('')+'</section>':'')+'</article>';
  }
  function personalPage() {
    const list=preferences(), m=list.find(x=>x.id===route.entry);
    if (m) return personalDetail(m);
    const groups=[['on','使用中的记忆'],['pending','待确认的偏好'],['off','已停用']];
    const rows=groups.map(([state,title])=>{
      const selected=list.filter(x=>x.state===state).sort((a,b)=>Number(b.scope==='all')-Number(a.scope==='all') || b.at.localeCompare(a.at));
      if (!selected.length) return '';
      const body=selected.map(m=>{
        const dest=mr('personal',{entry:m.id}),target=state==='pending'?suggestionTask(m):null;
        const tail=target?link(dt(target.id,{tab:'progress'}),'到任务中确认 '+arrow,'more'):more(dest,'查看');
        return '<div class="row memory-row"><div class="row-main">'+link(dest,esc(m.text),'memory-title')+
          '<small>'+esc(scopeName(m.scope))+' · '+esc(useTypes[m.type])+'</small></div><span class="memory-origin">'+esc(prefOrigin(m))+'</span>'+tail+'</div>';
      }).join('');
      return block(title,'<div class="rows">'+body+'</div>','',countWords(selected.length));
    }).join('');
    return rows || empty('还没有可用的记忆。可以在主对话中说出自己的工作偏好。');
  }
  function experiencePage() {
    const method=methods.find(x=>x.id===route.entry);
    if (!method) return block('已验证的做法','<div class="rows">'+methods.map(x=>row(mr('experience',{entry:x.id}),x.title,pName(x.p)+' · '+x.scope,pill(x.kind))).join('')+'</div>','',countWords(methods.length));
    const x=method,t=task(x.source);
    const examplesUsed=allTasks().filter(t=>taskContext(t).methods.includes(x.id));
    return back()+'<article class="article memory-article"><header><div class="meta">'+esc(pName(x.p))+' · '+esc(x.kind)+pill('已验证','live')+'</div><h2>'+esc(x.title)+'</h2></header>'+
      '<section class="read-section"><h3>适用场景</h3><p>'+esc(x.scope)+'</p></section><section class="read-section"><h3>怎么做</h3><ol class="method-steps">'+x.steps.map(step=>'<li>'+esc(step)+'</li>').join('')+'</ol></section>'+
      '<section class="read-section"><h3>验证记录</h3><p>'+esc(x.proof)+'</p><small>'+esc(x.at)+'</small></section>'+
      '<div class="reference"><h3>来源</h3>'+more(dt(t.id,{tab:'records'}),t.title)+more(ar(x.asset,x.ver),asset(x.asset).title+' · 当时的交付')+'</div>'+
      (examplesUsed.length?'<div class="reference"><h3>已复用的任务</h3>'+examplesUsed.map(t=>more(dt(t.id,{tab:'records'}),t.title)).join('')+'</div>':'')+'</article>';
  }
  function memoryPage() {
    const tab=tabSets.memory.some(([key])=>key===route.tab)?route.tab:'personal';
    const body=tab==='knowledge'?knowledgeBrowser(null):tab==='experience'?experiencePage():personalPage();
    return pageHeading('知识与记忆')+tabs('memory',tab,body);
  }
  const autoPage=(tab,entry,extra={})=>({screen:'proactive',tab,...(entry?{entry}:{}),...extra});
  const demoEpoch=Date.UTC(2026,11,1,14);
  const stamp=date=>date.toISOString().slice(0,16).replace('T',' ');
  const asDate=value=>new Date(value.replace(' ','T')+'Z');
  const demoNow=()=>stamp(new Date(demoEpoch+store.clock*60000));
  const shortTime=value=>value ? value.slice(5).replace('-','.') : '尚无记录';
  const dayNames=['日','一','二','三','四','五','六'];
  const frequencyNames={workdays:'每个工作日',daily:'每天',...Object.fromEntries(dayNames.map((v,i)=>['week'+i,'每周'+v]))};
  const feed={
    'field-base':{label:'11.30 18:00',section:'重试回调',text:'重试回调必须携带原任务编号，执行编号可省略。'},
    'field-new':{label:'12.01 10:15',section:'重试回调',text:'重试回调必须同时携带原任务编号和本次执行编号。'},
    'review-log':{label:'11.30 16:00',section:'评审议题',text:'本周评审集中查看工作台、任务空间与项目归集。'}
  };
  const seedWatches=[
    {id:'fields',p:'h',title:'执行回调字段表',source:'callback-feed',seen:'field-new',mode:'on',pace:'每小时',keyword:'',until:'',
     success:'2026-12-01 10:20',events:[{id:'field-new',from:'field-base',to:'field-new',at:'2026-12-01 10:20',title:'重试回调的执行编号改为必填'}],
     checks:[['2026-12-01 10:20','发现变化'],['2026-12-01 09:20','无变化']]},
    {id:'review-watch',p:'o',title:'周五评审议题',source:'review-feed',seen:'review-log',mode:'on',pace:'每个工作日上午',until:'',
     success:'2026-11-30 16:30',blocked:true,events:[],checks:[['2026-12-01 09:10','读取授权到期'],['2026-11-30 16:30','无变化']]},
    {id:'plan-watch',p:'h',title:'Agent 协作方案的验收版本',source:'asset:plan',seen:'v2',mode:'on',pace:'每个工作日上午',until:'',
     success:'2026-12-01 09:20',events:[],checks:[['2026-12-01 09:20','无变化']]}
  ];
  const baseSchedule={id:'weekly',p:'o',title:'周五汇总项目进展',freq:'week5',time:'16:00',output:'项目周报',mode:'on'};
  function mergedRules(seeds,edits) {
    const byId=new Map(seeds.filter(r=>!firstUse || edits[r.id]).map(r=>[r.id,r]));
    for (const [id,change] of Object.entries(edits)) byId.set(id,{...byId.get(id),...change,id});
    return [...byId.values()];
  }
  const watchList=()=>mergedRules(seedWatches,store.watches);
  const watchById=id=>watchList().find(v=>v.id===id);
  const scheduleList=()=>mergedRules([baseSchedule],store.schedules);
  const ruleById=id=>scheduleList().find(v=>v.id===id);
  const ruleScope=r=>r.allProjects?'我的全部项目':pName(r.p);
  const watchEdit=(id,props)=>{store.watches[id]={...store.watches[id],...props};};
  const ruleEdit=(id,props)=>{store.schedules[id]={...store.schedules[id],...props};};
  function watchSources() {
    const entries=[{id:'callback-feed',p:'h',title:'执行回调字段表 · 仓库接口定义',where:'Cimi Harness 代码仓库 / 回调接口定义',detail:'字段含义和适用范围',asset:'fields-doc',latest:'field-new'},
      {id:'review-feed',p:'o',title:'Cimi One 评审记录',where:'Cimi One 评审记录 / 周五评审',detail:'评审议题和讨论范围',latest:'review-log'}];
    for (const item of assetCatalog()) {
      const baseline=currentVersion(asset(item.id));
      if (baseline) entries.push({id:'asset:'+item.id,p:item.p,title:item.title+' · 已验收产物',where:pName(item.p)+' / '+item.title,detail:'已验收的内容',asset:item.id,latest:baseline.id});
    }
    return entries.filter(s=>!firstUse || s.id.startsWith('asset:') || watchList().some(w=>w.source===s.id));
  }
  const sourceOf=id=>watchSources().find(x=>x.id===id);
  function watchExcerpt(source,revision) {
    if (!source || !revision) return null;
    if (!source.id.startsWith('asset:')) return feed[revision] || null;
    const v=asset(source.asset)?.versions.find(x=>x.id===revision);
    return v?{label:v.name,section:v.section,text:v.para}:null;
  }
  function isWatchLive(v) {return v.mode==='on' && (!v.until || v.until>=demoNow().slice(0,10));}
  function activeAlert(v) {
    return v.events.find(e=>!e.task && !e.dismissed && (!e.snooze || e.snooze<=demoNow()));
  }
  function watchResource(v) {
    return v.source==='callback-feed'?'repo':v.source==='review-feed'?'odocs':null;
  }
  const watchAccessIssue=v=>store.resourceAccess[watchResource(v)];
  function watchState(v) {
    if (!isWatchLive(v)) return {key:'inactive',label:v.mode==='paused'?'已暂停':v.mode==='ended'?'已结束':'已到期',tone:''};
    if (v.blocked || watchAccessIssue(v) || !sourceOf(v.source)) return {key:'blocked',label:'检查受阻',tone:'wait'};
    if (activeAlert(v)) return {key:'changed',label:'有变化',tone:'info'};
    return {key:'quiet',label:'关注中',tone:'live'};
  }
  function sameChange(v,e,peer,event) {
    return v.source===peer.source && e.from===event.from && e.to===event.to;
  }
  function putAlert(v,id,props) {
    const e=v.events.find(x=>x.id===id);
    if (!e) return;
    for (const peer of watchList()) {
      if (peer.events.some(x=>sameChange(v,e,peer,x)))
        watchEdit(peer.id,{events:peer.events.map(x=>sameChange(v,e,peer,x)?{...x,...props}:x)});
    }
  }
  function checkWatch(v,restoring=false) {
    if (!isWatchLive(v) || watchAccessIssue(v) || (v.blocked && !restoring)) return;
    const source=sourceOf(v.source);
    if (!source) return;
    const at=nextStamp(),prev=watchExcerpt(source,v.seen),cur=watchExcerpt(source,source.latest);
    const changed=!!(prev && cur && v.seen!==source.latest && prev.text!==cur.text);
    const sentences=s=>s.text.split(/[。！？\n]+/).map(part=>part.trim()).filter(Boolean);
    let relevant=changed;
    if (changed && v.keyword) {
      const before=sentences(prev),after=sentences(cur);
      const changedLines=before.filter(x=>!after.includes(x)).concat(after.filter(x=>!before.includes(x)));
      relevant=[prev.section,cur.section,...changedLines].some(x=>x.includes(v.keyword));
    }
    const existing=v.events.some(e=>e.to===source.latest);
    let events=v.events;
    if (relevant && !existing) {
      const e={id:source.latest,from:v.seen,to:source.latest,at,title:cur.section+'的内容已更新'};
      const peer=watchList().flatMap(w=>w.events.filter(x=>sameChange(v,e,w,x)))[0];
      if (peer) Object.assign(e,{task:peer.task,snooze:peer.snooze,dismissed:peer.dismissed});
      events=[e,...events];
    }
    const result=restoring?'已恢复连接 · '+(relevant?'发现变化':'无新变化'):relevant && !existing?'发现变化':changed?'未命中提醒条件':'无新变化';
    const checks=[[at,result],...v.checks];
    watchEdit(v.id,{blocked:false,success:at,seen:source.latest,checks,events});
  }
  function newWatch(source,title,keyword='',pace='每个工作日上午',until='') {
    const id='watch-'+(Object.keys(store.watches).length+1),at=nextStamp();
    const unavailable=watchAccessIssue({source:source.id});
    const blocked=source.id==='review-feed' && !!watchById('review-watch')?.blocked;
    watchEdit(id,{title,p:source.p,source:source.id,keyword,pace,until,mode:'on',seen:blocked || unavailable?'':source.latest,success:blocked || unavailable?'':at,
      blocked,events:[],checks:[[at,blocked || unavailable?'等待读取授权':'已建立关注基线']]});
    return id;
  }
  function addAnalysis(v,e) {
    if (e.task && task(e.task)) return e.task;
    const source=sourceOf(v.source),doc=source.asset && asset(source.asset);
    const references=[];
    if (doc) references.push([doc.id,currentVersion(doc)?.id,'项目参考']);
    const blueprint=asset('blueprint');
    if (v.id==='fields' && blueprint && currentVersion(blueprint)) references.push([blueprint.id,currentVersion(blueprint).id,'评审依据']);
    const id='impact-'+(store.tasks.length+1),t={id,p:v.p,refs:v.id==='fields'?['o']:[],watchOrigin:{id:v.id,event:e.id,refs:references},
      title:'分析'+v.title+'变化的影响',goal:'对照「'+e.title+'」的前后原文，核对受影响的工作并提出跟进建议。',state:'running',
      worker:'架构研究员',date:demoNow().slice(5,10).replace('-','.'),created:demoNow(),matchReason:'从「'+v.title+'」的变化提醒发起，沿用关注项所属项目。'};
    assignWork(t,'','tech');
    store.tasks.push(t);prepareContext(t);
    putAlert(v,e.id,{task:id});
    addEvent(t.p,'任务开始','从变化提醒发起 · '+t.title,'task',id);
    return id;
  }
  function runsFor(id) {
    return allTasks().filter(t=>t.run?.rule===id).sort((a,b)=>b.run.at.localeCompare(a.run.at));
  }
  function nextDue(rule,after=demoNow()) {
    if (rule.mode!=='on') return '';
    const d=asDate(after);const [hours,minutes]=rule.time.split(':').map(Number);
    d.setUTCHours(hours,minutes,0,0);
    for (let i=0;i<8;i++,d.setUTCDate(d.getUTCDate()+1)) {
      const dow=d.getUTCDay(),at=stamp(d);
      if (at>after && (rule.freq==='daily' || (rule.freq==='workdays' && dow>0 && dow<6) || rule.freq==='week'+dow)) return at;
    }
    return '';
  }
  function periodStart(at,freq) {
    const d=asDate(at);
    if (freq.startsWith('week')) d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));
    return stamp(d).slice(0,10)+' 00:00';
  }
  function makeRunDocument(t) {
    const r=t.run,from=r.from || periodStart(r.at,'week5'), until=r.at;
    const activities=r.allProjects?sample(seedEvents).concat(store.events).sort((a,b)=>b[1].localeCompare(a[1])):eventsFor(t.p);
    const eligible=activities.filter(e=>e[1]>=from && e[1]<=until);
    const evidence=[],keys=new Set();
    for (const e of eligible) {
      if (!['task','asset','decision'].includes(e[4]) || keys.has(e[4]+'|'+e[5]+'|'+(e[6] || ''))) continue;
      const owner=e[4]==='task'?task(e[5]):e[4]==='asset'?task(asset(e[5])?.versions.find(v=>v.id===e[6])?.task):null;
      if (owner?.run || (r.output==='字段核对清单' && !/回调|编号|字段|重试/.test((owner?.title || '')+e[3]))) continue;
      keys.add(e[4]+'|'+e[5]+'|'+(e[6] || ''));
      evidence.push([e[4],e[5],e[6] || '',e[3],e[2],e[1]]);
    }
    const labels=r.output==='字段核对清单'?['已有字段依据','待核对记录']:['已确认的成果与决定','进展与待跟进事项'];
    const groups=[[],[]];
    for (const line of evidence) groups[['验收通过','产物归集','确认决策'].includes(line[4])?0:1].push(shortTime(line[5])+'　'+line[3]);
    const para=groups.map((items,i)=>labels[i]+'\n'+(items.join('\n') || '本期没有记录到相关活动。')).join('\n\n');
    let content=para;
    if (r.output==='字段核对清单' && t.p==='h') {
      const fields=asset('fields-doc');
      const accepted=eventsFor('h').find(e=>e[4]==='asset' && e[5]===fields.id && e[1]<=until && confirmedEvent(e));
      if (accepted) {
        const ver=accepted[6],v=fields.versions.find(x=>x.id===ver);
        if (v) {
          content='本期核对项\n任务编号 · 核对同一任务的两次回调能否关联。\n执行编号 · 检查每次尝试能否独立定位。\n回调状态 · 分别核查各次尝试的结果。\n\n字段依据\n'+v.para+'\n\n'+para;
          if (!evidence.some(x=>x[0]==='asset' && x[1]===fields.id && x[2]===ver))
            evidence.push(['asset',fields.id,ver,'核对依据 · '+fields.title+' '+v.name]);
        }
      }
    }
    return {title:t.title,kind:r.output,section:from.slice(5,10).replace('-','.')+' — '+until.slice(5,10).replace('-','.'),p:t.p,para:content,
      change:'整理本期 '+evidence.length+' 条可追溯记录，供发起人验收。',evidence:evidence.map(x=>x.slice(0,4)),layout:presentation(t)};
  }
  function runDueRules(until) {
    const due=[];
    for (const r of scheduleList().filter(x=>x.mode==='on')) {
      let when=nextDue(r);
      while (when && when<=until) {
        if (!runsFor(r.id).some(t=>t.run.at===when)) due.push({r,when});
        when=nextDue(r,when);
      }
    }
    due.sort((a,b)=>a.when.localeCompare(b.when));
    for (const {r,when} of due) {
      store.clock=Math.max(store.clock,(asDate(when).getTime()-demoEpoch)/60000);
      const date=when.slice(5,10).replace('-','.'),id='run-'+r.id+'-'+when.replace(/\D/g,'');
      const t={id,p:r.p,title:(r.allProjects?'个人':pName(r.p))+' '+r.output+' · '+date,goal:r.title+'，整理「'+ruleScope(r)+'」这一期的已授权工作记录并提交「'+r.output+'」。',
        run:{rule:r.id,at:when,from:periodStart(when,r.freq),output:r.output,allProjects:!!r.allProjects},created:when,date,state:'running',worker:r.output==='字段核对清单'?'架构研究员':'方案撰写员'};
      assignWork(t,'',r.output==='字段核对清单'?'tech':'write');
      store.tasks.push(t);prepareContext(t);
      addEvent(t.p,t.dispatch.code?'等待分派':'任务开始','定时委托已触发 · '+t.title,'task',t.id);
      if (task(t.id).state==='running') submitResult(t);
    }
    return due.length;
  }
  function proactiveFacts(t) {
    if (t.run) return {criterion:'按本期约定的日期和项目整理记录，列明已确认的成果与需跟进的工作。',
      check:'每条引用都对应本期的项目记录。',proof:'可以在报告中逐条打开来源，核对项目、日期与当时的进展。',open:'未记录的线下工作可在验收时补充。'};
    const v=watchById(t.watchOrigin.id),e=v?.events.find(x=>x.id===t.watchOrigin.event),s=v && sourceOf(v.source);
    if (!e || !s || watchAccessIssue(v)) return {};
    const before=watchExcerpt(s,e.from)?.text || '',after=watchExcerpt(s,e.to)?.text || '';
    const advice=v.source==='callback-feed'?'重试回调的发送方需要同时提供两个编号。建议补一个缺少执行编号的用例，并更新周五评审用的字段说明。':'需要按更新后的「'+(watchExcerpt(s,e.to)?.section || v.title)+'」核对项目的相关引用。';
    return {criterion:'说明具体改动、影响范围及可执行的跟进建议。',result:advice,check:'已对照两次来源快照和任务所引用的项目资料。',proof:before+' → '+after,open:'实际系统与业务方是否已完成调整，需后续核实。'};
  }
  function reportEvidence(t) {
    const list=t.document?.evidence || [];
    if (!list.length) return '';
    return '<div class="reference"><h3>本期引用</h3>'+list.map(([type,id,ver,title])=>more(type==='asset'?ar(id,ver):type==='decision'?dr(decision(id)):dt(id,{tab:'records'}),title)).join('')+'</div>';
  }
  function proactiveOrigin(t) {
    if (t.run) return '<section class="read-section"><h3>来源委托</h3>'+more(autoPage('schedule',t.run.rule),ruleById(t.run.rule).title)+'<p class="caption">本期触发　'+esc(shortTime(t.run.at))+' · 北京时间</p>'+reportEvidence(t)+'</section>';
    if (!t.watchOrigin) return '';
    const v=watchById(t.watchOrigin.id),e=v?.events.find(x=>x.id===t.watchOrigin.event);
    return e?'<section class="read-section"><h3>来源提醒</h3>'+more(autoPage('watch',v.id,{change:e.id}),e.title)+'<p class="caption">'+esc(shortTime(e.at))+' · '+esc(sourceOf(v.source)?.where || '来源已不可用')+'</p></section>':'';
  }
  function autoRow(dest,title,note,meta,status,extra='') {
    return '<article class="auto-row"><div class="line-head">'+link(dest,esc(title),'entry-name')+status+'</div>'+
      (note?'<p>'+esc(note)+'</p>':'')+'<div class="line-foot"><span>'+esc(meta)+'</span>'+extra+'</div></article>';
  }
  function listGroup(title,rows,action='') {
    return block(title,'<div class="rows">'+rows.join('')+'</div>',action,rows.length+' 项');
  }
  function watchRows() {
    const urgent=[],rest=[],inactive=[];
    for (const v of watchList()) {
      const s=watchState(v),change=activeAlert(v),d=autoPage('watch',v.id);
      const note=s.key==='blocked'?(watchAccessIssue(v)?'来源'+accessLabel(watchResource(v))+'，等待恢复。':'读取授权已到期，最近一次检查未能完成。'):change && s.key==='changed'?change.title:
        v.events[0]?.snooze>demoNow() && !v.events[0].task && !v.events[0].dismissed?'本次提醒已延后至 '+shortTime(v.events[0].snooze):
        v.events[0]?.task?'最近一次变化已关联影响分析。':v.events[0]?.dismissed?'最近一次提醒已处理。':
        s.key==='quiet'?(v.source.startsWith('asset:')?'已验收版本 '+v.seen.toUpperCase()+' · 最近检查未发现变化。':'最近检查未发现符合条件的变化。'):sourceOf(v.source)?.detail;
      const label=s.key==='changed'?'查看变化':s.key==='blocked'?'查看原因':'查看关注';
      const item=autoRow(d,v.title,note,pName(v.p)+' · 最近成功检查 '+shortTime(v.success),pill(s.label,s.tone),more(d,label));
      if (['changed','blocked'].includes(s.key)) urgent.push(item);
      else if (s.key==='inactive') inactive.push(item);
      else rest.push(item);
    }
    const add=link(autoPage('watch',null,{form:'new'}),icon('plus')+'新建关注','action');
    return block('有变化或需处理',urgent.length?'<div class="rows">'+urgent.join('')+'</div>':empty('当前没有新的变化或受阻的检查。'),add,urgent.length+' 项')+
      (rest.length?listGroup('其他正在关注',rest):'')+(inactive.length?listGroup('暂停或已结束',inactive):'');
  }
  function changePanel(v,e) {
    const source=sourceOf(v.source),from=watchExcerpt(source,e.from),to=watchExcerpt(source,e.to);
    if (!from || !to) return '';
    const older=Array.from(from.text),newer=Array.from(to.text),limit=Math.min(older.length,newer.length);
    let prefix=0,suffix=0;
    while (prefix<limit && older[prefix]===newer[prefix]) prefix++;
    while (prefix+suffix<limit && older[older.length-1-suffix]===newer[newer.length-1-suffix]) suffix++;
    const side=(label,snap,id)=>{
      const chars=Array.from(snap.text),end=chars.length-suffix,changed=chars.slice(prefix,end).join('');
      const quote=esc(chars.slice(0,prefix).join(''))+(changed?'<mark>'+esc(changed)+'</mark>':'')+esc(chars.slice(end).join(''));
      const ref=link(autoPage('watch',v.id,{change:e.id,snapshot:id}),'查看来源原文 '+arrow,'more','aria-label="查看'+label+'的来源原文"');
      return '<section><small>'+label+' · '+esc(snap.label)+'</small><p>'+quote+'</p>'+ref+'</section>';
    };
    const caption=e.task?'已关联影响分析':e.dismissed?'已忽略本次提醒':e.snooze>demoNow()?'已延后至 '+shortTime(e.snooze):'变化提醒';
    let actions=e.task?more(dt(e.task),'打开分析任务 · '+statuses[task(e.task).state][0]):act('auto-analyze','分析影响','primary',e.id);
    if (!e.task && !e.dismissed && isWatchLive(v)) {
      if (e.snooze>demoNow()) actions+=act('auto-unsnooze','恢复本次提醒','action',e.id);
      else actions+=act('auto-snooze-form','稍后提醒','action',e.id);
      actions+=act('auto-dismiss','忽略本次','more',e.id);
    }
    if (route.form==='snooze' && !e.task) actions=act('auto-hour','一小时后','primary',e.id)+act('auto-tomorrow','明天 09:00','action',e.id)+act('close-form','取消','more');
    return '<section class="read-section"><div class="meta">'+esc(caption)+' · '+esc(shortTime(e.at))+'</div><h3>'+esc(e.title)+'</h3>'+
      '<p class="auto-source">'+esc(source.where)+' / '+esc(to.section)+'</p><div class="sources-compare auto-diff">'+side('变化前',from,e.from)+side('变化后',to,e.to)+'</div><div class="actions">'+actions+'</div></section>';
  }
  function ruleActions(tab,v) {
    if (v.mode==='ended') return '';
    const noun=tab==='watch'?'关注':'委托';
    const edit=link(autoPage(tab,v.id,{form:'edit'}),tab==='watch'?'调整关注条件':'修改委托','action');
    return '<div class="actions">'+edit+act('auto-toggle',v.mode==='paused'?'恢复'+noun:'暂停'+noun,'action')+
      act('auto-end-form','结束'+noun,'more')+'</div>'+
      (route.form==='end'?'<div class="notice"><p>'+ (tab==='watch'?'结束后停止检查。历史提醒和分析任务仍可查阅。':'结束后停止生成新一期任务。已经触发的各期可继续处理。')+
      '</p><div class="actions">'+act('auto-end','确认结束','action')+act('close-form','继续保留','more')+'</div></div>':'');
  }
  function watchDetails(v) {
    const s=watchState(v),src=sourceOf(v.source),e=v.events.find(x=>x.id===route.change) || activeAlert(v) || v.events[0];
    if (!src) return back()+pageHeading(v.title || '持续关注')+
      '<div class="notice"><strong>关注来源已不可用</strong><p>历史记录已保留。可以选择现有来源重新建立关注。</p>'+
      more(autoPage('watch',null,{form:'new',draft:{title:v.title,pace:v.pace}}),'选择新的关注来源')+'</div>'+
      block('检查记录',v.checks.map(([at,note])=>'<p>'+esc(shortTime(at))+' · '+esc(note)+'</p>').join('') || empty('暂无检查记录。'))+
      ruleActions('watch',v);
    if (!watchAccessIssue(v) && route.snapshot && e && [e.from,e.to].includes(route.snapshot)) {
      const snap=watchExcerpt(src,route.snapshot);
      if (!snap) return back()+pageHeading('来源快照不可用')+more(autoPage('watch',v.id),'查看关注记录');
      return back()+pageHeading('来源原文',src.where)+'<article class="article"><div class="meta">'+esc(snap.label)+' · 已记录的来源快照</div><h2>'+esc(snap.section)+'</h2><div class="doc"><p>'+esc(snap.text)+'</p></div>'+
        (src.asset && asset(src.asset)?more(ar(src.asset,src.id.startsWith('asset:')?route.snapshot:undefined),'查看项目中的'+asset(src.asset).title):'')+'</article>';
    }
    let status='';
    if (watchAccessIssue(v)) {
      const r=resourceById(watchResource(v)) || {id:watchResource(v)};
      status='<div class="notice"><strong>关注来源'+esc(accessLabel(r.id))+'</strong><p>本项关注已停止读取，已有检查记录保留。</p>'+more(agentRoute('resources',r.id,{returnTo:workspaceUrl(autoPage('watch',v.id))}),'处理资源授权')+'</div>';
    } else if (v.blocked && isWatchLive(v)) {
      const reconnect=route.form==='connect'?'<p>允许本关注项只读查看《'+esc(src.title)+'》中的周五评审议题。</p><div class="actions">'+act('auto-connect','允许并重新检查','primary')+act('close-form','取消','more')+'</div>':
        act('auto-connect-form','重新连接来源','primary');
      status='<div class="notice"><strong>来源读取授权已到期</strong><p>上次成功检查为 '+esc(shortTime(v.success))+'。中断期间的变化尚待核对。</p>'+reconnect+'</div>';
    }
    const history=v.checks.map(([at,msg])=>'<li><time>'+esc(shortTime(at))+'</time><span>'+esc(msg)+'</span></li>').join('');
    const earlier=v.events.filter(x=>!e || e.id!==x.id);
    const conditions='<div class="context-line"><small>读取来源</small><span>'+esc(src.where)+'</span></div><div class="context-line"><small>提醒条件</small><span>'+esc(src.detail+'发生变化'+(v.keyword?'，且涉及「'+v.keyword+'」':''))+
      '</span></div><div class="context-line"><small>检查方式与有效期</small><span>'+esc(v.pace)+' · '+esc(v.until?'截至 '+v.until:'持续到我结束')+'</span></div>';
    return back()+'<article class="article"><div class="title-row"><h2>'+esc(v.title)+'</h2>'+pill(s.label,s.tone)+'</div><div class="meta">'+(v.p?link(pr(v.p),esc(pName(v.p)),'link'):esc(pName(v.p)))+
      '<span>最近成功检查 '+esc(shortTime(v.success))+'</span></div>'+status+(e && !watchAccessIssue(v)?changePanel(v,e):'')+
      '<section class="read-section"><h3>关注条件</h3>'+conditions+ruleActions('watch',v)+'</section>'+
      '<details class="auto-details" '+(!e?'open':'')+'><summary>检查与提醒记录</summary><div><p class="caption">最近有意义的变化　'+esc(shortTime(v.events[0]?.at))+'</p>'+
      earlier.map(x=>more(autoPage('watch',v.id,{change:x.id}),shortTime(x.at)+' · '+x.title)).join('')+
      '<ol class="timeline">'+history+'</ol>'+(isWatchLive(v) && !v.blocked && !watchAccessIssue(v)?act('auto-check','现在检查一次','action'):'')+'</div></details></article>';
  }
  function workbenchAlerts() {
    const entries=[],seen=new Set();
    for (const v of watchList().filter(v=>isWatchLive(v) && !v.blocked && !watchAccessIssue(v))) {
      for (const e of v.events) {
        const key=[v.source,e.from,e.to].join('|');
        if (seen.has(key) || e.task || e.dismissed || e.snooze>demoNow()) continue;
        seen.add(key);
        entries.push(row(autoPage('watch',v.id,{change:e.id}),e.title,pName(v.p)+' · '+shortTime(e.at),pill('查看变化','info')));
      }
    }
    return entries.length?'<section class="auto-notices"><h3>关注提醒</h3><div class="rows">'+entries.join('')+'</div></section>':'';
  }
  const opt=(key,name,selected)=>'<option value="'+esc(key)+'" '+(key===selected?'selected':'')+'>'+esc(name)+'</option>';
  const field=(name,control)=>'<label class="field">'+esc(name)+control+'</label>';
  function autoForm(tab,current) {
    const draft=route.draft || {},v=current || draft,watch=tab==='watch';
    const srcs=watch?watchSources():[];
    const cancel=act('back','取消','more');
    const title=field(watch?'关注名称':'委托名称','<input name="title" required maxlength="52" value="'+esc(v.title || '')+'">');
    let controls;
    if (watch) {
      const source=current?'<span>'+esc(sourceOf(current.source)?.title || '来源已不可用')+'</span>':'<select name="source" required>'+opt('','选择已关联来源',v.source || '')+srcs.map(s=>opt(s.id,s.title,v.source)).join('')+'</select>';
      controls=field('关注来源',source)+title+field('仅提醒含此关键词的改动（选填）','<input name="keyword" maxlength="40" value="'+esc(v.keyword || '')+'">')+
        '<div class="memory-fields">'+field('检查频率','<select name="pace">'+['每小时','每个工作日上午','每天上午'].map(s=>opt(s,s,v.pace || '每个工作日上午')).join('')+'</select>')+
        field('关注截止日期（选填）','<input name="until" type="date" value="'+esc(v.until || '')+'">')+'</div>';
    } else {
      const scope=v.allProjects?'all-projects':v.p || '';
      const pSelect=current?'<span>'+esc(ruleScope(current))+'</span>':'<select required name="project">'+opt('','选择取材范围',scope)+opt('all-projects','我的全部项目',scope)+projects().map(p=>opt(p.id,p.name,scope)).join('')+'</select>';
      controls=title+field('取材范围',pSelect)+'<div class="memory-fields">'+field('执行周期','<select name="freq" required>'+opt('','选择周期',v.freq || '')+
        Object.entries(frequencyNames).map(([key,name])=>opt(key,name,v.freq)).join('')+'</select>')+
        field('执行时间（北京时间）','<input type="time" name="time" required value="'+esc(v.time || '')+'">')+'</div>'+
        field('交付内容','<input name="output" maxlength="32" required value="'+esc(v.output || '')+'" placeholder="例如，项目周报">')+
        '<p class="caption">每期使用项目已授权的工作记录，生成独立任务并交给我验收。</p>';
    }
    return back()+block(current?'修改'+(watch?'关注条件':'定时委托'):(watch?'新建持续关注':'建立定时委托'),
      '<form class="form" data-form="'+(watch?'watch-rule':'schedule-rule')+'">'+controls+'<div class="actions">'+act('local-submit',current?'保存修改':watch?'开始关注':'启用委托','primary')+cancel+'</div><span class="form-error" role="alert"></span></form>');
  }
  function termStatus(v) {return v.mode==='on'?pill('已启用','live'):pill(v.mode==='paused'?'已暂停':'已结束');}
  function scheduleRows() {
    const entries=scheduleList().map(r=>{
      const runs=runsFor(r.id),latest=runs[0],d=autoPage('schedule',r.id),when=nextDue(r);
      const recent=latest?(latest.asset?more(ar(latest.asset,latest.ver),'打开上期交付'):more(dt(latest.id),'查看上次执行')):'';
      return autoRow(d,r.title,when?'下次执行　'+shortTime(when)+' · '+frequencyNames[r.freq]:'后续执行已停止',
        ruleScope(r)+(latest?' · 上期 '+latest.date+' '+statuses[latest.state][0]:' · 尚无执行记录'),termStatus(r),recent);
    });
    return listGroup('我的定时委托',entries,link(autoPage('schedule',null,{form:'new'}),icon('plus')+'新建委托','action'));
  }
  function runRow(t) {
    const open=t.asset?more(ar(t.asset,t.ver),t.run.output==='字段核对清单'?'打开本期清单':'打开本期报告'):more(dt(t.id),'打开本期任务');
    const retry=t.state==='failed'?act('auto-retry','重试本期','action',t.id):'';
    const date=shortTime(t.run.at);
    return autoRow(dt(t.id),t.title,t.state==='failed'?taskSummary(t):'',
      date+' · 独立任务',statePill(t),open+retry);
  }
  function scheduleDetails(r) {
    const when=nextDue(r),runs=runsFor(r.id);
    return back()+'<article class="article"><div class="title-row"><h2>'+esc(r.title)+'</h2>'+termStatus(r)+'</div><div class="meta">'+(r.allProjects?esc(ruleScope(r)):link(pr(r.p),esc(ruleScope(r)),'link'))+
      '<span>'+esc(frequencyNames[r.freq]+' '+r.time)+' · 北京时间</span></div><section class="read-section"><h3>执行安排</h3><p>'+
      (when?'下次执行　'+esc(shortTime(when)):'后续执行已停止')+'</p><p class="caption">按项目内的任务、决策和已验收产物生成「'+esc(r.output)+'」，每期分别验收。</p>'+ruleActions('schedule',r)+'</section>'+
      block('各期执行',runs.length?'<div class="rows">'+runs.map(runRow).join('')+'</div>':empty('首次触发后，这里会出现本期任务与交付。'),
        when?act('auto-trigger','模拟下次触发','action',when):'')+'</article>';
  }
  const recurringInsight={id:'repeat',p:'h',title:'执行回调的字段核对反复出现',tasks:[
    ['fields','整理了任务编号、执行编号与状态的字段说明。'],['retry','重试策略再次核对两次执行的编号。'],['callbacks','字段边界核对再次引用同一份字段表。']]};
  function insights() {
    const same=recurringInsight.tasks.filter(([id])=>task(id)?.p===recurringInsight.p);
    const list=[];
    if (same.length>=2 || store.insightChoices.repeat) list.push({...recurringInsight,tasks:same,
      fact:same.length+' 项项目任务涉及回调编号或字段对照。',suggest:'可以每周生成一份字段核对清单，供项目评审前查看。'});
    const t=task('sources');
    if (t && (t.state==='access' || t.state==='blocked')) list.push({id:'access',p:t.p,title:'评审材料还在等来源确认',fact:'「'+t.title+'」'+(t.state==='access'?'正在等待一次读取授权。':'的来源读取未获准。'),
      suggest:'打开原任务，确认这次读取或选择其他来源。',tasks:[[t.id,taskSummary(t)]]});
    return list;
  }
  function insightPage() {
    const all=insights(),x=all.find(i=>i.id===route.entry);
    const choice=x && store.insightChoices[x.id];
    if (x) {
      const evidence=x.tasks.map(([id,note])=>row(dt(id,{tab:'records'}),task(id).title,note,statePill(task(id)))).join('');
      let action=x.id==='repeat'?(choice && ruleById(choice)?more(autoPage('schedule',choice),'查看已建立的委托'):act('auto-adopt','采用建议，设置周期核对','primary')):
        more(dt(x.tasks[0][0]),'打开原任务处理');
      if (!choice) action+=act('auto-hide','暂不采纳','more');
      if (choice==='hidden') action+=act('auto-unhide','重新显示这条洞察','action');
      return back()+'<article class="article"><div class="meta">'+esc(pName(x.p))+'</div><h2>'+esc(x.title)+'</h2><section class="read-section"><h3>观察到的事实</h3><p>'+esc(x.fact)+'</p><div class="rows">'+evidence+'</div></section>'+
        '<section class="read-section"><h3>建议</h3><p>'+esc(x.suggest)+'</p><div class="actions">'+action+'</div></section></article>';
    }
    const visible=[],hidden=[];
    for (const i of all) {
      const c=store.insightChoices[i.id],item=autoRow(autoPage('insight',i.id),i.title,i.fact,pName(i.p)+' · '+i.tasks.length+' 项来源任务',
        pill(c==='hidden'?'暂不采纳':c?'已采用':i.id==='repeat'?'重复工作':'工作阻塞',c?'':'info'),more(autoPage('insight',i.id),'查看依据'));
      (c==='hidden'?hidden:visible).push(item);
    }
    return (visible.length?listGroup('从工作记录中发现',visible):empty('目前没有新的工作洞察。'))+
      (hidden.length?'<details class="auto-details"><summary>已暂缓的建议 · '+hidden.length+'</summary>'+hidden.join('')+'</details>':'');
  }
  function proactivePage() {
    const tab=route.tab || 'watch',v=tab==='watch'?watchById(route.entry):tab==='schedule'?ruleById(route.entry):null;
    let body;
    if (tab==='insight') body=insightPage();
    else if (route.form==='new' || (v && route.form==='edit')) body=autoForm(tab,v);
    else if (tab==='watch') body=v?watchDetails(v):watchRows();
    else body=v?scheduleDetails(v):scheduleRows();
    return pageHeading('主动工作')+tabs('proactive',tab,body);
  }
  function saveAutoForm(kind,form,values,error) {
    const val=name=>String(values.get(name) || '').trim(),title=val('title').slice(0,52);
    if (!title) {error('请填写名称。');return;}
    if (kind==='watch-rule') {
      const v=watchById(route.entry),source=sourceOf(v?.source || val('source')),keyword=val('keyword').slice(0,40),pace=val('pace'),until=val('until');
      if (!source || !['每小时','每个工作日上午','每天上午'].includes(pace)) {error('请选定关注来源和检查频率。');return;}
      if (until && until<demoNow().slice(0,10)) {error('截止日期需为当前演示日期或之后。');return;}
      let id=v?.id;
      if (v) watchEdit(id,{title,keyword,pace,until});
      else id=newWatch(source,title,keyword,pace,until);
      navigate(autoPage('watch',id),'replace');announce('已保存关注条件');return;
    }
    const r=ruleById(route.entry),allProjects=r?!!r.allProjects:val('project')==='all-projects';
    const p=allProjects?'':r?.p || val('project'),freq=val('freq'),time=val('time'),output=val('output').slice(0,32);
    if ((!allProjects && !project(p)) || !frequencyNames[freq] || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !output) {error('请补齐项目、周期、北京时间和交付内容。');return;}
    const adopted=route.draft?.insight && ruleById(store.insightChoices[route.draft.insight]);
    if (adopted) {navigate(autoPage('schedule',adopted.id),'replace');return;}
    const id=r?.id || 'schedule-'+(Object.keys(store.schedules).length+1);
    ruleEdit(id,{title,p,allProjects,freq,time,output,mode:r?.mode || 'on'});
    if (route.draft?.insight) store.insightChoices[route.draft.insight]=id;
    navigate(autoPage('schedule',id),'replace');announce('已保存定时委托');
  }
  function autoAction(action,value) {
    const tab=route.tab || 'watch',v=tab==='watch'?watchById(route.entry):ruleById(route.entry);
    const clean=()=>{const dest={...route};delete dest.form;return dest;};
    if (action==='auto-adopt' && route.entry==='repeat') {
      const draft={p:'h',title:'每周核对执行回调字段',output:'字段核对清单',freq:'week5',time:'10:00',insight:'repeat'};
      navigate(autoPage('schedule',null,{form:'new',draft}));return;
    }
    if ((action==='auto-hide' || action==='auto-unhide') && tab==='insight') {
      if (action==='auto-hide') store.insightChoices[route.entry]='hidden';
      else delete store.insightChoices[route.entry];
      navigate(autoPage('insight'),'replace');return;
    }
    if (!v) return;
    if (action==='auto-toggle' || action==='auto-end-form' || action==='auto-end') {
      if (v.mode==='ended') return;
      if (action==='auto-end-form') {navigate({...route,form:'end'},'replace');return;}
      const mode=action==='auto-toggle'?(v.mode==='paused'?'on':'paused'):'ended';
      if (action==='auto-end' && route.form!=='end') return;
      if (tab==='watch') watchEdit(v.id,{mode});
      else ruleEdit(v.id,{mode});
      navigate(clean(),'replace');announce(mode==='on'?'已恢复':mode==='paused'?'已暂停':'已结束');return;
    }
    if (tab==='schedule') {
      if (action==='auto-trigger' && v.mode==='on' && value===nextDue(v)) {
        runDueRules(value);refreshDueWatches(value);render();save();announce('本期已生成独立任务');
      }
      if (action==='auto-retry') {
        const t=task(value);
        if (t?.run?.rule===v.id && t.state==='failed') {navigate(dt(t.id,{tab:'progress'}));applyDecision('retry-task',t);}
      }
      return;
    }
    if (watchAccessIssue(v) && ['auto-connect-form','auto-connect','auto-check','auto-analyze'].includes(action)) return;
    if (action==='auto-connect-form') {navigate({...route,form:'connect'},'replace');return;}
    if (action==='auto-check' || action==='auto-connect') {
      if (action==='auto-connect' && route.form!=='connect') return;
      checkWatch(v,action==='auto-connect');navigate(clean(),'replace');announce('检查记录已更新');return;
    }
    const e=v.events.find(x=>x.id===value);
    if (!e) return;
    if (action==='auto-analyze') {
      const id=addAnalysis(v,e);
      navigate(dt(id));announce('已打开此提醒关联的分析任务');return;
    }
    if (!isWatchLive(v) || e.task || e.dismissed) return;
    if (action==='auto-snooze-form') {navigate({...route,change:e.id,form:'snooze'},'replace');return;}
    if (action==='auto-hour' || action==='auto-tomorrow') {
      if (route.form!=='snooze') return;
      const until=asDate(demoNow());
      if (action==='auto-hour') until.setUTCHours(until.getUTCHours()+1);
      else {until.setUTCDate(until.getUTCDate()+1);until.setUTCHours(9,0,0,0);}
      putAlert(v,e.id,{snooze:stamp(until)});
    } else if (action==='auto-unsnooze') putAlert(v,e.id,{snooze:''});
    else if (action==='auto-dismiss') putAlert(v,e.id,{dismissed:true});
    else return;
    navigate(clean(),'replace');announce('本次提醒已更新');
  }
  function refreshDueWatches(at) {
    for (const v of watchList().filter(v=>isWatchLive(v) && !v.blocked && !watchAccessIssue(v))) {
      const rule={mode:'on',freq:v.pace==='每个工作日上午'?'workdays':'daily',time:'09:00'};
      const due=!v.success?at:v.pace==='每小时'?stamp(new Date(asDate(v.success).getTime()+3600000)):nextDue(rule,v.success);
      if (due<=at) checkWatch(v);
    }
  }
  function chatHour(q) {
    const digital=q.match(/(\d{1,2})[:：](\d{2})/);
    const words=q.match(/([零〇一二两三四五六七八九十\d]+)\s*[点时](半|[零一二三四五六七八九十\d]+分)?/);
    if (!digital && !words) return '';
    const cn=value=>{
      if (!value) return 0;
      if (/^\d+$/.test(value)) return Number(value);
      const chars='零一二三四五六七八九',s=value.replace('两','二').replace('〇','零');
      if (s.includes('十')) {const [a,b]=s.split('十');return (a?chars.indexOf(a):1)*10+(b?chars.indexOf(b):0);}
      return chars.indexOf(s);
    };
    let h=digital?Number(digital[1]):cn(words[1]),m=digital?Number(digital[2]):words[2]==='半'?30:cn(words[2]?.replace('分',''));
    if (h<12 && /下午|晚上|晚间/.test(q)) h+=12;
    return h>=0 && h<24 && m>=0 && m<60?String(h).padStart(2,'0')+':'+String(m).padStart(2,'0'):'';
  }
  function proactiveChat(q,p) {
    const follow=/盯着|盯住|留意|持续关注|帮我关注|帮我跟踪/.test(q);
    const periodic=/每周|每星期|每天|每日|工作日|定时委托/.test(q);
    if (!follow && !periodic) return null;
    if (/查看|有哪些|哪些|有几/.test(q) && !/建立|创建|设置|留意|生成/.test(q))
      return {text:follow?'可以从持续关注查看最近检查与变化提醒。':'可以查看已建立的委托和每次交付。',dest:autoPage(follow?'watch':'schedule'),label:follow?'查看持续关注':'查看定时委托'};
    if (follow) {
      const options=watchSources();
      const s=/回调|接口字段/.test(q) && (!p || p.id==='h')?sourceOf('callback-feed'):/评审记录|评审议题/.test(q) && (!p || p.id==='o')?sourceOf('review-feed'):
        options.find(s=>(!p || s.p===p.id) && s.asset && (q.includes(asset(s.asset).title) || (s.asset==='blueprint' && /产品蓝图/.test(q))));
      const title=q.replace(/^.*?(?:盯着|盯住|留意|持续关注|帮我关注|帮我跟踪)/,'').replace(/[。！]$/,'').trim().slice(0,52);
      const pace=/每小时/.test(q)?'每小时':/每天|每日/.test(q)?'每天上午':'每个工作日上午';
      if (!s) return {text:'请选定要检查的项目来源，确认后开始关注。',dest:autoPage('watch',null,{form:'new',draft:{title,pace}}),label:'补充关注来源'};
      const found=watchList().find(v=>v.source===s.id && isWatchLive(v) && !v.keyword);
      if (found) return {text:'「'+found.title+'」已经在关注，可以查看最近一次检查和变化。',dest:autoPage('watch',found.id),label:'打开这项关注'};
      const id=newWatch(s,title || s.title,'',pace);
      return {text:'已开始关注「'+s.title+'」，符合条件的改动会出现在工作台。',dest:autoPage('watch',id),label:'查看关注条件'};
    }
    const day=q.match(/(?:每周|每星期)([日天一二三四五六])/);
    const freq=/工作日/.test(q)?'workdays':/每日|每天/.test(q)?'daily':day?'week'+dayNames.indexOf(day[1]==='天'?'日':day[1]):'';
    const time=chatHour(q), output=/周报/.test(q)?'项目周报':/日报/.test(q)?'项目日报':/字段.*核对|核对.*字段/.test(q)?'字段核对清单':
      (q.match(/(?:生成|输出|整理|制作)(?:一份|一版)?([^，。！？]{2,20})/)?.[1] || '');
    const title=q.replace(/[。！]$/,'').slice(0,52);
    const allProjects=!p && /我的(?:全部|所有|各个)?(?:项目|工作|任务)|所有项目|全部项目|各项目|个人周报|个人日报/.test(q);
    const draft={title,p:p?.id || '',allProjects,freq,time,output};
    if ((!p && !allProjects) || !freq || !time || !output)
      return {text:'请补齐'+[!p && !allProjects?'取材范围':'',!freq?'执行周期':'',!time?'具体执行时间':'',!output?'交付内容':''].filter(Boolean).join('、')+'，确认后再启用。',dest:autoPage('schedule',null,{form:'new',draft}),label:'补充委托条件'};
    const found=scheduleList().find(r=>r.p===draft.p && !!r.allProjects===allProjects && r.freq===freq && r.time===time && r.output===output && r.mode==='on');
    if (found) return {text:'同样范围和时间的委托已经启用。',dest:autoPage('schedule',found.id),label:'查看已有委托'};
    const id='schedule-'+(Object.keys(store.schedules).length+1);
    ruleEdit(id,{...draft,mode:'on'});
    return {text:'已建立定时委托。'+frequencyNames[freq]+' '+time+'（北京时间）整理'+ruleScope(draft)+'的「'+output+'」，每期单独交给你验收。',dest:autoPage('schedule',id),label:'查看定时委托'};
  }
  const agentRoute=(tab='workers',entry='',extra={})=>({screen:'agents',tab,...(entry?{entry}:{}),...extra});
  const sampleCommission='核对 Cimi Harness 的回调字段，写一份差异说明';
  const hubQuery='查询华东区 2026 年 11 月的订单数和营业收入';
  const sampleMetrics={month:'2026 年 11 月',region:'华东区',orders:128,revenue:'96.4 万元'};
  const areaNames={tech:'接口与架构核对',write:'文档与评审材料',know:'知识检索',data:'经营数据查询'};
  const areaSkills={tech:['compare','reader'],write:['brief'],know:['search-connector'],data:['sales-query']};
  const coreWorkers=[
    {id:'research',name:'架构研究员',origin:'manual',area:'tech',desc:'核对接口字段、执行样例和架构约定，给出带依据的差异。',release:'V1',env:'云端或已授权 VDI'},
    {id:'writer',name:'方案撰写员',origin:'generated',area:'write',desc:'把核对结论、已确认的决定和来源整理成评审材料。',release:'V1',env:'云端',sourceTask:'brief-baseline'},
    {id:'enterprise-kb',name:'企业知识库助手',origin:'hub',area:'know',desc:'从已授权的项目知识库查找条目，返回原文与出处。',release:'V2.1',env:'企业云端',publisher:'企业知识团队',limits:'仅检索当前用户有权查看的项目知识。'},
    {id:'enterprise-data',name:'Data Agent',origin:'hub',area:'data',desc:'按企业口径查询经营指标，给出汇总结果和取数范围。',release:'V2.3',env:'企业云端',publisher:'企业数据团队',limits:'当前示例账号可读取华东区 2026 年 11 月的订单数与营业收入汇总。'}
  ];
  const originName={builtin:'Cimi One 内置',manual:'我创建的',generated:'Cimi One 生成',hub:'Agent Hub 引入'};
  const caps=[
    {id:'compare',name:'接口变更对照',type:'Skill',desc:'对照接口定义和两次执行记录，指出编号、状态和必填字段的差异。',base:'V1',candidate:'V2',origin:'从项目经验沉淀',source:['fields','flow'],method:'two-runs'},
    {id:'brief',name:'评审材料整理',type:'Skill',desc:'把已确认事实、验收成果和待讨论问题整理成评审提纲。',base:'V1',origin:'从项目经验沉淀',source:['brief-baseline','boundaries']},
    {id:'reader',name:'字段定义读取',type:'工具',desc:'读取已授权仓库或本地目录中的接口定义，保留字段来源。',base:'V1',origin:'平台工具',resource:'repo'},
    {id:'search-connector',name:'项目知识库检索',type:'连接器',desc:'在用户有权访问的项目知识库中检索原文。',base:'V2',origin:'企业知识团队',resource:'hdocs'},
    {id:'sales-query',name:'经营指标汇总查询',type:'工具',desc:'按企业已授权的数据范围读取汇总指标。',base:'V2.3',origin:'企业数据团队',resource:'sales'}
  ];
  const cap=id=>caps.find(c=>c.id===id);
  const capVersion=id=>store.capVersions[id] || cap(id)?.base;
  const bound=id=>(!firstUse && id==='enterprise-kb') || !!store.hubBindings[id];
  function workers(includeCatalog=false) {
    const catalog=firstUse?coreWorkers.map(a=>a.origin==='hub'?a:{...a,origin:'builtin',sourceTask:null}):coreWorkers;
    return catalog.concat(store.personalWorkers).filter(a=>a.origin!=='hub' || includeCatalog || bound(a.id)).map(base=>{
      const settings=store.agentSettings[base.id] || {},edits=settings.editions || [],last=edits.at(-1);
      return {...base,...last,enabled:settings.enabled!==false,scope:settings.scope || '',editions:edits};
    });
  }
  const workerId=id=>workers(true).find(a=>a.id===id);
  const workerNamed=name=>workers(true).find(a=>a.name===name);
  const isInstalled=a=>a && (a.origin!=='hub' || bound(a.id));
  const usable=(a,p)=>isInstalled(a) && a.enabled && (!a.scope || a.scope===p);
  function originalWorker(name) {return coreWorkers.find(a=>a.name===name) || store.personalWorkers.find(a=>a.name===name);}
  const roleDuty={tech:'核对字段与依据',write:'整理交付材料',know:'检索知识与出处',data:'按企业口径查询汇总指标'};
  function freezeMember(a,duty,env,skillIds,legacy=false) {
    return {id:a.id,name:a.name,duty,version:a.release,env:env || (a.origin==='hub'?'企业云端':'云端工作环境'),
      caps:(skillIds || areaSkills[a.area]).map(id=>[id,legacy?cap(id).base:capVersion(id)])};
  }
  function members(t) {
    if (Array.isArray(t.crew)) return t.crew;
    const plan=examples[t.id]?.plan || [];
    const names=[...new Set([t.worker,...plan.map(x=>x[1])])].filter(n=>n && n!=='我');
    const sample=seedTasks.some(seed=>seed.id===t.id);
    return names.map(name=>{
      if (!sample) return {id:originalWorker(name)?.id || '',name,duty:name===t.worker?'负责本次委托':'参与本次委托',version:'',env:'环境未记录',caps:[]};
      const a=originalWorker(name),duty=plan.filter(s=>s[1]===name).map(s=>s[0]).join('、') || roleDuty[a?.area] || '执行本次委托';
      const env=t.id==='callbacks' && name===t.worker?'本地 VDI · 研发工作区':t.id==='integration-check'?'本地 VDI · 联调工作区':'';
      return a?freezeMember(a,duty,env,null,true):{id:'',name,duty,version:'',env:'云端工作环境',caps:[]};
    });
  }
  const equipment=[
    {id:'dev-vdi',title:'研发 VDI',online:true,tools:['code'],last:'2026-12-01 09:20'},
    {id:'test-vdi',title:'联调 VDI',online:false,tools:['code','build'],last:'2026-11-30 09:00'}
  ];
  const directories=[
    {id:'contracts-dir',device:'dev-vdi',p:'h',title:'Harness 接口目录',kind:'本地目录',scope:'/workspace/cimi-harness/contracts',mode:'只读'},
    {id:'integration-dir',device:'test-vdi',p:'h',title:'Harness 联调目录',kind:'本地目录',scope:'/workspace/cimi-harness/integration',mode:'只读'}
  ];
  const localTools={code:'CimiCode',build:'Cimi Build'};
  const devices=()=>equipment.filter(d=>!firstUse || store.equipmentState[d.id] || store.addedResources.some(r=>r.device===d.id) || store.tasks.some(t=>t.localRun?.device===d.id)).concat(store.addedDevices);
  const deviceById=id=>devices().find(d=>d.id===id);
  const deviceSettings=id=>store.equipmentState[id] || {};
  const isOnline=id=>deviceSettings(id).online ?? deviceById(id)?.online;
  const isAttached=(id,key)=>deviceSettings(id).tools?.[key] ?? deviceById(id)?.tools.includes(key);
  const businessView={id:'sales',p:'',title:'华东经营汇总视图',kind:'业务数据',scope:'华东区 / 月度订单数、营业收入',where:'企业云端 · 业务角色只读'};
  const ownedResources=()=>resources.concat(directories).filter(r=>!firstUse || store.tasks.some(t=>t.needs?.includes(r.id)) || Object.hasOwn(store.resourceAccess,r.id)).concat(store.addedResources,bound('enterprise-data')?[businessView]:[]);
  const resourceById=id=>ownedResources().find(r=>r.id===id);
  const deviceDirs=id=>ownedResources().filter(r=>r.device===id);
  const taskSeeds={callbacks:['contracts-dir'],fields:['repo'],retry:['hdocs'],flow:['hdocs'],sources:['odocs'],'integration-check':['integration-dir']};
  function taskResources(t) {
    const named=(store.taskMaterials[t.id] || []).filter(m=>m.kind==='resource').map(m=>m.id);
    const watched=t.watchOrigin && watchById(t.watchOrigin.id);
    if (watched && watchResource(watched)) named.push(watchResource(watched));
    return [...new Set([...(t.needs || taskSeeds[t.id] || []).map(id=>directories.find(r=>r.device===id)?.id || id),...named])];
  }
  function accessLabel(id) {return store.resourceAccess[id]==='revoked'?'已撤销授权':'已停用';}
  function inputIssueFor(t,id) {
    const edited=store.addedResources.find(r=>r.id===id);
    if (store.resourceAccess[id]) {
      const r=edited || resourceById(id) || {id,title:'任务资源'};
      return {...r,message:'「'+r.title+'」'+accessLabel(id)+'，恢复授权后继续执行。'};
    }
    if (edited?.p && edited.p!==(t.resourceP ?? t.p ?? ''))
      return {...edited,message:'「'+edited.title+'」目前授权给「'+pName(edited.p)+'」，本项任务正在等待原范围的访问权限。'};
    return null;
  }
  function unavailableInput(t) {
    for (const id of taskResources(t)) {
      const issue=inputIssueFor(t,id);
      if (issue) return issue;
    }
    return null;
  }
  function localRun(t) {
    if (t.localRun) return t.localRun;
    const dir=taskResources(t).map(id=>directories.find(r=>r.id===id)).find(Boolean);
    return dir?{device:dir.device,tool:['callbacks','integration-check'].includes(t.id)?'code':''}:null;
  }
  function localWait(t) {
    const run=localRun(t),device=run && deviceById(run.device);
    if (!device) return null;
    if (!isOnline(device.id)) return {device,message:device.title+' 离线，任务保留在原来的本地工作区。'};
    if (run.tool && !isAttached(device.id,run.tool)) return {device,tool:localTools[run.tool],message:device.title+' 尚未接入 '+localTools[run.tool]+'，任务等待本地执行能力就绪。'};
    return null;
  }
  function localUse(t) {
    const run=localRun(t),d=run && deviceById(run.device);
    if (!d) return '';
    const dirs=taskResources(t).map(resourceById).filter(r=>r?.device===d.id);
    return '<section class="read-section local-use"><h3>本地执行</h3>'+
      (dirs.length?'<div class="context-line"><small>使用资源</small><span>'+dirs.map(r=>more(fromTask(t,agentRoute('resources',r.id)),r.title+' · '+(t.localGrant?'本任务只读':r.mode))).join('')+'</span></div>':'')+
      '<div class="context-line"><small>执行设备</small>'+more(fromTask(t,agentRoute('devices',d.id)),d.title)+'</div>'+
      '<div class="context-line"><small>执行工具</small><span>'+esc(localTools[run.tool] || '未记录')+'</span></div></section>';
  }
  const threadKey=name=>workerNamed(name)?.id?.startsWith('personal-')?'@'+workerNamed(name).id:name;
  const threadName=key=>key.startsWith('@')?workerId(key.slice(1))?.name || key:key;
  const taskThread=(t,name)=>{const all=store.threads[t.id] || {},key=threadKey(name);return Object.hasOwn(all,key)?all[key]:[];};
  function classifyWork(q,preferred) {
    const data=/经营数据|经营指标|营业收入|销售额|订单(?:数|量|明细|记录|清单|汇总)|客户明细|Data\s*Agent/i.test(q);
    const local=/本地|\bVDI\b|Cimi\s*(?:Build|Code)/i.test(q) || devices().some(d=>q.includes(d.title)) || ownedResources().some(r=>r.device && q.includes(r.title));
    const technical=local || /回调|接口字段|执行编号|重试|代码|仓库|接口定义|架构/.test(q);
    const check=/核对|比较|对照|检查|对比|分析|验证|梳理|查阅/.test(q);
    const writing=/撰写|编写|写|材料|讲稿|提纲|差异说明|周报|日报|起草|报告/.test(q);
    const knowledge=/知识库|检索|查找条目|查阅项目知识/.test(q) && (/查|检索|找|搜索/.test(q) || preferred?.area==='know');
    const area=data?'data':knowledge?'know':technical && (local || check || !writing)?'tech':writing?'write':preferred?.area || 'tech';
    return {area,collaborates:area==='tech' && writing && /说明|报告|评审材料|提纲|文档/.test(q),local};
  }
  function businessAllowed(q) {
    if (!/华东/.test(q) || !/11\s*月|十一月|2026[-/.]11/.test(q) || !/订单数|订单量|营业收入/.test(q)) return false;
    const rest=q.replace(/2026\s*(?:年|[-/.])?\s*(?:11|十一)\s*月?|(?:11|十一)\s*月/g,'')
      .replace(/华东(?:地区|区域|区)?|有效订单数量|有效订单数|订单数量|订单数|订单量|营业收入|Data\s*Agent|Cimi\s*One/gi,'')
      .replace(/请问|请|帮我|帮忙|我想看|我想|我|查看|查询|查一下|查|看看|核对|获取|统计|列出|汇总|合计|数据|指标|经营|总计|多少|是多少|通过|使用|调用|让|用|的|和|与|及|并|有|分别|为|是|给出|一下|一份|生成|结果|报告|是多少/g,'')
      .replace(/[\s，、。？！：；,.?!:;「」《》【】()（）]/g,'');
    return !rest;
  }
  function allocation(t,requested='',hint='') {
    const q=t.run?t.run.output:t.execGoal || t.goal,p=t.p || '';
    const picked=requested?workerId(requested):workers(true).slice().sort((a,b)=>b.name.length-a.name.length).find(a=>q.toLowerCase().includes(a.name.toLowerCase()));
    const selected=(store.taskMaterials[t.id] || []).filter(m=>m.kind==='resource').map(m=>resourceById(m.id)).filter(Boolean);
    const selectedDir=selected.find(r=>r.device);
    const intent=classifyWork(q,picked);
    if (selectedDir) intent.local=true;
    const area=hint || intent.area,all=workers();
    const choose=type=>{
      const matches=all.filter(a=>a.area===type && usable(a,p));
      const narrow=type==='tech' && !intent.collaborates && /回调|执行编号/.test(q) && matches.find(a=>a.specialty==='callbacks');
      return narrow || matches.find(a=>!a.specialty);
    };
    const fail=(code,detail,dest,requiredArea=area)=>({crew:[],worker:'待分派',needs:[],dispatch:{code,detail,dest,area:requiredArea,requested:picked?.id || '',hint}});
    if (picked && !usable(picked,p)) return fail('worker','指定的「'+picked.name+'」'+(!isInstalled(picked)?'尚未引入。':!picked.enabled?'已停用。':'的适用项目不包含这项任务。'),
      isInstalled(picked)?agentRoute('workers',picked.id):agentRoute('workers','',{form:'hub',catalog:picked.id}));
    if (picked && picked.area!==area) return fail('worker','指定的「'+picked.name+'」擅长'+areaNames[picked.area]+'，这项任务需要'+areaNames[area]+'。',agentRoute('workers',picked.id));
    const lead=picked || choose(area);
    if (!lead) {
      const known=workers(true).find(a=>a.area===area);
      return fail('worker','当前没有可在此项目承接「'+areaNames[area]+'」的 Worker。',known && !isInstalled(known)?agentRoute('workers','',{form:'hub',catalog:known.id}):agentRoute('workers',known?.id));
    }
    if (area==='data' && !businessAllowed(q)) return fail('data','企业示例账号可读取华东区 2026 年 11 月的订单数和营业收入汇总。请核对本次查询范围。',agentRoute('workers',lead.id));
    const co=intent.collaborates && !t.run && !t.watchOrigin?choose('write'):null;
    if (intent.collaborates && !t.run && !t.watchOrigin && !co) return fail('worker','字段核对还需要一位可用的文档 Worker 整理差异说明。',agentRoute('workers','writer'),'write');
    const taskScope=t.resourceP ?? p;
    let run=null,dir=null;
    if (intent.local && area==='tech') {
      const namedDir=selectedDir || ownedResources().find(r=>r.device && (q.includes(r.scope) || q.includes(r.title)));
      const namedDevice=devices().slice().sort((a,b)=>b.title.length-a.title.length).find(d=>q.includes(d.title));
      const d=namedDevice || deviceById(namedDir?.device || (/联调/i.test(q)?'test-vdi':'dev-vdi')) || devices()[0];
      if (!d) return fail('device','请先接入可用的本地 VDI，再重新分派。',agentRoute('devices'));
      const attachedDirs=deviceDirs(d.id).filter(r=>!store.resourceAccess[r.id]);
      if (namedDir && namedDir.device!==d.id) return fail('directory','指定的目录位于'+deviceById(namedDir.device).title+'。请到目录详情核对执行设备。',agentRoute('resources',namedDir.id));
      run={device:d.id,tool:/Cimi\s*Build/i.test(q)?'build':'code'};
      if (namedDir || /代码|目录|文件|字段|回调|仓库|路径|执行编号/.test(q)) {
        dir=namedDir || attachedDirs.find(r=>r.p===taskScope) || attachedDirs[0];
        if (!dir) return fail('directory','这台 VDI 还没有可供任务读取的工作目录。请先接入目录，再重新分派。',agentRoute('resources','',{form:'resource-add',device:d.id,projectFilter:taskScope}));
        if ((!dir.p || dir.p!==taskScope) && t.localGrant!==dir.id && !(directories.includes(dir) && t.localGrant===d.id))
          return fail('scope','「'+dir.title+'」需要单独确认本任务的只读范围。',agentRoute('resources',dir.id,{grantTask:t.id}));
      }
    }
    const namedInputs=ownedResources().filter(r=>q.includes(r.title));
    const outside=namedInputs.find(r=>r.p && r.p!==taskScope && (!r.device || t.localGrant!==r.id));
    if (outside) return fail('resource-scope','「'+outside.title+'」只授权给「'+pName(outside.p)+'」。请核对任务的资源范围。',agentRoute('resources',outside.id));
    const namedResources=namedInputs.map(r=>r.id);
    const suggested=area==='tech' && taskScope==='h'?'repo':area==='know' && taskScope==='h'?'hdocs':'';
    const automatic=suggested && resourceById(suggested) && !store.resourceAccess[suggested]?[suggested]:[];
    const needs=[...new Set([...namedResources,...(run?(dir?[dir.id]:[]):area==='data'?['sales']:automatic)])];
    const duties={tech:co?'核对回调字段与接口依据':run?'处理已授权的本地委托':'核对技术资料与依据',write:'整理本次委托的文档交付',know:'检索已授权的项目知识',data:'查询授权范围内的经营汇总'};
    const crew=[freezeMember(lead,duties[area],run?deviceById(run.device).title+' · '+localTools[run.tool]:'')];
    if (co) crew.push(freezeMember(co,'依据字段核对结果编写差异说明'));
    const why=co?'先核对接口定义，再依据核对结果写说明，因此由两位 Worker 分工。':picked?'根据本次明确指定的 Worker 和它的适用范围分派。':'任务需要「'+areaNames[area]+'」，与'+lead.name+'的职责相符。';
    return {crew,worker:lead.name,needs,...(run?{localRun:run}:{}),dispatch:{why,area,requested:picked?.id || '',hint}};
  }
  function assignWork(t,requested='',hint='',primary=t.p) {
    Object.assign(t,allocation({...t,p:primary},requested,hint));
    if (t.dispatch.code) t.state='dispatch';
    if (t.dispatch.area==='tech' && (t.resourceP ?? t.p)==='h' && /字段|回调|重试|执行编号/.test(t.goal) && !t.reference && !t.asset && !t.run && !t.watchOrigin) t.reference='fields-doc';
    if (t.dispatch.area==='know' && !t.dispatch.code) {
      // Pin the chosen project entries and editions at dispatch.
      const scope=t.resourceP ?? primary,subject=t.execGoal || t.goal;
      const tokens=subject.match(/回调|执行编号|任务编号|重试|验收|子任务|产品名|任务空间|工作台/g) || [];
      const available=scope?knowledge(scope):[];
      t.knowledgeRefs=available.map(k=>({k,score:tokens.reduce((n,x)=>n+(k.title.includes(x)?3:k.body.includes(x)?1:0),0)}))
        .filter(x=>!tokens.length || x.score>0).sort((a,b)=>b.score-a.score).slice(0,3).map(({k})=>[k.p,k.key,k.revision]);
    }
    return t;
  }
  function learnCallbackWorker(t,at) {
    if (t.p!=='h' || t.resourceP!=='h' || !t.crew?.length || t.dispatch?.area!=='tech' || !/核对|检查|对照/.test(t.goal) || !/回调|执行编号/.test(t.goal) || t.id==='fields') return;
    const source=task('fields'),member=t.crew.find(m=>m.caps.some(([id])=>id==='compare'));
    if (source?.state!=='done' || source.p!==t.p || !member || !checkRows(checkCases[0].records,member.caps.find(([id])=>id==='compare')[1])) return;
    const name='回调核对员';
    if (workers(true).some(a=>a.name===name || a.specialty==='callbacks' || (a.id.startsWith('personal-') && a.area==='tech' && usable(a,'h') && /回调|执行编号/.test(a.name+a.desc)))) return;
    const id='generated-callback',a={id,name,area:'tech',origin:'generated',release:'V1',env:'云端',created:at,specialty:'callbacks',
      desc:'在 Cimi Harness 核对重复执行的编号、状态和字段依据。',sourceTasks:[source.id,t.id],basisTask:t.id};
    store.personalWorkers.push(a);store.agentSettings[id]={scope:'h'};
  }
  function generatedFrom(t) {
    const learned=store.personalWorkers.find(a=>a.basisTask===t.id);
    return learned?'<div class="reference"><h3>从本次工作沉淀的 Worker</h3>'+more(agentRoute('workers',learned.id),learned.name)+'<small>用于 Cimi Harness 后续同类核对</small></div>':'';
  }
  function crewReason(t) {
    if (t.dispatch) return t.dispatch.detail || t.dispatch.why;
    if (t.id==='callbacks') return '接口字段需要先逐项核对，再把差异整理成可评审的说明。';
    return '';
  }
  function crewLinks(t) {
    return members(t).map((m,i)=>'<span class="crew-tag"><small>'+(i?'协作':'负责')+'</small>'+link(workerDest(t,m.name),esc(m.name),'link')+'</span>').join('');
  }
  function crewRecords(t) {
    const people=members(t);
    if (!people.length) return '';
    const lines=people.map((m,i)=>{
      const label=m.id?more(agentRoute('workers',m.id,{observed:m.version}),m.name):esc(m.name);
      const skills=m.caps.map(([id,v])=>more(agentRoute('skills',id,{version:v}),cap(id).name+' '+v)).join('');
      return '<div class="crew-record"><div class="line-head">'+pill(i?'协作':'负责')+label+'<small>'+esc(m.version || '版本未记录')+' · '+esc(m.env)+'</small></div><p>'+esc(m.duty)+'</p><div class="crew-skills">'+skills+'</div></div>';
    }).join('');
    return '<section class="read-section"><h3>本次分工与采用的版本</h3>'+(crewReason(t)?'<p>'+esc(crewReason(t))+'</p>':'')+lines+'</section>';
  }
  function checkRows(records,version) {
    const ids=new Set(),taskId=records[0]?.task;
    return records.length>0 && records.every(row=>{
      const basic=!!row.task && !!row.exec && ['成功','失败'].includes(row.status);
      if (version==='V1') return basic;
      const valid=basic && row.task===taskId && !ids.has(row.exec);
      ids.add(row.exec);return valid;
    });
  }
  const checkCases=[
    {name:'同一任务的两次执行可以分别定位',expect:true,records:[{task:'T-27',exec:'R-01',status:'失败'},{task:'T-27',exec:'R-02',status:'成功'}]},
    {name:'同一任务重试时复用执行编号',expect:false,records:[{task:'T-27',exec:'R-01',status:'失败'},{task:'T-27',exec:'R-01',status:'成功'}]},
    {name:'重试记录误用了另一条任务的编号',expect:false,records:[{task:'T-27',exec:'R-01',status:'失败'},{task:'T-31',exec:'R-02',status:'成功'}]}
  ];
  const verifiedCompare=()=>checkCases.every(c=>checkRows(c.records,'V2')===c.expect);
  function referredKnowledge(t) {
    return (t.knowledgeRefs || []).map(([p,id,revision])=>{
      const base=baseKnowledge(p).find(k=>k.id===id);
      return base && editions(base)[revision];
    }).filter(Boolean);
  }
  function businessSources(t) {
    if (t.dispatch?.code) return '';
    const links=t.dispatch?.area==='data'?[more(agentRoute('resources','sales'),'华东经营汇总视图 · 企业只读')]:
      referredKnowledge(t).map(k=>more(kRoute(k,true),k.title+' · '+pName(k.p)));
    return links.length?'<div class="reference"><h3>查询依据</h3>'+links.join('')+'</div>':'';
  }
  function specialistResult(t) {
    const a=t.dispatch?.area;
    const blocked=unavailableInput(t);
    if (blocked && !['review','done'].includes(t.state)) return {check:'等待「'+blocked.title+'」恢复授权后核对。',proof:'本轮尚未读取受限的来源。'};
    if (a==='data' && !t.dispatch.code && businessAllowed(t.execGoal || t.goal)) {
      const q=t.execGoal || t.goal,m=sampleMetrics;
      const metrics=[/订单数|订单量/.test(q)?'订单数 '+m.orders+' 单':'',/营业收入/.test(q)?'营业收入 '+m.revenue:''].filter(Boolean);
      return {criterion:'按确认的月份、区域和指标返回企业只读汇总，并保留口径。',result:m.region+' · '+m.month+'，'+metrics.join('，')+'。',
        check:'已按月度汇总视图筛选华东区。',proof:'来源为企业示例经营视图。订单数按有效订单去重，营业收入使用已确认金额。',open:'结果适用于本次授权范围。'};
    }
    if (a==='know' && !t.dispatch.code) {
      const facts=referredKnowledge(t);
      return {criterion:'在选定项目的可用知识中查找依据并保留出处。',result:facts.map(k=>k.title+'：'+k.body).join(' ') || '本次范围内没有找到可引用的项目条目。',
        check:'按任务的取材项目核对了知识目录。',proof:facts.map(k=>k.title).join('、') || '可在指定项目后发起新的检索。'};
    }
    if (t.crew?.length>1 && a==='tech' && /回调|字段|执行编号/.test(t.goal)) {
      const compare=t.crew[0].caps.find(([id])=>id==='compare')?.[1] || 'V1';
      const passed=checkRows(checkCases[0].records,compare);
      const check=(compare==='V2'?'已逐次比对任务编号，并检查执行编号是否重复。':'已检查任务编号、执行编号和回调状态是否齐全。')+(passed?'两次执行样例通过核对。':'两次执行样例需复核。');
      return {criterion:'逐项核对回调字段，交出有来源的差异说明。',result:'任务编号关联整项委托，执行编号定位单次尝试，回调状态记录本次结果。'+check,
        check,proof:'核对示例 T-27 的 R-01 失败、R-02 成功两次执行，并按当时采用的接口变更对照 '+compare+' 检查字段。',open:'实际接入方的兼容情况仍需联调确认。'};
    }
    return null;
  }
  function personnelRow(a) {
    const dest=agentRoute('workers',a.id);
    const symbol={tech:'研',write:'文',know:'知',data:'数'}[a.area];
    return '<div class="personnel-row"><div class="personnel-id"><span class="worker-symbol" aria-hidden="true">'+esc(symbol)+'</span><div>'+link(dest,esc(a.name),'entry-name')+'<small>'+esc(a.desc)+'</small></div></div>'+
      '<span class="personnel-origin">'+esc(originName[a.origin])+'</span><span class="personnel-state">'+pill(a.enabled?'可用':'已停用',a.enabled?'live':'')+'</span>'+
      link(dest,'查看 '+arrow,'more','aria-label="查看'+esc(a.name)+'详情"')+'</div>';
  }
  function workersHome() {
    const people=workers();
    const column='<div class="personnel-columns" aria-hidden="true"><span>名称与擅长事项</span><span>来源</span><span>状态</span><span></span></div>';
    return block('Worker 列表','<div class="people-directory">'+column+people.map(personnelRow).join('')+'</div>',
      link(agentRoute('workers','',{form:'add'}),icon('plus')+'添加 Worker','primary'),people.length+' 位');
  }
  function additionsPage() {
    if (route.form==='add') return back()+block('添加 Worker','<div class="rows">'+
      row(agentRoute('workers','',{form:'create'}),'自己创建','设置这个个人 Worker 的职责、擅长事项和适用项目。')+
      row(agentRoute('workers','',{form:'hub'}),'从 Agent Hub 引入','使用企业已发布的 Agent，沿用企业版本与业务权限。')+'</div>');
    return back()+block('从 Agent Hub 引入','<div class="rows">'+coreWorkers.filter(a=>a.origin==='hub').map(a=>{
      const installed=bound(a.id);
      return '<article class="auto-row"><div class="line-head"><strong>'+esc(a.name)+'</strong>'+pill(installed?'已引入':'可引入',installed?'live':'')+'</div>'+
        '<p>'+esc(a.desc)+'</p><p class="auto-source">'+esc(a.limits)+'</p><div class="line-foot"><span>'+esc(a.publisher+'发布 · '+a.release)+'</span>'+
        (installed?more(agentRoute('workers',a.id),'查看 Worker'):act('staff-bind','引入我的 Worker','action',a.id))+'</div></article>';
    }).join('')+'</div>');
  }
  function scopeSelect(selected) {
    return '<select name="scope">'+opt('','所有项目',selected || '')+projects().map(p=>opt(p.id,p.name,selected)).join('')+'</select>';
  }
  function workerEditor(a) {
    const company=a?.origin==='hub';
    const title=a?(company?'设置个人可用范围':'编辑个人 Worker'):'创建个人 Worker';
    const name=a?'<div class="meta">'+esc(a.name)+'</div>':field('Worker 名称','<input name="name" maxlength="32" required placeholder="例如，接口评审员">');
    const duty=company?'':field('职责','<textarea name="desc" maxlength="160" required placeholder="它接什么工作，应该交付什么">'+esc(a?.desc || '')+'</textarea>')+
      field('擅长事项','<select name="area">'+['tech','write','know'].map(id=>opt(id,areaNames[id],a?.area || 'tech')).join('')+'</select>');
    return back()+block(title,'<form class="form" data-form="personnel">'+name+duty+field('适用项目',scopeSelect(a?.scope))+
      (company?'<p class="caption">'+esc(a.publisher)+'维护发布版本和业务权限。</p>':'')+
      '<div class="actions">'+act('local-submit',a?'保存修改':'创建 Worker','primary')+act('back','取消','more')+'</div><span role="alert" class="form-error"></span></form>');
  }
  function participation(a) {
    const list=allTasks().map(t=>({t,m:members(t).find(x=>x.id===a.id)})).filter(x=>x.m)
      .sort((a,b)=>taskWhen(b.t).localeCompare(taskWhen(a.t)));
    const role=route.part || 'all';
    const roles=[['all','全部'],['lead','负责'],['peer','协作']];
    const picker='<div class="view-switch" role="group" aria-label="参与方式">'+roles.map(([val,label])=>act('staff-filter',label,'',val,'aria-pressed="'+(role===val)+'"')).join('')+'</div>';
    const filtered=list.filter(({t,m})=>role==='all' || (role==='lead')===(t.worker===m.name));
    const rows=filtered.slice(0,route.showAll?undefined:5).map(({t,m})=>{
      const lead=t.worker===m.name;
      return autoRow(dt(t.id,{tab:'progress'}),t.title,(lead?'负责 · ':'协作 · ')+m.duty,pName(t.p)+' · '+timeLabel(taskWhen(t)),statePill(t),
        more(workerDest(t,m.name),'本次对话')+(['review','done'].includes(t.state)?more(dt(t.id,{tab:'delivery'}),'交付与验收'):''));
    });
    const moreRows=filtered.length>5?act('staff-history',route.showAll?'收起':'查看其余 '+(filtered.length-5)+' 项','more'):'';
    return block('参与的任务',(rows.length?'<div class="rows">'+rows.join('')+'</div>':empty('还没有这类任务记录。'))+moreRows,picker,filtered.length+' 项');
  }
  function openTeamDraft(a) {
    if (!store.teamDrafts[a.id]) {
      const refs=areaSkills[a.area].map(id=>[id,capVersion(id)]);
      const steps=refs.flatMap(([id])=>{
        const c=cap(id),method=methods.find(m=>m.id===c.method);
        return method?method.steps:[c.desc];
      });
      store.teamDrafts[a.id]={name:a.name,duty:a.desc,method:steps.join('\n'),refs,sourceRelease:a.release,created:nextStamp()};
    }
    navigate(agentRoute('workers',a.id,{form:'team-draft'}));
  }
  function teamDraftPage(a,d) {
    const editing=route.form==='team-edit';
    if (editing) return back()+block('编辑团队 Agent 草稿','<form class="form" data-form="team-draft">'+
      field('名称','<input name="name" maxlength="48" value="'+esc(d.name)+'" required>')+
      field('职责','<textarea name="duty" maxlength="240" required>'+esc(d.duty)+'</textarea>')+
      field('工作方法','<textarea name="method" maxlength="600" required>'+esc(d.method)+'</textarea>')+
      '<div class="actions">'+act('local-submit','保存草稿','primary')+act('back','取消','more')+'</div><span class="form-error" role="alert"></span></form>');
    const abilities=d.refs.map(([id,version])=>{const c=cap(id);return c?row(agentRoute('skills',id,{version}),c.name,c.type,pill(version)):'';}).join('');
    const method=d.method.split('\n').filter(Boolean).map(line=>'<li>'+esc(line)+'</li>').join('');
    const source=more(agentRoute('workers',a.id,{observed:d.sourceRelease}),a.name+' · '+d.sourceRelease);
    return back()+'<article class="article team-draft"><div class="meta">团队 Agent 草稿 · 构建平台模拟预览</div><div class="title-row"><h2>'+esc(d.name)+'</h2>'+pill('草稿')+'</div>'+
      '<p>'+esc(d.duty)+'</p><div class="meta">来源 Worker　'+source+'</div><div class="actions">'+link(agentRoute('workers',a.id,{form:'team-edit'}),'编辑草稿','action')+'</div>'+
      '<section class="read-section"><h3>工作方法</h3><ol>'+method+'</ol></section><section class="read-section"><h3>引用的能力</h3><div class="rows">'+abilities+'</div></section>'+
      '<section class="read-section"><h3>企业发布</h3><p>由维护团队绑定共享资料、验证草稿，并确认哪些同事能在 Agent Hub 中使用。</p></section></article>';
  }
  function workerProfile(a) {
    const company=a.origin==='hub',scope=a.scope?pName(a.scope):'所有项目';
    const initial=originalWorker(a.name),history=initial?[initial,...a.editions]:a.editions;
    const observed=route.observed && route.observed!==a.release && history.find(v=>v.release===route.observed);
    if (observed) return back()+'<article class="article"><div class="title-row"><h2>'+esc(a.name)+'</h2>'+pill('历史版本 '+observed.release)+'</div><div class="read-section"><h3>当时的职责</h3><p>'+esc(observed.desc)+'</p><div class="meta">'+esc(areaNames[observed.area])+'</div></div>'+more(agentRoute('workers',a.id),'查看当前版本 '+a.release)+'</article>';
    const skills=areaSkills[a.area].map(id=>more(agentRoute('skills',id),cap(id).name+' · '+cap(id).type)).join('');
    const origin=company?'<p>'+esc(a.publisher)+'发布并维护此能力。</p>':
      a.sourceTasks?'<p>两次已验收的字段核对使用了相同方法。已验证同一任务的失败与重试样例可以分别定位。</p>'+a.sourceTasks.filter(id=>task(id)).map(id=>more(dt(id,{tab:'delivery'}),'来源任务 · '+task(id).title)).join(''):
      a.sourceTask && task(a.sourceTask)?'<p>Cimi One 从已验收的材料整理工作中提炼了这项职责。</p>'+more(dt(a.sourceTask,{tab:'delivery'}),'来源任务 · '+task(a.sourceTask).title):
      a.origin==='builtin'?'<p>由 Cimi One 提供，可以调整职责与适用项目。</p>':'<p>我定义了职责和适用项目。</p>';
    const editions=a.editions.length?'<ol class="timeline">'+history.slice().reverse().map(v=>'<li><time>'+esc(v.at?timeLabel(v.at):'初始版本')+'</time>'+more(agentRoute('workers',a.id,{observed:v.release}),v.release)+'<p>'+esc(v.desc)+'</p></li>').join('')+'</ol>':'';
    return back()+'<article class="article worker-profile"><div class="title-row"><h2>'+esc(a.name)+'</h2>'+pill(a.enabled?'可用':'已停用',a.enabled?'live':'')+'</div><p>'+esc(a.desc)+'</p>'+
      '<div class="meta">'+esc(originName[a.origin]+' · '+a.release+' · '+a.env+' · '+scope)+'</div>'+(company?'<p class="caption">'+esc(a.limits)+'</p>':'')+'<div class="actions">'+
      (a.enabled?act('staff-commission','交给它一项任务','primary',a.id):'')+link(agentRoute('workers',a.id,{form:'edit'}),company?'设置使用范围':'编辑职责','action')+
      act('staff-switch',a.enabled?'停用':'启用','more',a.id)+'</div><div class="read-section"><h3>可用能力</h3><div class="crew-skills">'+skills+'</div></div>'+
      '<details class="auto-details"><summary>查看来源与版本</summary>'+origin+editions+'</details>'+
      (company?'':'<div class="actions">'+act('staff-team-draft',store.teamDrafts[a.id]?'查看团队 Agent 草稿':'创建团队 Agent 草稿','more',a.id)+'</div>')+'</article>'+participation(a);
  }
  function capabilityHome() {
    return block('可复用的能力','<div class="rows">'+caps.filter(c=>c.id!=='sales-query' || bound('enterprise-data')).map(c=>
      autoRow(agentRoute('skills',c.id),c.name,c.desc,c.type+' · '+c.origin,pill(capVersion(c.id)),c.candidate && capVersion(c.id)!==c.candidate?more(agentRoute('skills',c.id,{version:c.candidate}),'查看候选 '+c.candidate):'')).join('')+'</div>');
  }
  function capabilityPage(c) {
    const current=capVersion(c.id),selected=[c.base,c.candidate].filter(Boolean).includes(route.version)?route.version:current;
    const attached=workers().filter(a=>areaSkills[a.area].includes(c.id));
    const versions=[c.base,c.candidate].filter(Boolean);
    const controls=versions.map(v=>link(agentRoute('skills',c.id,{version:v}),v+' · '+(v===current?'当前使用':v===c.base || store.capChecks.activated?'历史版本':'候选版本'),'action','aria-pressed="'+(v===selected)+'"')).join('');
    const sources=(c.source || []).filter(id=>task(id)).map(id=>row(dt(id,{tab:'delivery'}),task(id).title,'查看来源任务的交付和验收结果',statePill(task(id)))).join('');
    let change='',test='';
    if (c.id==='compare') {
      change=selected==='V2'?'在字段完整性检查后，核对重试是否沿用任务编号，以及每次执行是否使用独立编号。':'逐条检查任务编号、执行编号和回调状态是否齐全。';
      const record=store.capChecks[selected];
      if (record) {
        test='<p class="meta">验证时间　'+esc(shortTime(record.at))+' · '+record.passed.length+' 项用例</p><div class="rows">'+
          checkCases.map((item,i)=>'<div class="auto-row"><div class="line-head">'+pill(record.passed[i]?'通过':'未通过',record.passed[i]?'live':'wait')+'<strong>'+esc(item.name)+'</strong></div><small>'+
            esc(item.records.map(r=>r.task+' / '+r.exec+' / '+r.status).join(' → '))+'</small></div>').join('')+'</div>';
      } else test='<p class="caption">用一组成功重试和两组编号异常样例验证这个版本。</p>';
      test+='<div class="actions">'+act('staff-test','运行验证','action',selected)+
        (selected==='V2' && current!==selected && record?.passed.every(Boolean)?act('staff-cap-version','启用 V2','primary',selected):'')+
        (selected===c.base && current!==selected?act('staff-cap-version','回退到 V1','action',selected):'')+'</div>';
    }
    return back()+'<article class="article"><div class="title-row"><h2>'+esc(c.name)+'</h2>'+pill(c.type)+'</div><p>'+esc(c.desc)+'</p><div class="meta">'+esc(c.origin)+'</div>'+
      '<div class="read-section"><h3>使用这项能力的 Worker</h3><div class="crew-skills">'+(attached.map(a=>more(agentRoute('workers',a.id),a.name)).join('') || empty('暂时没有关联的 Worker。'))+'</div></div>'+
      '<div class="read-section"><h3>版本与变化</h3><div class="actions">'+controls+'</div>'+(change?'<p>'+esc(change)+'</p>':'')+'</div>'+
      (test?'<div class="read-section"><h3>验证结果</h3>'+test+'</div>':'')+
      (sources?'<div class="read-section"><h3>来源任务</h3><div class="rows">'+sources+'</div>'+(c.method?more(mr('experience',{entry:c.method}),'查看已验证的工作经验'):'')+'</div>':'')+
      (resourceById(c.resource)?'<div class="read-section"><h3>取材范围</h3>'+more(agentRoute('resources',c.resource),resourceById(c.resource).title)+'</div>':'')+'</article>';
  }
  function resourceState(r) {
    if (store.resourceAccess[r.id]) return [accessLabel(r.id),'wait'];
    if (r.id==='odocs' && watchList().some(v=>v.source==='review-feed' && isWatchLive(v) && v.blocked)) return ['关注授权到期','wait'];
    return r.id==='odocs'?['按任务授权','']:['已授权','live'];
  }
  function resourceRights(r) {
    if (r.mode) return r.mode;
    return r.id==='odocs'?'按任务只读':r.id==='sales'?'企业角色只读':'只读';
  }
  function resourceProject(r) {return r.p?pName(r.p):r.id==='sales'?'企业业务范围':'个人空间';}
  function resourceList(p) {
    const list=ownedResources().filter(r=>!p || (p==='personal'?!r.p:r.p===p));
    list.sort((a,b)=>Number(resourceState(b)[1]==='wait')-Number(resourceState(a)[1]==='wait'));
    const rows=list.map(r=>autoRow(agentRoute('resources',r.id),r.title,r.scope,
      [r.kind,resourceProject(r),resourceRights(r),r.device?deviceById(r.device)?.title:''].filter(Boolean).join(' · '),pill(...resourceState(r))));
    return rows.length?'<div class="rows">'+rows.join('')+'</div>':empty('这个范围还没有接入工作资源。');
  }
  function resourcesHome() {
    const filter=route.projectFilter || '';
    const select='<label class="field resource-filter">关联项目<select data-change="resource-project">'+opt('','全部项目',filter)+projects().map(p=>opt(p.id,p.name,filter)).join('')+opt('personal','未指定项目',filter)+'</select></label>';
    return block('已接入的工作资源',select+resourceList(filter),link(agentRoute('resources','',{form:'resource-add',projectFilter:filter}),'接入资源','primary'));
  }
  const resourceTypes=['代码仓库','知识库','项目文档','本地目录'];
  function resourceEditor(r) {
    const editing=!!r,local=editing?!!r.device:!!route.device,kind=r?.kind || (local?'本地目录':'代码仓库');
    const projectValue=r?r.p:project(route.projectFilter)?.id || '';
    let inputs=field('资源类型',editing?'<span>'+esc(kind)+'</span>':'<select name="kind" data-change="resource-kind">'+resourceTypes.map(k=>opt(k,k,kind)).join('')+'</select>');
    inputs+=field('资源名称',editing?'<span>'+esc(r.title)+'</span>':'<input name="name" maxlength="56" required placeholder="例如，接口对照资料">');
    if (!editing) inputs+='<label class="field" data-device-field'+(local?'':' hidden')+'>所在设备<select name="device"'+(local?' required':' disabled')+'>'+opt('','选择 VDI',route.device || '')+devices().map(d=>opt(d.id,d.title,route.device)).join('')+'</select></label>';
    inputs+=field(editing?'访问范围':'地址或路径',editing?'<span>'+esc(r.scope)+'</span>':'<input name="location" required maxlength="200" placeholder="仓库、知识库、文档地址或本地目录路径">')+
      field('关联项目','<select name="project">'+opt('','个人空间',projectValue)+projects().map(p=>opt(p.id,p.name,projectValue)).join('')+'</select>')+
      field('访问权限','<select name="mode">'+['只读','读写'].map(m=>opt(m,m,r?.mode || '只读')).join('')+'</select>');
    return back()+block(editing?'设置资源授权':'接入工作资源','<form class="form" data-form="work-resource">'+inputs+'<div class="actions">'+act('local-submit',editing?'保存授权':'接入资源','primary')+act('back','取消','more')+'</div><span class="form-error" role="alert"></span></form>');
  }
  function saveWorkResource(values,error) {
    const v=key=>String(values.get(key) || '').trim(),p=v('project'),mode=v('mode');
    if ((p && !project(p)) || !['只读','读写'].includes(mode)) {error('请选择关联项目和访问权限。');return;}
    let r=store.addedResources.find(x=>x.id===route.entry);
    if (r && route.form==='resource-edit') {
      const affected=affectedResourceTasks(r.id);
      Object.assign(r,{p,mode});
      recordResourceChanges(affected,r,'的项目授权已更新');
    }
    else {
      if (route.form!=='resource-add') return;
      const kind=v('kind'),title=v('name'),scope=v('location'),device=kind==='本地目录'?v('device'):'';
      if (!resourceTypes.includes(kind) || !scope || !title || (kind==='本地目录' && !deviceById(device))) {error('请补齐资源名称、地址和所在设备。');return;}
      if (kind==='本地目录' && !/^(?:\/|[A-Za-z]:[\\/]|\\\\)/.test(scope)) {error('请填写设备上的完整目录路径。');return;}
      if (ownedResources().some(item=>item.kind===kind && item.scope===scope && (item.device || '')===device && item.p===p)) {error('这个范围已经接入相同的资源。');return;}
      r={id:'resource-'+(store.addedResources.length+1),p,title,kind,scope,mode,...(device?{device}:{})};store.addedResources.push(r);
    }
    const dest=agentRoute('resources',r.id,route.returnTo?{returnTo:route.returnTo}:{});
    navigate(dest,'replace');announce('资源授权已保存');
  }
  function affectedResourceTasks(id) {
    return allTasks().filter(t=>taskResources(t).includes(id) && ['running','resource','environment'].includes(t.state));
  }
  function recordResourceChanges(affected,r,note) {
    for (const before of affected) {
      const after=task(before.id);
      if (after.state!==before.state) addEvent(after.p,after.state==='running'?'恢复执行':after.state==='resource'?'等待资源':'等待本地执行',
        r.title+note+' · '+statuses[after.state][0],'task',after.id);
    }
  }
  function relatedTaskRows(list) {
    const sorted=list.slice().sort((a,b)=>Number(b.state==='environment')-Number(a.state==='environment') || taskWhen(b).localeCompare(taskWhen(a)));
    return sorted.length?'<div class="rows">'+sorted.map(t=>row(dt(t.id),t.title,taskSummary(t),statePill(t))).join('')+'</div>':empty('暂时没有关联任务。');
  }
  function recoveryPanel(items,resourceId='') {
    if (!route.returnTo) return '';
    const origin=routeFromHash(route.returnTo);
    if (origin.screen==='proactive' && origin.tab==='watch') {
      const w=watchById(origin.entry);
      if (!w || watchResource(w)!==resourceId) return '';
      const state=watchState(w);
      return '<section class="recovery-context" aria-label="当前处理的关注"><div><small>当前处理的关注</small><strong>'+esc(w.title)+'</strong>'+
        pill(state.label,state.tone)+'</div>'+more(autoPage('watch',w.id),'返回关注')+'</section>';
    }
    const t=origin.screen==='task' && items.find(item=>item.id===origin.id);
    if (!t) return '';
    const person=taskPeople(t).includes(origin.person)?origin.person:'';
    const dest={...origin,person,side:person?'center':origin.side};delete dest.returnTo;
    const device=t.state==='environment' && localWait(t),resource=t.state==='resource' && unavailableInput(t);
    const pending=device?.message || resource?.message || '';
    const next=device?agentRoute('devices',device.device.id):resource?agentRoute('resources',resource.id):null;
    const follow=next && (next.tab!==route.tab || next.entry!==route.entry)?more({...next,returnTo:route.returnTo},device?'处理设备':'处理资源授权'):'';

    return '<section class="recovery-context" aria-label="当前处理的任务"><div><small>当前处理的任务'+(person?' · '+esc(person):'')+'</small><strong>'+esc(t.title)+'</strong>'+
      statePill(t)+'</div>'+(pending?'<p>'+esc(pending)+'</p>':'')+follow+link(dest,'返回工作现场 '+arrow,'action')+'</section>';
  }
  function resourceDetail(r) {
    const custom=store.addedResources.some(item=>item.id===r.id),d=r.device && deviceById(r.device);
    const impacted=allTasks().filter(t=>taskResources(t).includes(r.id));
    const watches=r.id==='odocs'?watchList().filter(v=>v.source==='review-feed'):r.id==='repo'?watchList().filter(v=>v.source==='callback-feed'):[];
    const wr=watches.map(v=>row(autoPage('watch',v.id),v.title,v.blocked?'恢复本项关注的只读连接':'查看此关注使用来源的方式',pill(watchState(v).label,watchState(v).tone))).join('');
    const pending=allTasks().filter(t=>t.state==='dispatch' && t.dispatch?.code==='scope' && t.dispatch.dest.entry===r.id);
    const origin=recoveryPanel(impacted.concat(pending),r.id);
    const requests=pending.map(t=>'<div class="auto-row"><div class="line-head">'+more(dt(t.id),t.title)+'</div><small>'+esc(pName(t.p))+' · 仅本任务读取</small><div class="actions">'+act('staff-directory','允许本任务只读此目录','action',t.id)+'</div></div>').join('');
    const access=store.resourceAccess[r.id],confirm=route.form==='revoke-access' || route.form==='grant-access';
    const controls=confirm?'<div class="notice"><p>'+esc(route.form==='revoke-access'?'撤销后，依赖此资源的任务和关注将等待授权。':'重新允许此工作空间在原访问范围内使用该资源。')+'</p><div class="actions">'+
      (route.form==='revoke-access'?act('revoke-resource','确认撤销','action',r.id):act('grant-resource','确认重新授权','primary',r.id))+act('close-form','取消','more')+'</div></div>':
      '<div class="actions">'+(access==='revoked'?act('grant-resource-form','重新授权','action',r.id):
      act('toggle-resource',access==='disabled'?'启用资源':'停用资源','action',r.id)+act('revoke-resource-form','撤销授权','more',r.id))+'</div>';
    return back()+'<article class="article"><div class="title-row"><h2>'+esc(r.title)+'</h2>'+pill(...resourceState(r))+'</div><div class="meta">'+esc(r.kind)+' · '+(r.p?more(pr(r.p),pName(r.p)):esc(resourceProject(r)))+'</div>'+origin+
      '<section class="read-section"><h3>授权范围</h3><p>'+esc(r.scope)+'</p><div class="meta">'+esc(resourceRights(r))+(custom?more({...route,form:'resource-edit'},'设置资源授权'):'')+'</div>'+controls+'</section>'+
      (d?'<section class="read-section"><h3>所在设备</h3><div class="actions">'+more(agentRoute('devices',d.id),d.title)+pill(isOnline(d.id)?'在线':'离线',isOnline(d.id)?'live':'wait')+'</div></section>':'')+
      (requests?block('等待本次授权','<div class="rows">'+requests+'</div>'):'')+
      (r.id==='sales' && !access?'<div class="doc"><h3>已授权的示例数据</h3><p>'+esc(sampleMetrics.month+' · '+sampleMetrics.region)+'</p><p>'+esc('有效订单 '+sampleMetrics.orders+' 单 · 营业收入 '+sampleMetrics.revenue)+'</p></div>':'')+
      (wr?block('使用此来源的关注','<div class="rows">'+wr+'</div>'):'')+block('关联任务',relatedTaskRows(impacted))+'</article>';
  }
  function onDevice(id) {return allTasks().filter(t=>localRun(t)?.device===id);}
  function devicesHome() {
    const list=devices().slice().sort((a,b)=>Number(isOnline(a.id))-Number(isOnline(b.id)));
    const rows=list.map(d=>{
      const online=isOnline(d.id),active=onDevice(d.id).filter(t=>['running','environment'].includes(t.state)),tools=Object.entries(localTools).filter(([k])=>isAttached(d.id,k)).map(([,name])=>name);
      return autoRow(agentRoute('devices',d.id),d.title,tools.length?tools.join('、'):'尚未接入本地执行能力','最近连接记录 '+shortTime(deviceSettings(d.id).at || d.last)+' · '+active.length+' 项执行中或等待中的任务',pill(online?'在线':'离线',online?'live':'wait'));
    });
    return block('我的 VDI','<div class="rows">'+rows.join('')+'</div>',link(agentRoute('devices','',{form:'device-add'}),'连接设备','primary'));
  }
  function deviceEditor() {
    return back()+block('连接本地 VDI','<form class="form" data-form="device-add">'+field('设备名称','<input name="name" maxlength="46" required placeholder="例如，我的开发 VDI">')+'<div class="actions">'+act('local-submit','模拟连接设备','primary')+act('back','取消','more')+'</div><span class="form-error" role="alert"></span></form>');
  }
  function deviceDetail(d) {
    const online=isOnline(d.id),dirs=deviceDirs(d.id);
    const toolRows=Object.entries(localTools).map(([key,name])=>{
      const attached=isAttached(d.id,key),description=attached?(online?'可用':'已接入 · 等待设备上线'):'未接入';
      return '<div class="auto-row local-tool"><div class="line-head"><strong>'+esc(name)+'</strong>'+pill(description,online && attached?'live':'')+'</div>'+
        (online?act('staff-tool',attached?'断开 '+name:'接入 '+name,attached?'more':'action',key):'')+'</div>';
    }).join('');
    const directoryRows=dirs.map(r=>row(agentRoute('resources',r.id),r.title,r.scope+' · '+resourceRights(r)+' · '+resourceProject(r))).join('');
    const when=shortTime(deviceSettings(d.id).at || d.last),affected=onDevice(d.id);
    return back()+'<article class="article"><div class="title-row"><h2>'+esc(d.title)+'</h2>'+pill(online?'在线':'离线',online?'live':'wait')+'</div><p class="meta">VDI · 最近连接记录 '+esc(when)+'</p>'+recoveryPanel(affected)+'<div class="actions">'+act('staff-device',online?'断开此设备':'重新连接设备',online?'action':'primary',d.id)+'</div>'+
      block('本地执行能力','<div class="rows">'+toolRows+'</div>')+block('已授权目录',directoryRows?'<div class="rows">'+directoryRows+'</div>':empty('这台 VDI 暂时没有已授权目录。'),more(agentRoute('resources','',{form:'resource-add',device:d.id}),'接入目录'))+
      block('关联任务',relatedTaskRows(affected))+'</article>';
  }
  function agentsPage() {
    const tab=route.tab || 'workers';
    let body;
    if (tab==='workers') {
      const a=workerId(route.entry) || (route.worker && workerNamed(route.worker));
      if (['team-draft','team-edit'].includes(route.form) && a && a.origin!=='hub' && store.teamDrafts[a.id]) body=teamDraftPage(a,store.teamDrafts[a.id]);
      else if (route.form==='create' || (route.form==='edit' && isInstalled(a))) body=workerEditor(a);
      else if (route.form==='hub' || route.form==='add') body=additionsPage();
      else body=isInstalled(a)?workerProfile(a):workersHome();
    } else if (tab==='skills') body=cap(route.entry)?capabilityPage(cap(route.entry)):capabilityHome();
    else if (tab==='devices') {
      const d=deviceById(route.entry);
      body=route.form==='device-add'?deviceEditor():d?deviceDetail(d):devicesHome();
    } else {
      const r=resourceById(route.entry);
      body=route.form==='resource-add'?resourceEditor():route.form==='resource-edit' && store.addedResources.some(x=>x.id===r?.id)?resourceEditor(r):r?resourceDetail(r):resourcesHome();
    }
    return pageHeading('Agent 与能力')+tabs('agents',tab,body);
  }
  function savePersonnel(form,values,error) {
    if (route.screen!=='agents' || !['create','edit'].includes(route.form)) return;
    const val=name=>String(values.get(name) || '').trim(),scope=val('scope'),existing=workerId(route.entry);
    if (scope && !project(scope)) {error('请选择已有项目。');return;}
    if (route.form==='edit' && !isInstalled(existing)) return;
    let a=existing;
    if (a?.origin!=='hub') {
      const name=a?.name || val('name'),desc=val('desc'),area=val('area');
      if (!name || !desc || !['tech','write','know'].includes(area)) {error('请填写名称、职责和擅长事项。');return;}
      if (!a && workers(true).some(person=>person.name.toLocaleLowerCase()===name.toLocaleLowerCase())) {error('这个 Worker 名称已在使用。');return;}
      if (!a) {
        a={id:'personal-'+(store.personalWorkers.length+1),name:name.slice(0,32),desc:desc.slice(0,160),area,origin:'manual',release:'V1',env:'云端',created:nextStamp()};
        store.personalWorkers.push(a);
      } else if (desc!==a.desc || area!==a.area) {
        const edit=store.agentSettings[a.id] ||= {};
        (edit.editions ||= []).push({release:'V'+(a.editions.length+2),desc:desc.slice(0,160),area,at:nextStamp()});
      }
    }
    (store.agentSettings[a.id] ||= {}).scope=scope;
    navigate(agentRoute('workers',a.id),'replace');announce('Worker 配置已保存');
  }
  function repeatDispatch(t,automatic=false,narrow=false) {
    if (!t || t.state!=='dispatch') return;
    const raw=store.tasks.find(item=>item.id===t.id);
    if (!raw) return;
    if (narrow) {
      if (t.dispatch.code!=='data') return;
      raw.originalRequest=raw.originalRequest || raw.goal;raw.goal=hubQuery;raw.execGoal=hubQuery;raw.title=hubQuery;
    }
    raw.state='running';
    if (automatic) raw.execGoal=raw.goal.replaceAll(workerId(t.dispatch.requested)?.name || '\u0000','').trim() || raw.goal;
    assignWork(raw,automatic?'':t.dispatch.requested,t.dispatch.hint,t.p);
    store.changes[t.id]=raw.state;
    if (raw.state==='running') {
      prepareContext({...raw,p:t.p});
      addEvent(t.p,'任务开始',(narrow?'已确认查询范围，':'')+'已分派给'+raw.worker,'task',t.id);
    }
    navigate(dt(t.id,{tab:'progress'}),'replace');announce(raw.state==='running'?'已完成分派':raw.dispatch.detail);
  }
  function staffAction(action,value) {
    if (action==='staff-team-draft') {
      const a=workerId(value);
      if (route.screen==='agents' && a && a.origin!=='hub' && (route.entry===value || route.worker===a.name)) openTeamDraft(a);
      return;
    }
    if (action==='staff-bind') {
      const a=workerId(value);if (!a || a.origin!=='hub') return;
      store.hubBindings[a.id]=true;navigate(agentRoute('workers',a.id),'replace');announce('已引入企业发布的 Worker');return;
    }
    if (action==='staff-switch' || action==='staff-commission') {
      const a=workerId(value);if (!isInstalled(a)) return;
      if (action==='staff-commission') {
        if (!a.enabled) return;
        navigate({screen:'home',chosen:a.id});root.querySelector('#cw-chat')?.focus({preventScroll:true});return;
      }
      (store.agentSettings[a.id] ||= {}).enabled=!a.enabled;render();save();announce(a.enabled?'已停用，后续委托将重新选择 Worker':'已启用');return;
    }
    if (action==='staff-unpick') {navigate(inWorkbench()?{...route,chosen:null}:{screen:'home'},'replace');return;}
    if (action==='staff-filter' || action==='staff-history') {
      navigate(action==='staff-filter'?{...route,part:value,showAll:false}:{...route,showAll:!route.showAll},'replace');return;
    }
    if (action==='staff-test' && route.entry==='compare' && ['V1','V2'].includes(value)) {
      store.capChecks[value]={at:nextStamp(),passed:checkCases.map(c=>checkRows(c.records,value)===c.expect)};
      render();save();announce('已完成这三个样例的验证');return;
    }
    if (action==='staff-cap-version' && route.entry==='compare') {
      if (value==='V2' && (!verifiedCompare() || !store.capChecks.V2?.passed.every(Boolean))) return;
      if (!['V1','V2'].includes(value)) return;
      store.capVersions.compare=value;store.capChecks.activated=true;render();save();announce('后续分派将使用 '+value);return;
    }
    if (action==='staff-device' || action==='staff-tool') {
      const d=deviceById(route.entry);
      if (route.screen!=='agents' || route.tab!=='devices' || !d) return;
      const tool=action==='staff-tool';
      if (tool && (!isOnline(d.id) || !Object.hasOwn(localTools,value))) return;
      const before=onDevice(d.id).filter(t=>['running','environment'].includes(t.state));
      const cfg=store.equipmentState[d.id] ||= {};
      const enable=tool?!isAttached(d.id,value):!isOnline(d.id);
      if (tool) (cfg.tools ||= {})[value]=enable;
      else {cfg.online=enable;cfg.at=nextStamp();}
      const note=tool?d.title+(enable?' 已接入 ':' 已断开 ')+localTools[value]:d.title+(enable?' 已连接':' 已断开');
      for (const old of before) {
        const now=task(old.id);
        if (now.state!==old.state) addEvent(now.p,now.state==='running'?'恢复执行':'等待本地执行',note+(now.state==='running'?'，任务从原步骤继续。':'，任务等候本地执行条件。'),'task',now.id);
      }
      render();save();announce(note);return;
    }
    if (action==='staff-directory') {
      const t=task(value || route.id),raw=t && store.tasks.find(x=>x.id===t.id);
      if (!raw || t.state!=='dispatch' || t.dispatch.code!=='scope') return;
      const r=resourceById(t.dispatch.dest.entry);
      if (!r?.device || (route.screen==='agents' && route.entry!==r.id)) return;
      raw.localGrant=r.id;addEvent(t.p,'授权通过','允许本任务只读 '+r.scope,'task',t.id);
      repeatDispatch(t);return;
    }
    if (['staff-retry','staff-auto','staff-narrow'].includes(action)) repeatDispatch(task(route.id),action==='staff-auto',action==='staff-narrow');
  }
  function lookupQuery(value) {
    const phrase=String(value || '').trim().toLowerCase().replace(/\s+/g,' ');
    if (!phrase) return null;
    const terms=[...new Set(phrase.split(' '))].sort((a,b)=>b.length-a.length);
    const literal=t=>t.replace(/[\\^$.*+?()[\]{}|]/g,'\\$&');
    const alternatives=terms.map(literal);
    if (phrase.includes(' ')) alternatives.unshift(phrase.split(' ').map(literal).join('\\s+'));
    const pattern=new RegExp(alternatives.join('|'),'giu');
    return {phrase,terms,pattern};
  }
  function lookupText(value,query,reader=false) {
    const source=String(value || '');
    if (!query) return esc(source);
    let html='',start=0;
    for (const m of source.matchAll(query.pattern)) {
      html+=esc(source.slice(start,m.index))+'<mark class="lookup-mark"'+(reader?' data-search-hit':'')+'>'+esc(m[0])+'</mark>';
      start=m.index+m[0].length;
    }
    return html+esc(source.slice(start));
  }
  function locatedText(value,area) {
    return route.locate?.area===area?lookupText(value,lookupQuery(route.locate.query),true):esc(value);
  }
  function searchExcerpt(value,query) {
    const plain=String(value || '').replace(/\s+/g,' ').trim();
    const first=plain.search(query.pattern),start=Math.max(0,first-18),end=Math.min(plain.length,start+92);
    return (start?'…':'')+lookupText(plain.slice(start,end),query)+(end<plain.length?'…':'');
  }
  function sourceProject() {
    switch (route.screen) {
      case 'project': case 'resources': return route.p;
      case 'task': return route.fromProject || task(route.id)?.p;
      case 'asset': return route.fromProject || asset(route.id)?.p;
      default: return '';
    }
  }
  function searchData(scope) {
    const result=[],allProjects=projects(),tasks=allTasks();
    const passages=(text,area='',label='',dest=null)=>({text,area,label,dest});
    function add(kind,title,dest,ids,fields,heading='') {
      const scopes=[...new Set(ids.filter(id=>project(id)))];
      if (scope && !scopes.includes(scope)) return;
      result.push({kind,title,dest,scopes,fields:fields.filter(f=>f && f.text),heading});
    }
    const projectNames=ids=>ids.map(pName).join('、');
    for (const p of allProjects) {
      add('项目',p.name,pr(p.id),[p.id],[passages(p.goal)]);
      if (scope && scope!==p.id) continue;
      for (const k of knowledge(p.id)) {
        add('项目知识',k.title,kr(k),[p.id],[passages(k.body,'knowledge-body',kTopic(k)),passages(k.use,'knowledge-use','适用范围')],'knowledge-title');
      }
    }
    for (const d of allDecisions()) {
      add('决策记录',d.title,dr(d),[d.p],[passages(d.why,'decision-why','决策依据'),passages(d.quote,'decision-quote','讨论原话'),passages(d.scope,'decision-scope','适用范围')],'decision-title');
    }
    for (const t of tasks) {
      const ids=[t.p,...t.refs];
      add('任务',t.title,dt(t.id),ids,[passages(t.goal,'task-goal','任务目标'),
        t.originalRequest && passages(t.originalRequest,'task-original','原始委托',dt(t.id,{tab:'records'}))],'task-title');
    }
    const projectAssets=scope?new Set(projectDeliveries(scope).map(a=>a.id)):new Set();
    for (const id of new Set(assetCatalog().map(a=>a.id))) {
      const a=asset(id),ids=projectAssets.has(id)?[a.p,scope]:[a.p];
      if (scope && !ids.includes(scope)) continue;
      const current=currentVersion(a);
      if (!current) continue;
      const toVersion=v=>({...ar(a.id,v.id),...(scope?{fromProject:scope}:{})});
      const fields=[passages(a.summary,'page-summary','产物说明')];
      const published=[current,...a.versions.filter(v=>v.id!==current.id && versionStatus(a,v)[0]==='历史版本')];
      for (const v of published) {
        const dest=toVersion(v),section=v.id===current.id?v.section:'历史内容 · '+v.section;
        fields.push(passages(v.para,'asset-body',section,dest),passages(v.section,'asset-section',section,dest),passages(v.change,'asset-change','本次变化',dest));
        const table=deliveryTable(task(v.task),v.layout);
        if (table) fields.push(passages([table.caption,...table.headings,...table.rows.flat()].join('　'),'asset-table',section,dest));
      }
      add('产物',a.title,toVersion(current),ids,fields,'page-title');
    }
    const actual=new Map();
    for (const t of tasks) for (const m of members(t)) {
      for (const id of [m.id,...(m.caps || []).map(([key])=>key)]) {
        if (!actual.has(id)) actual.set(id,new Set());
        for (const p of [t.p,...t.refs]) if (p) actual.get(id).add(p);
      }
    }
    for (const a of workers()) {
      add('Worker',a.name,agentRoute('workers',a.id),[a.scope,...(actual.get(a.id) || [])],[passages(a.desc)]);
    }
    for (const c of caps.filter(c=>c.id!=='sales-query' || bound('enterprise-data'))) {
      add('能力',c.name,agentRoute('skills',c.id),[...(actual.get(c.id) || []),resourceById(c.resource)?.p],[passages(c.desc),passages(c.type)]);
    }
    for (const r of ownedResources()) add('工作资源',r.title,agentRoute('resources',r.id),[r.p],[passages(r.scope),passages(r.kind)]);
    for (const d of devices()) {
      const tools=Object.entries(localTools).filter(([key])=>isAttached(d.id,key)).map(([,name])=>name);
      add('本地设备',d.title,agentRoute('devices',d.id),deviceDirs(d.id).map(r=>r.p),[passages(tools.join('、'))]);
    }
    for (const m of preferences()) add('记忆',m.text,mr('personal',{entry:m.id}),[m.scope],[passages(scopeName(m.scope))]);
    for (const v of watchList()) add('持续关注',v.title,autoPage('watch',v.id),[v.p],[passages(v.keyword),passages(pName(v.p))]);
    for (const r of scheduleList()) add('定时委托',r.title,autoPage('schedule',r.id),[r.p],[passages(r.output),passages(ruleScope(r))]);
    for (const x of methods) add('工作经验',x.title,mr('experience',{entry:x.id}),[x.p],[passages(x.scope),...x.steps.map(s=>passages(s))]);
    return result.map(item=>({...item,projectNames:projectNames(item.scopes)}));
  }
  function matchRecord(item,query) {
    const title=item.title.toLowerCase(),context=(item.projectNames+' '+item.kind).toLowerCase();
    const inTitle=query.terms.filter(t=>title.includes(t)).length;
    const titlePhrase=title.includes(query.phrase);
    const titleScore=title===query.phrase?(item.kind==='项目'?1000:750):titlePhrase?520:inTitle===query.terms.length?450:70*inTitle;
    const primary={'项目知识':10,'决策记录':8,'产物':12,'任务':5}[item.kind] || 0;
    let best=null;
    for (const field of item.fields.length?item.fields:[{text:''}]) {
      const body=field.text.toLowerCase();
      if (!query.terms.every(t=>title.includes(t) || body.includes(t) || context.includes(t))) continue;
      const found=query.terms.filter(t=>body.includes(t)).length;
      if (query.isProject && !found && !inTitle) continue;
      const score=titleScore+(found?105+found*16+(body.includes(query.phrase)?18:0):0)+primary;
      if (!best || score>best.score) {
        const area=found?field.area:inTitle?item.heading:'';
        const dest=found && field.dest || item.dest;
        const snippet=found || inTitle?field.text:item.projectNames || field.text;
        best={item,score,snippet,label:found?field.label:'',dest:area?{...dest,locate:{area,query:query.phrase}}:dest};
      }
    }
    return best;
  }
  function searchMatches(value) {
    const query=lookupQuery(value),scope=project(route.projectFilter);
    if (!query) return empty(scope?'输入关键词，查找「'+scope.name+'」里的任务、知识和产物。':'输入项目名或关键词，查找工作记录和资料。');
    query.isProject=projects().some(p=>p.name.toLowerCase()===query.phrase);
    searchIndex ||= searchData(scope?.id);
    const hits=searchIndex.map(item=>matchRecord(item,query)).filter(Boolean).sort((a,b)=>b.score-a.score);
    if (!hits.length) return empty(scope?'这个项目里没有匹配的内容。':'没有找到匹配的内容。')+
      (scope?act('lookup-all','在整个工作空间查找','more'):'');
    return '<div class="lookup-list">'+hits.map(({item,snippet,label,dest})=>{
      const meta=[item.kind,item.kind!=='项目' && item.scopes[0] && pName(item.scopes[0]),scope && item.scopes[0] && scope.id!==item.scopes[0]?'本项目引用':'',label].filter(Boolean).join(' · ');
      const open='<span class="row-main"><small class="lookup-meta">'+esc(meta)+'</small><strong>'+lookupText(item.title,query)+'</strong>'+
        (snippet?'<span class="lookup-excerpt">'+searchExcerpt(snippet,query)+'</span>':'')+'</span>'+
        (item.kind==='项目'?'<span class="lookup-open">打开项目 '+arrow+'</span>':arrow);
      const within=item.kind==='项目' && !scope?act('lookup-within','在此项目内查找','action',item.dest.p,'aria-label="在此项目内查找 · '+esc(item.title)+'"'):'';
      return '<div class="lookup-row">'+link(dest,open,'row')+within+'</div>';
    }).join('')+'</div>';
  }
  function searchPage() {
    searchIndex=null;
    const selected=project(route.projectFilter)?.id || '',query=route.query || '';
    const scopes=opt('','整个工作空间',selected)+projects().map(p=>opt(p.id,p.name,selected)).join('');
    return back()+pageHeading('查找工作空间')+'<div class="lookup-bar"><label class="field">关键词<input type="search" id="cw-search" maxlength="90" placeholder="例如，执行编号" value="'+esc(query)+'"></label>'+
      '<label class="field lookup-scope">查找范围<select data-change="lookup-scope">'+scopes+'</select></label></div><section class="block" id="cw-matches" aria-live="polite">'+searchMatches(query)+'</section>';
  }
  function breadcrumbs() {
    const navTitle = navItems.find(n => n[0]===navKey())?.[1] || '我的工作';
    if (route.screen==='project') return crumbs([['我的工作',w()],['项目',w('projects')],[pName(route.p)]]);
    if (route.screen==='resources') return crumbs([['项目',w('projects')],[pName(route.p),pr(route.p)],['关联资源']]);
    if (route.screen==='task' || route.screen==='asset') {
      const obj = route.screen==='task' ? task(route.id) : asset(route.id);
      const parts = [[navTitle,{screen:navKey()}]];
      const source=project(route.fromProject) ? route.fromProject : obj.p;
      if (source) parts.push([pName(source),pr(source,route.screen==='task'?'tasks':'overview')]);
      parts.push([route.screen==='task'?'任务详情':'产物详情']);
      return crumbs(parts);
    }
    return crumbs([['个人空间'],[route.screen==='search'?'查找':navTitle]]);
  }
  function refreshIcons() {
    for (const node of root.querySelectorAll('i[data-lucide]')) node.outerHTML=icon(node.dataset.lucide);
  }
  function renderWorkbench(t,chat) {
    if (!content.querySelector('#cw-desk-thread')) {
      content.innerHTML='<nav id="cw-session-index" aria-label="会话目录" hidden></nav><section id="cw-layout-desk" aria-label="工作台首页" hidden></section><nav class="desk-mobile-nav" aria-label="工作台视图"></nav><section id="cw-desk-thread" aria-label="Cimi One 主对话"></section>'+
        '<div id="cw-desk-worker" hidden></div><aside id="cw-desk-inspector" aria-label="工作台侧栏"></aside>';
    }
    const thread=content.querySelector('#cw-desk-thread'),worker=content.querySelector('#cw-desk-worker'),inspector=content.querySelector('#cw-desk-inspector');
    const model=integrated()?workspaceTasks():null,board=model?deskBoardState(model):null;
    const tasks=model?model.tasks:personalTasks(),withSide=!!model || !!t || !firstUse || tasks.length>0;
    const railOnMobile=withSide && (route.side==='details' || (!route.side && !!t && !chat));
    const pane=railOnMobile?'details':model && route.side==='workers'?'workers':'center';
    const focused=document.activeElement;
    thread.hidden=!!chat;worker.hidden=!chat;inspector.hidden=!withSide;
    content.classList.toggle('desk-with-rail',withSide);
    content.classList.toggle('desk-show-rail',railOnMobile);
    const sessions=content.querySelector('#cw-session-index');
    sessions.setAttribute('aria-label',model?'Worker 列表':'会话目录');
    if (model) {
      root.dataset.deskScene='combined';content.dataset.pane=pane;
      content.querySelector('#cw-layout-desk').hidden=true;sessions.hidden=false;
      updateWorkbenchPane(sessions,workerDirectory(model,board.scope),'roster');
    } else delete content.dataset.pane;
    const switcher=content.querySelector('.desk-mobile-nav');
    const switchButton=(value,title,active)=>act('desk-pane',title,'action',value,'aria-pressed="'+active+'"');
    const switches=withSide?(model?switchButton('workers','Worker',pane==='workers'):'')+
      switchButton('center',chat?'Worker 工作窗口':'主对话',pane==='center')+switchButton('details',t?'任务详情':'任务看板',pane==='details'):'';
    updateWorkbenchPane(switcher,switches,'switcher');
    const centerVisible=pane==='center' || !compactWorkbench.matches;
    if ((!chat && centerVisible) || !thread.childElementCount) {
      updateWorkbenchPane(thread,homePage(true),'main');
      const field=thread.querySelector('#cw-chat');
      if (field.value!==chatDraft) field.value=chatDraft;
    }
    if (chat && (centerVisible || !worker.childElementCount)) {
      updateWorkbenchPane(worker,workerWindow(chat.t,chat.person,true),chat.t.id+'|'+chat.person);
      const field=worker.querySelector('#cw-worker-input'),draft=field && talkDrafts.get(field.dataset.talkDraft)?.text || '';
      if (field && field.value!==draft) field.value=draft;
    }
    if (withSide) {
      const html=t?taskPage(true,model,board):model?renderTaskBoard(model,board):boardView(tasks,true);
      const key=t?t.id+'|'+(route.tab || defaultTaskTab(t))+'|'+(route.form || ''):model?'board|'+[board.scope,board.view,board.status].join('|'):'board';
      updateWorkbenchPane(inspector,html,key);
    }
    if (focused?.isConnected && focused!==document.activeElement && content.contains(focused) && focused.checkVisibility()) focused.focus({preventScroll:true});
  }
  function render() {
    if ((route.screen==='project' && !project(route.p)) || (route.screen==='asset' && !asset(route.id)) || (route.screen==='task' && !task(route.id))) route = {...homeRoute};
    const renderers = {home:homePage,work:workPage,project:projectPage,task:taskPage,asset:assetPage,memory:memoryPage,proactive:proactivePage,agents:agentsPage,search:searchPage,resources:() => back()+pageHeading('关联资源',pName(route.p))+resourceList(route.p)};
    if (!renderers[route.screen]) route={...homeRoute};
    const key = navKey();
    root.dataset.page=route.screen;root.dataset.view=route.tab || 'overview';
    const chat=chatFor(),workerTask=chat?.t;
    const paired=inWorkbench();
    const hasWorker=!!chat;
    const showWorker=!paired && hasWorker;
    content.classList.toggle('desk-host',paired);
    const dock=root.querySelector('#cw-worker-dock');
    const priorScroll=content.scrollTop;
    root.classList.toggle('worker-open',showWorker);
    root.classList.toggle('worker-expanded',showWorker && !!route.expanded);
    dock.hidden=!showWorker;
    root.querySelector('.main-nav').innerHTML = navItems.map(([id,name,symbol]) => act('nav',icon(symbol)+'<span>'+esc(name)+'</span>','nav-entry',id,key===id?'aria-current="page"':'')).join('');
    root.querySelector('.side').classList.toggle('open',menuOpen);
    root.querySelector('.menu-mobile').setAttribute('aria-expanded',String(menuOpen));
    root.querySelector('.crumb').innerHTML = paired?crumbs([['个人空间'],['工作台']]):breadcrumbs();
    if (paired) renderWorkbench(route.screen==='task'?task(route.id):null,chat);
    else content.innerHTML = renderers[route.screen]();
    dock.innerHTML=showWorker?workerWindow(workerTask,route.person):'';
    if (paired) syncBenchLayout();
    const status=root.querySelector('.design-statusbar');
    const environment=hasWorker?taskEnvironment(workerTask,chat.person):navItems.find(item=>item[0]===key)?.[1];
    status.innerHTML='<span>'+icon(hasWorker?'monitor':'briefcase-business')+esc(environment || '个人工作空间')+'</span>'+
      '<span>'+esc(hasWorker?workerTask.title:project(route.p || route.fromProject)?.name || '个人工作空间')+'</span>';
    if (showWorker) content.scrollTop=priorScroll;
    document.title=(paired && hasWorker?chat.person:root.querySelector('.content h1')?.textContent || '工作台')+' · Cimi One';
    refreshIcons();
  }
  function createProject(name,goal,auto=false) {
    const p = {id:'p-'+(store.projects.length+1),name,goal,mark:[...name][0].toUpperCase(),origin:auto?'Cimi One 自动归集':'我创建的项目',topics:[]};
    store.projects.push(p);
    addEvent(p.id,'建立项目',auto?'Cimi One 归集相关委托并建立项目':'我创建了这个项目','project',p.id);
    return p;
  }
  function matchProject(query) {
    const words = query.replace(/^cimi\s*one\s*[,，:：]\s*/i,'').toLocaleLowerCase();
    const exact = projects().slice().sort((a,b) => b.name.length-a.name.length).find(p => words.includes(p.name.toLocaleLowerCase()));
    if (exact) return exact;
    if (/harness|执行回调|重试策略|协作方案/.test(words)) return project('h');
    if (/产品蓝图|评审讲稿|个人工作台/.test(words)) return project('o');
    return null;
  }
  const explicitProject=q=>q.match(/[「《【]([^」》】]{2,24})[」》】]\s*项目/)?.[1].trim() || '';
  function dispatchProject(q,fallback=null) {
    if (draftScope) return project(draftScope);
    const hint=explicitProject(q);
    if (hint) return projects().find(p=>p.name.toLowerCase()===hint.toLowerCase()) || null;
    const scopes=[...new Set(materialDraft.filter(m=>m.kind==='resource').map(m=>resourceById(m.id)?.p).filter(Boolean))];
    return matchProject(q) || fallback || (scopes.length===1?project(scopes[0]):null);
  }
  function createTaskFromChat(q,matched,materials=[]) {
    const hint=explicitProject(q);
    let p=hint ? projects().find(item=>item.name.toLocaleLowerCase()===hint.toLocaleLowerCase()) : matched;
    let matchReason=draftScope && p?.id===draftScope?'你从「'+p.name+'」项目发起了这项委托。':'';
    if (!p && hint) {
      const prior=store.tasks.filter(item=>item.hint?.toLocaleLowerCase()===hint.toLocaleLowerCase() &&
        !task(item.id).p && !Object.hasOwn(store.affiliations[item.id] || {},'p'));
      if (prior.length) {
        p=createProject(hint,'归集围绕'+hint+'持续开展的工作。',true);
        matchReason='连续委托都提到了「'+hint+'」项目，Cimi One 将相关任务归集在一起。';
        prior.forEach(item=>{
          item.resourceP=item.resourceP ?? item.p;item.p=p.id;item.matchReason=matchReason;
          addEvent(p.id,'任务归集','归集历史任务 · '+item.title,'task',item.id);
        });
      } else matchReason='委托中提到「'+hint+'」，还没有匹配到已有项目。';
    }
    if (p && !matchReason) matchReason=q.toLocaleLowerCase().includes(p.name.toLocaleLowerCase())
      ? '你在委托中提到了「'+p.name+'」，任务开始时已归入这个项目。'
      : 'Cimi One 根据委托中的'+(q.match(/执行回调|重试策略|协作方案|产品蓝图|评审讲稿|个人工作台|harness/i)?.[0] || '工作主题')+'匹配到「'+p.name+'」。';
    const title = q.replace(/^(请|麻烦)?(帮我|替我|给我)/,'').replace(/[。！!]+$/,'').trim() || q;
    const t = {id:'user-'+(store.tasks.length+1),p:p?.id || '',title:title.length>46?title.slice(0,45)+'…':title,state:'running',date:demoNow().slice(5,10).replace('-','.'),created:demoNow(),goal:q,hint,matchReason,resourceP:p?.id || ''};
    if (materials.length) store.taskMaterials[t.id]=materials.slice();
    assignWork(t,route.chosen || '');
    store.tasks.push(t);prepareContext(t);
    addEvent(t.p,t.dispatch.code?'等待分派':'任务开始',t.dispatch.code?t.dispatch.detail:'开始'+t.title,'task',t.id);
    registerRun(task(t.id));return t;
  }
  function preferenceIntent(q) {
    if (/[?？]|是否|要不要|可不可以/.test(q)) return '';
    const table=/表格|对照表/.test(q),brief=/先.{0,6}结论/.test(q);
    if (!table && !brief) return '';
    if (/停用|不再默认|别默认|不要(?:再)?默认/.test(q)) return table?'stop-table':'stop-brief';
    if (table && !usesTable(q)) return /这次|此次|这份|本次|这条任务/.test(q)?'once-plain':'';
    if (/(?:所有|全部|各个|每个|跨)项目|所有.{0,4}评审材料/.test(q) && /以后|今后|默认|都|记住/.test(q)) return table?'global-table':'global-brief';
    if (/以后|今后|往后|默认|只在|仅在|记为|记住/.test(q)) return table?'project-table':'project-brief';
    return table && /这次|此次|这份|本次|这条任务/.test(q)?'once':'';
  }
  function applyRequestScope(intent,q,p,t=null) {
    const latest=store.messages.slice().reverse().find(m=>m.dest?.screen==='task');
    const recent=latest && task(latest.dest.id);
    const context=t || (recent && (!p || recent.p===p.id)?recent:null);
    const scope=intent.startsWith('global-')?'all':p?.id || context?.p;
    if (intent==='once' || intent==='once-plain') {
      if (!context || !['running','pending','review'].includes(context.state))
        return {text:'请打开对应任务，在「依据与记录」里将表格设为本次要求。',dest:w('tasks'),label:'选择任务'};
      noteLocalFormat(context,q,intent==='once');
      if (context.state==='review') applyDecision('return',context,q);
      return {text:'已将'+(intent==='once'?'表格':'文字说明')+'记为「'+context.title+'」的本次要求。',dest:dt(context.id,{tab:'records'}),label:'查看本次依据'};
    }
    if (intent.startsWith('stop-')) {
      const slot=intent==='stop-table'?'format':'structure';
      const eligible=preferences().filter(m=>m.slot===slot && m.state==='on' && (!p || m.scope===p.id));
      if (eligible.length!==1) return {text:'请选择要停用的记忆及适用范围。',dest:mr(),label:'查看个人记忆'};
      const m=eligible[0];updatePref(m.id,{state:'off'});
      return {text:'已停用「'+m.text+'」，后续任务将按新的设置准备。',dest:mr('personal',{entry:m.id}),label:'查看记忆'};
    }
    if (!scope) return {text:'这条偏好适用于哪个项目？也可以明确说「所有项目」。',dest:mr(),label:'查看适用范围'};
    const source={quote:q,at:nextStamp(),...(t?{tid:t.id}:{})};
    let m;
    if (intent.endsWith('table')) m=confirmFormat(scope,q,t,true);
    else {
      // Project-specific instructions coexist with a separate personal default.
      const id=scope==='all'?'brief':'brief:'+scope;
      updatePref(id,{text:seedPreferences[0].text,scope,type:'review',slot:'structure',state:'on',origin:'explicit',confirmation:source});
      m=preference(id);
      if (t) useInTask(t,m);
    }
    return {text:'已记为'+scopeName(scope)+'的偏好「'+m.text+'」。',dest:mr('personal',{entry:m.id}),label:'查看记忆与来源'};
  }
  function namedDelivery(q) {
    const entry=assetCatalog().find(a=>q.includes('《'+a.title+'》') || q.includes(a.title+'的') || q.includes(a.title+' V'));
    if (!entry) return null;
    const a=asset(entry.id),tag=q.match(/\b[Vv](\d+)\b/);
    const v=tag?a.versions.find(item=>item.id==='v'+tag[1]):currentVersion(a);
    return v?{id:a.id,ver:v.id,section:v.section,task:v.task}:null;
  }
  function mentionedTasks(q) {
    if (/新建|另外.{0,3}任务|新(?:的|开|创).{0,3}任务/.test(q)) return [];
    if (/^(?:请|麻烦)?(?:帮我|替我|给我)?(?:整理|分析|起草|设计|生成|制作|核对|编写|创建)/.test(q) && talkIntent(q)==='context' && !/刚才|上次|原任务/.test(q)) return [];
    const all=allTasks(),named=all.filter(t=>q.toLowerCase().includes(t.title.toLowerCase()));

    if (named.length) return named;
    const follow=/刚才|刚刚|这(?:项|个|条)任务|上(?:项|个|一项)任务|这份(?:稿|交付)|这(?:份|个)结果|做到哪|进行到哪|到哪一步|它的进展/.test(q);
    const source=namedDelivery(q);
    if (source && (talkIntent(q)==='ask' || /改|修订|补进/.test(q))) return [task(source.task)];
    const recent=store.messages.slice().reverse().find(m=>m.assigned || m.taskId);
    const implicit=recent && !/项目|所有任务|哪些任务/.test(q) && !projects().some(p=>q.toLowerCase().includes(p.name.toLowerCase())) &&
      /^(?:为什么|为何|进度|进展|现在做|目前到|你做到|能解释|再加|补充资料|补充背景|把这|把刚才)/.test(q);
    if (!follow && !implicit) return [];
    const t=task(recent?.taskId || recent?.assigned || (firstUse?'':'retry'));
    if (!t) return [];
    const p=matchProject(q);
    if (p && !belongsTo(t,p.id)) return all.filter(item=>belongsTo(item,p.id) && !['done','cancelled'].includes(item.state));
    return [t];
  }
  function recordChatDecision(msg,p,quoted=null) {
    const at=nextStamp(),id='decision-'+msg.id;
    const decision={id,p:p.id,title:msg.pendingDecision,date:at.slice(5,10).replace('-','.'),scope:p.name,why:'由我在主对话中明确确认。',quote:msg.q,messageId:msg.sourceId || msg.id};
    if (quoted?.p===p.id) decision.task=quoted.id;
    store.decisions.unshift(decision);
    addEvent(p.id,'确认决策',decision.title,'decision',id);
    delete msg.pendingDecision;delete msg.projectOptions;
    Object.assign(msg,{text:'已记入「'+p.name+'」的决策记录。',dest:dr(decision),label:'查看项目决策'});
  }
  function personalReply(message,part,quoted,contextProject) {
    const {q,intent}=part;
    const named=projects().filter(p=>q.toLowerCase().includes(p.name.toLowerCase()));
    const p=project(draftScope) || (named.length===1?named[0]:named.length?null:project(quoted?.p) || matchProject(q) || contextProject);
    if (intent.kind==='proactive') {
      Object.assign(message,proactiveChat(q,p));
      return;
    }
    if (intent.kind==='commission') {
      const target=dispatchProject(q,p),issue=materialIssue(materialDraft,target?.id);
      if (issue) {message.text=issue;return;}
      const t=createTaskFromChat(q,target,materialDraft);
      materialDraft=[];delete route.chosen;
      Object.assign(message,{assigned:t.id,text:(t.p?'已归入 '+pName(t.p)+'。':'已记入个人通用空间。')+(t.dispatch.detail || t.dispatch.why)});
      return;
    }
    if (intent.kind==='attention') {
      const items=attentionItems(p?.id),reviews=items.filter(i=>i.review).length;
      const counts=[reviews?reviews+' 项待验收':'',items.length>reviews?(items.length-reviews)+' 项其他请求':''].filter(Boolean).join('，');
      Object.assign(message,{text:(p?p.name+' 中':'当前')+(items.length?'有 '+items.length+' 项需要你处理，其中'+counts+'。':'没有需要你处理的事项。'),
        dest:w('overview',{section:'attention',allRequests:true,...(p?{attentionProject:p.id}:{})}),label:'查看需要我处理'});
    } else if (intent.kind==='decision') {
      message.pendingDecision=intent.title;
      if (p) recordChatDecision(message,p,quoted);
      else {message.text='这项决定要记入哪个项目？';message.projectOptions=named.map(item=>item.id);}
    } else {
      if (['focus','own'].includes(intent.kind)) {
        const existing=store.focusItems.find(f=>!f.done && f.title===intent.title && (f.kind || 'focus')===intent.kind && f.p===(p?.id || ''));
        const focus=existing || {id:message.id,title:intent.title,kind:intent.kind,p:p?.id || '',quote:message.q,messageId:message.sourceId || message.id,at:nextStamp()};
        if (!existing) store.focusItems.unshift(focus);
        Object.assign(message,{text:(intent.kind==='own'?'已记为本人事项「':'已加入当前重点「')+focus.title+'」。',dest:w('overview',{focusId:focus.id}),label:intent.kind==='own'?'查看本人事项':'查看当前重点'});
      } else {
        const titles=store.focusItems.filter(f=>!f.done).map(f=>f.title);
        if (!firstUse && !store.toggles.personalDone) titles.push('周五产品评审');
        Object.assign(message,{text:titles.length?'当前重点是「'+titles.join('」、「')+'」。':'目前还没有记录工作重点。',dest:w(),label:'查看当前重点'});
      }
    }
  }
  function savePersonalMessage(q,actions,quoted) {
    const id=crypto.randomUUID(),message={id,q},named=projects().filter(p=>q.toLowerCase().includes(p.name.toLowerCase()));
    const context=named.length===1?named[0]:null;
    message.parts=actions.map((part,i)=>{
      const reply={id:id+'-'+i,sourceId:id,q};
      personalReply(reply,part,quoted,context);
      return reply;
    });
    rememberMain(message);chatDraft='';
    finishMainMessage(message.parts.some(part=>part.assigned));
    announce(message.parts.map(part=>part.text).join(' '));return true;
  }
  function finishMainMessage(assigned) {
    if (assigned && draftScope) {
      navigate({screen:'home',composeProject:'',talkTask:null,chosen:null,...(designId()?{desk:'chat'}:{})},'replace');
    } else {render();save();}
  }
  function sendChat(raw) {
    const q = raw.trim().slice(0,220);
    if (!q) return false;
    const quoted=route.talkTask && task(route.talkTask);
    if (filesLoading) {materialError='文件正在读取，请稍候。';render();return true;}
    if (route.screen==='home' && designId()) route={...route,desk:'chat'};
    const words=q.toLocaleLowerCase();
    const addressed=draftScope && projects().find(p=>{
      const index=words.indexOf(p.name.toLocaleLowerCase());
      return index>=0 && /^\s*项目/.test(words.slice(index+p.name.length)) && (index===0 || /(?:为|给|在|归入|归到|放到)\s*$/.test(words.slice(0,index)));
    });
    const targetName=explicitProject(q) || addressed?.name;
    if (draftScope && targetName && targetName.toLocaleLowerCase()!==pName(draftScope).toLocaleLowerCase()) {
      materialError='这条委托指定了「'+targetName+'」。请先收起当前项目委托，再发给另一个项目。';render();return true;
    }
    const personal=personalActions(q);
    if (personal.length) return savePersonalMessage(q,personal,quoted);
    if (quoted) return sendFromMain(quoted,q,materialDraft);
    const candidates=route.chosen?[]:mentionedTasks(q).filter(t=>t && (!draftScope || belongsTo(t,draftScope)));
    if (candidates.length===1 && candidates[0].state!=='cancelled') return sendFromMain(candidates[0],q,materialDraft);
    if (candidates.length) {
      const available=candidates.filter(t=>t.state!=='cancelled');
      rememberMain({q,text:available.length?'你指的是哪一项任务？':'这项任务已取消，可以继续查看原有记录。',choices:available.map(t=>t.id),
        ...(available.length?{materials:materialDraft.slice()}:{dest:dt(candidates[0].id,{tab:'records'}),label:'查看任务记录'})});
      if (available.length) materialDraft=[];materialPicker=false;chatDraft='';render();save();return true;
    }
    const p=dispatchProject(q);
    materialError=materialIssue(materialDraft,p?.id);
    if (materialError) {render();return true;}
    const message={q,text:'',dest:null,label:'',materials:materialDraft.slice()};
    const intent=preferenceIntent(q);
    const commission=/(?:帮我|替我|请|麻烦)(?:为.{0,20}?)?(?:整理|比较|对比|分析|写|编写|起草|生成|制作|核对|设计)|^(?:整理|比较|对比|分析|写|起草|生成|制作|核对).+[，。]/.test(q) ||
      /(?:帮我|替我|请).{0,30}(?:整理|比较|对比|分析|撰写|生成|制作|核对|设计)/.test(q);
    const proactive=proactiveChat(q,p);
    if (materialDraft.length && !commission && /[？?]|什么|包含|内容|有哪些/.test(q)) {
      const excerpts=materialDraft.filter(m=>m.excerpt).map(m=>'《'+m.name+'》的摘录：'+m.excerpt);
      message.text=excerpts.join('\n') || '本次对话已引用'+materialDraft.map(m=>'「'+m.name+'」').join('、')+'。可以告诉我希望核对什么或需要哪项交付。';
    } else if (proactive) Object.assign(message,proactive);
    else if (intent && !commission) Object.assign(message,applyRequestScope(intent,q,p));
    else if (/哪些|哪些任务|有没有|有几|待我验收|待验收/.test(q) && /验收/.test(q)) {
      const items = personalTasks().filter(t => (!p || belongsTo(t,p.id)) && t.state==='review');
      message.text = (p?p.name+' 中':'当前')+'有 '+items.length+' 项任务待你验收。'+(items[0]?'最近一项是「'+items[0].title+'」。':'');
      message.dest = p?pr(p.id,'tasks',{filter:'review'}):w('tasks',{filter:'review'});message.label='查看待验收任务';
    } else if (!commission && !route.chosen && p && /进展|进度|目前|做到哪|概况/.test(q) && !/帮我(整理|写|起草)/.test(q)) {
      message.text=projectSummary(p);message.dest=pr(p.id);message.label='打开项目概况';
    } else if (!route.chosen && p && /知识|定义|有什么规则/.test(q) && !/整理|补充|撰写|查询|检索|查阅|查找|核对|知识库助手/.test(q)) {
      message.text=p.name+' 已收录 '+knowledge(p.id).length+' 条项目知识，可以从目录追到依据。';message.dest=pr(p.id,'knowledge');message.label='浏览知识目录';
    } else if (!route.chosen && /[?？]|为什么|怎么|如何|是什么|在哪|哪里|想问|解释一下/.test(q) &&
      (!commission || /(?:解释|说说|我想问)|怎么设计的/.test(q)) && !/创建.{0,3}任务|委派|交付一份/.test(q)) {
      const topics=q.match(/任务编号|执行编号|重试|回调|验收|子任务|命名|主对话|任务空间|工作台/g) || [];
      const facts=p?knowledge(p.id).map(k=>({k,score:topics.reduce((sum,term)=>sum+(k.title.includes(term)?3:k.body.includes(term)?1:0),0)})).sort((a,b)=>b.score-a.score):[];
      const match=facts[0]?.score?facts[0].k:null;
      if (match) {message.text=match.body;message.dest=kr(match);message.label='查看知识与依据';}
      else if (/任务|Worker|工作窗口|进度/i.test(q)) {message.text='在主对话引用任务可以询问进展和结果。打开任务的「查看执行」，可以看到负责的 Worker、操作记录和它用过的资料。';}
      else {message.text='当前示例里还没有这个问题的直接依据。可以查找项目资料，或告诉我希望 Worker 调研并交付什么。';message.dest={screen:'search',query:q,ctx:'home'};message.label='查找相关资料';}
    } else if (route.chosen || /梳理|整理|分析|写|补充|补齐|核对|检查|调研|规划|设计|生成|制作|草拟|比较|对比|汇总|查询|检索|查找|查阅|订单数|营业收入|创建.{0,3}任务/.test(q)) {
      const t = createTaskFromChat(q,p,materialDraft);
      message.assigned=t.id;
      message.text = (t.p?'已归入 '+pName(t.p)+'。':'已记入个人通用空间。')+(t.dispatch.detail || t.dispatch.why);
      if (route.chosen) {route={...route};delete route.chosen;}
      message.dest={screen:'task',id:t.id,ctx:'home'};message.label='打开这项任务';
      if (intent) message.text+=' '+applyRequestScope(intent,q,project(t.p),t).text;
    } else {
      message.text='可以告诉我想查哪个项目，或希望 Worker 交付什么。例如「帮我整理 Cimi Harness 的评审提纲」。';
    }
    rememberMain(message);
    materialDraft=[];materialPicker=false;materialError='';chatDraft='';finishMainMessage(message.assigned);announce('主对话已更新');return true;
  }
  function firstDocument(t) {
    const raw=store.tasks.find(item=>item.id===t.id);
    if (!raw || raw.asset) return false;
    const request=t.goal.match(/(?:撰写|起草|编写|生成|制作|整理|输出|写)(?:一下|一份|一版|一篇|一张|一套)?\s*([^，。；！？\n]*?(报告|方案|清单|提纲|讲稿|文档|手册|字段表|差异说明))[》」】]?(?=[，。；！？\n]|$)/);
    if (!request) return false;
    let name=request[1].trim().replace(/^[《「【]/,'');
    const quoted=t.goal.match(/《([^》]+)》/);
    if (quoted && quoted[1].endsWith(request[2])) name=quoted[1];
    if (t.p && name.toLocaleLowerCase().startsWith(pName(t.p).toLocaleLowerCase()))
      name=name.slice(pName(t.p).length).replace(/^\s*(?:项目)?\s*的?\s*/,'') || name;
    raw.asset='doc-'+raw.id;raw.ver='v1';
    raw.document={title:name || request[2],kind:request[2],p:t.p,layout:presentation(t)};
    const result=specialistResult(t);
    if (result) {
      raw.document.para=result.result;raw.document.change=result.check;
      if (t.crew?.length>1) raw.document.para+='\n\n分工记录\n'+t.crew.map(m=>m.name+' · '+m.duty).join('\n');
    }
    return true;
  }
  function revisedParagraph(a,v,note,detail=null) {
    if (!v) return '';
    const replacement=note.match(/(?:把|将)[“「"]([^”」"]+)[”」"](?:改为|改成|换成)[“「"]([^”」"]+)[”」"]/);
    if (replacement && v.para.includes(replacement[1])) return v.para.replace(replacement[1],replacement[2]);
    const extra=detail?[detail]:[];
    if (['fields-doc','plan'].includes(a.id) && /重试|任务编号|执行编号/.test(note)) {
      if (!detail && /原因|理由|说明|为什么|解释/.test(note)) extra.push('同一项委托的目标和验收记录由任务编号关联。重试沿用这个编号，便于把多次尝试追溯到同一项任务。');
      if (/示例|样例|例子|举例/.test(note)) extra.push('例如，任务 T-18 的首次执行 R-01 失败，再次执行 R-02 成功。两次回调都携带 T-18，各自记录执行编号和结果。');
    }
    if (!extra.length) {
      const quoted=note.match(/(?:写入|写进|加上|补上|补充|添加|新增)(?:一(?:句|条|段))?[“「"]([^”」"]+)[”」"]/);
      extra.push(quoted?quoted[1]:'本轮补充\n'+note);
    }
    return [v.para,...extra.filter(line=>!v.para.includes(line))].join('\n\n');
  }
  function submitResult(t,recheck=false) {
    if (!recheck && (t.state!=='running' || localWait(t))) return;
    const execution=store.runs[t.id];
    if (execution) while (execution.inputs.length) applyRunInput(execution,Math.max(0,execution.plan.length-1));
    if (t.run && !t.asset) {
      store.runDocs[t.id]=makeRunDocument(t);
      store.changes[t.id]='review';
      addEvent(t.p,'提交验收',t.title+'已提交验收','task',t.id);
      return;
    }
    const changes=(store.workerNotes[t.id] || []).filter(n=>['我的修改意见','任务补充资料'].includes(n.kind));
    const previous=store.revisions[t.id]?.at(-1) || store.results[t.id]?.at(-1);
    const round=changes.slice(previous?.noteCount ?? t.document?.noteCount ?? 0);
    if (t.parent && !previous) round.unshift({text:t.goal,detail:t.sourceExplanation});
    const comment=round.map(n=>n.text).join(' / ') || t.goal;
    if (t.asset) {
      const a=asset(t.asset), current=currentVersion(a);
      const baseline=recheck?current?.id:(store.bases[t.id] || t.baseVer || a.versions.find(v=>v.base)?.id || current?.id);
      store.bases[t.id]=baseline;
      const number=Math.max(...a.versions.map(v=>Number(v.id.slice(1))))+1;
      const from=recheck?current?.id:(t.ver || t.sourceVer || baseline),v=a.versions.find(item=>item.id===from);
      const requests=recheck?(previous?.requests || [{text:previous?.note || comment}]).concat(round):round.length?round:[{text:comment}];
      const para=requests.reduce((body,n)=>revisedParagraph(a,{...v,para:body},n.text,n.detail),v?.para || '');
      (store.revisions[t.id] ||= []).push({id:'v'+number,note:requests.map(n=>n.text).join(' / '),requests:requests.map(({text,detail})=>({text,detail})),from,section:v?.section,para,noteCount:changes.length,layout:presentation(t)});
    } else if (!firstDocument(t)) {
      const info=t.watchOrigin?proactiveFacts(t):(specialistResult(t) || examples[t.id] || {});
      const result=info.result || ('已就“'+t.goal+'”整理本轮说明与核对要点。');
      (store.results[t.id] ||= []).push({text:result+(round.length?' 本轮补充为“'+comment+'”。':''),noteCount:changes.length,layout:presentation(t)});
    } else if (round.length) {
      const raw=store.tasks.find(item=>item.id===t.id);
      raw.document.noteCount=changes.length;
      raw.document.para=(raw.document.para || '已按原始委托整理本次交付。')+'\n\n本轮补充\n'+comment;
    }
    store.changes[t.id]='review';
    addEvent(t.p,'提交验收',recheck?'已结合当前有效产物重新提交':t.title+'已提交验收','task',t.id);
  }
  function returnForChanges(t,note,detail=null) {
    const run=runFor(t,true);
    run.cycle++;run.cursor=0;run.inputs=[];run.nextAt=Date.now()+stepInterval;
    if (run.plan.length) recordAction(run,nextStamp(),run.plan[0].person,0,'state','按反馈开始新一轮执行',note);
    store.changes[t.id]='running';
    (store.workerNotes[t.id] ||= []).push({kind:'我的修改意见',text:note,...(detail?{detail}:{})});
    addEvent(t.p,'退回修改',t.title+'已退回修改','task',t.id);
  }
  function revisionFor(t,note,anchor,detail=null) {
    const a=t.asset && asset(t.asset),sourceVer=anchor?.ver || store.receipts[t.id]?.ver || t.ver;
    const open=allTasks().find(item=>item.parent===t.id && item.sourceVer===sourceVer && !['done','cancelled'].includes(item.state));
    if (open) {
      if (open.state==='review') returnForChanges(open,note,detail);
      else {
        (store.workerNotes[open.id] ||= []).push({kind:'我的修改意见',text:note,...(detail?{detail}:{})});
        addEvent(open.p,'补充要求','补充了本轮修订要求','task',open.id);
      }
      return {id:open.id,created:false};
    }
    const item={id:'rev-'+(store.tasks.length+1),p:t.p,title:'修订 · '+(a?.title || t.title),state:'running',worker:t.worker,date:'12.01',
      goal:note,parent:t.id,resourceP:t.resourceP,asset:a?.id,sourceVer,baseVer:sourceVer,sourceAnchor:anchor || undefined,sourceExplanation:detail || undefined};
    assignWork(item,'',t.dispatch?.area || originalWorker(t.worker)?.area || '');
    store.tasks.push(item);prepareContext(item);
    addEvent(t.p,'关联修订','开始修订 · '+(a?.title || t.title),'task',item.id);
    registerRun(task(item.id));
    return {id:item.id,created:true};
  }
  function newRevision(t,note) {
    if (t.state!=='done') return;
    const revision=revisionFor(t,note,null);
    navigate(dt(revision.id,{tab:'progress'}));
    announce(revision.created?'已创建关联修订任务':'修改要求已加入已有修订任务');
  }
  function talkIntent(q) {
    if (/^(?:谢谢(?:你)?|多谢|好的?|明白(?:了)?|收到(?:了)?|了解(?:了)?|知道了|嗯+)[啊啦了呢。！!，,\s]*$/.test(q)) return 'ack';
    if (/只(?:是想|想|需要)?(?:问|了解|确认|解释)|先别改|不用(?:改|修改)|为什么|为何|什么意思|怎么理解|是否(?:需要|已经)|有没有|是不是|要不要|会不会|有必要|应该怎么改|怎么修改/.test(q)) return 'ask';
    const explanation=/补充说明|补充解释|详细(?:说|讲|解释)|说清楚|说一下|讲一讲|解释一下|举(?:一)?个例子|举例说明/.test(q);
    if (explanation && !/写进|写入|补进|改成|改为|修改|修订|加入|加到|写在|稿里|表里|文档里|产物里/.test(q)) return 'ask';
    const change=/退回|改成|改为|改一下|改一(?:版|下)|改这|改掉|改回|加到|加进|加在|加入|写到|写进|写入|补进|列入|另加|再加|加上|补上|补全|补齐|加一(?:个|行|段|条)|补(?:一)?个|补一(?:段|条|行|列)|新增|增加|删掉|删除|请改|重写|重做|重新(?:写|整理|调整|提交)|换成|做一版|给我.{0,5}新版/.test(q);
    if (change || /(?:请|麻烦|帮我|需要|再|想|要|直接|继续|希望).{0,15}(?:修改|修订|调整|补充|更新|改写|扩写|完善)|^(?:修改|修订|调整|更新|扩写|改写|完善)/.test(q)) return 'change';
    if (/^(?:补充资料|补充背景|补充上下文|给你.{0,3}资料|供.{0,3}参考)[：:，,\s]/.test(q)) return 'context';
    if (/[?？]|怎么|如何|哪个|哪一|哪里|哪儿|哪些|何时|多少|能否|是不是|是否|问|说明一下|解释|说说|确认一下|原因|进展|进度|到哪|了吗|吗$|依据是什么|结果如何|最终结果|看.{0,4}(?:结果|交付)|结果呢|结果怎么样|交付了什么|交付情况|产物呢/.test(q)) return 'ask';
    return 'context';
  }
  function answerTask(t,q,person,anchor,ref) {
    const workerFiles=person?taskThread(t,person).filter(turn=>turn.file).map(turn=>({...turn.file,kind:'file'})):[];
    const materials=[...(store.taskMaterials[t.id] || []),...workerFiles];
    if (!anchor && (/附件|资料.{0,8}(?:内容|哪些|什么)|(?:上传|附上).{0,12}(?:文件|资料)|文件里/.test(q) || materials.some(m=>q.includes(m.name)))) {
      const named=materials.filter(m=>q.includes(m.name));
      const items=named.length?named:materials;
      const lines=items.map(m=>{
        if (m.kind==='file') return '《'+m.name+'》'+(m.excerpt?'的内容摘录：“'+m.excerpt+'”':'已随任务保存，可从委托资料下载原文件。');
        const r=resourceById(m.id);
        return '「'+m.name+'」'+(store.resourceAccess[m.id]?accessLabel(m.id)+'，已停止读取。':r?'的授权范围是 '+r.scope+'。':'当前无法读取。');
      });
      if (lines.length) return {answer:lines.join('\n'),record:t.id};
    }
    const facts=deliveryFacts(t),sources=usedSources(t,person);
    let picked=anchor || ref || (['review','done'].includes(t.state) && t.asset && t.ver?{id:t.asset,ver:t.ver}:null);
    const idQuestion=/重试|任务编号|执行编号|任务标识/.test(q);
    if (!picked) picked=(idQuestion && sources.find(s=>s.id==='fields-doc')) || sources[0];
    const a=picked && asset(picked.id),v=a?.versions.find(item=>item.id===picked.ver);
    const cite=v?{id:a.id,ver:v.id,section:v.section}:null;
    if (/进展|进度|做到哪|进行到哪|到哪一步|卡在|下一步|在做什么|完成了吗|做完了|谁在|状态如何/.test(q) && !anchor) {
      const rows=planSteps(t);
      if (person) {
        const assignment=assignmentFor(t,person);
        return {answer:person+' · '+assignment.label+'。'+assignment.detail,execution:{id:t.id,person}};
      }
      const step=taskStep(t,rows);
      const performer=step?.[1]!=='我' && step?.[1] || person || taskPeople(t)[0];
      const latest=runFor(t).events.filter(e=>e.person===performer).at(-1);
      const detail=step?'「'+step[0]+'」由'+step[1]+'负责。':'';
      return {answer:detail+taskSummary(t)+(latest && t.state==='running'?' 最近记录为“'+latest.label+'”。':''),
        ...(performer?{execution:{id:t.id,person:performer,step:step?rows.indexOf(step):latest?.step}}:{})};
    }
    if (/交付了什么|交付物|什么结果|结果如何|结果是什么|最终结果|最后交付|看.{0,4}(?:结果|交付)|结果呢|结果怎么样|交付情况|产物呢/.test(q)) {
      if (['review','done'].includes(t.state)) return {answer:(t.state==='done'?'已验收。':'候选稿已提交，等待验收。')+facts.summary,cite:t.asset && t.ver?{id:t.asset,ver:t.ver}:null,record:t.id};
      return {answer:'当前'+statuses[t.state][0]+'，尚未提交本轮交付。'+taskSummary(t),record:t.id};
    }
    if (/格式|偏好|记忆|写作要求/.test(q)) {
      const formats=taskContext(t).prefs.map(m=>m.text),once=formatUses()[t.id];
      if (once) formats.push(once.quote);
      return {answer:formats.length?'这项任务采用的要求是「'+formats.join('」「')+'」。':'这项任务没有单独约定格式。'};
    }
    if (/验收标准|核对标准/.test(q)) return {answer:facts.criterion,cite,record:t.id};
    if (/依据|验证|检查记录|凭什么/.test(q)) {
      const accepted=store.receipts[t.id]?.ver || t.ver;
      if (v && a.id===t.asset && t.state==='done' && v.id!==accepted)
        return {answer:v.name+' 的变更说明为“'+v.change+'”。这项任务最终验收的是 '+accepted.toUpperCase()+'。',cite,record:t.id};
      return {answer:facts.check+' '+facts.proof,cite,record:t.id};
    }
    if ((a?.id==='fields-doc' || a?.id==='plan') && /最多|几次|多少次|超时|阈值/.test(q))
      return {answer:/超时|阈值/.test(facts.open)?facts.open:'这个版本记录了执行标识，具体的重试上限和超时阈值还需要运行环境确认。',cite};
    if ((a?.id==='fields-doc' || a?.id==='plan') && /举例|举(?:一)?个例子|举个样例/.test(q))
      return {answer:'假设任务 T-18 第一次执行 R-01 失败，重试 R-02 成功。两条回调的任务编号都是 T-18，执行编号和结果分别记录。',cite};
    if (idQuestion && (a?.id==='fields-doc' || (a?.id==='plan' && /重试|编号/.test(v.para)))) {
      return {answer:'任务编号把同一个目标、历次尝试和最终验收串在一起。重试仍是同一项委托，所以沿用任务编号。每次尝试另有执行编号，能分别查到哪次失败、哪次成功。',cite,decision:'identity'};
    }
    if (/遗留|风险|待确认|未决/.test(q)) return {answer:facts.open,cite};
    if (v) return {answer:'《'+a.title+'》'+v.name+' 的「'+v.section+'」记录了'+(anchor?.quote?'这段内容：“'+anchor.quote+'”':'以下内容：“'+v.para+'”')+'。'+(t.state==='done' && (!t.asset || (t.asset===a.id && (store.receipts[t.id]?.ver || t.ver)===v.id))?'本任务的验收记录是“'+facts.summary+'”。':''),cite};
    if (['done','review'].includes(t.state)) return {answer:facts.summary+' '+facts.proof};
    return {answer:taskSummary(t)+' 本次需要达成的目标是“'+t.goal+'”。'};
  }
  function addWorkerTurn(t,person,turn) {
    const threads=store.threads[t.id] ||= {},key=threadKey(person);
    if (!Object.hasOwn(threads,key)) Object.defineProperty(threads,key,{value:[],enumerable:true,configurable:true,writable:true});
    threads[key].push(turn);
  }
  function postTaskTurn(t,q,person=null,anchor=null,ref=null,file=null) {
    if (!q || t.state==='cancelled' || (person && !taskPeople(t).includes(person))) return null;
    const history=person?taskThread(t,person):(store.taskTalk[t.id] || []);
    const previous=history.at(-1);
    if (!anchor) {
      const named=namedDelivery(q);
      if (named?.task===t.id) anchor={id:named.id,ver:named.ver,section:named.section};
    }
    if (!anchor && previous?.anchor && (!['review','done'].includes(t.state) || t.ver===previous.anchor.ver) && /这段|这条|这个原因|刚才|写进|加到|补进/.test(q)) anchor=previous.anchor;
    const kind=talkIntent(q);
    const detail=kind==='change' && previous?.kind==='ask' && /这(?:条|个|段|点)|上述|刚才|你说的|这个原因/.test(q)?previous.answer:null;
    const turn={q,kind,at:nextStamp(),...(file?{file}:{}),...(t.state==='done'?{afterAcceptance:true}:{}),...(anchor?{anchor}:{}),...(ref?{ref}:{})};
    const lead=person || taskStep(t)?.[1], owner=taskPeople(t).includes(lead)?lead:taskPeople(t)[0];
    if (kind==='ack') turn.answer=t.state==='review'?'好的，候选稿仍在这里等你验收。':'好的。';
    else if (kind==='ask') {
      Object.assign(turn,answerTask(t,q,person,anchor,ref));
      if (t.state==='done') {
        const worker=person && members(t).find(m=>m.name===person);
        const available=worker && usable(workerId(worker.id),t.resourceP);
        turn.by=person && available?person:person?'Cimi One · 依据工作记录代答':'Cimi One';
      }
    }
    else if (t.state==='done') {
      if (kind==='change') {
        const rev=revisionFor(t,q,anchor,detail);
        turn.child=rev.id;
        const ver=anchor?.ver || store.receipts[t.id]?.ver || t.ver;
        turn.answer=(rev.created?'已创建关联修订任务':'已把要求加入正在办理的修订任务')+(ver?'，以 '+ver.toUpperCase()+' 为依据':'')+'。新稿会单独交给你验收。';
        turn.by='Cimi One';
        const target=task(rev.id);
        (store.taskTalk[target.id] ||= []).push({q,at:turn.at,anchor:anchor || undefined,ref:ref || undefined,by:'Cimi One',answer:'这条要求来自原任务「'+t.title+'」，已加入本轮修订。'});
      } else turn.answer='这条补充已保存在验收后的对话中。';
    } else {
      const returned=t.state==='review' && kind==='change';
      if (returned) returnForChanges(t,q,detail);
      else {
        (store.workerNotes[t.id] ||= []).push({kind:kind==='change'?'我的修改意见':'任务补充资料',text:q,...(detail?{detail}:{})});
        addEvent(t.p,'补充要求',owner?owner+'已收到补充，将在本次交付中核对。':'已保留要求，等待分派。','task',t.id);
      }
      turn.by=owner || 'Cimi One';
      turn.answer=returned?'已收到，我会按这条要求修订当前候选稿，再交给你验收。':t.state==='review'?'已将这条资料和本轮候选稿一同记录，你可以继续验收或提出修改要求。':owner?'已收到'+(ref?'《'+asset(ref.id).title+'》'+ref.ver.toUpperCase()+'和你的说明':'这条补充')+'。我会在本任务的'+(owner===taskStep(t)?.[1]?'「'+taskStep(t)[0]+'」步骤中':'下一次交付前')+'核对。':'已记入任务，分派时会带给负责的 Worker。';
      if (owner && (returned || ['running','paused','environment','resource','pending'].includes(t.state))) {
        const run=runFor(task(t.id),true);
        run.inputs.push({q,person:owner,ref,file,turnAt:turn.at});
        if (task(t.id).state==='running' && !run.nextAt) run.nextAt=Date.now()+stepInterval;
      }
      if (!person && owner) addWorkerTurn(t,owner,{...turn,viaTask:true});
    }
    if (person) addWorkerTurn(t,person,turn);
    else (store.taskTalk[t.id] ||= []).push(turn);
    return turn;
  }
  function rememberMain(m) {
    store.messages.push(m);

  }
  function sendFromMain(t,q,materials=[]) {
    const issue=materialIssue(materials,t.resourceP ?? t.p);
    if (issue) {materialError=issue;render();return false;}
    if (t.state==='cancelled') return false;
    if (materials.length) {
      const merged=new Map((store.taskMaterials[t.id] || []).map(m=>[m.id,m]));
      for (const m of materials) merged.set(m.id,m);
      store.taskMaterials[t.id]=[...merged.values()];
    }
    if (materials===materialDraft) materialDraft=[];
    materialPicker=false;materialError='';
    return sendToTask(t,q,null,null,null,null,true);
  }
  function sendToTask(t,q,person=null,anchor=null,ref=null,file=null,fromMain=false) {
    const turn=postTaskTurn(t,q,person,anchor,ref,file);
    if (!turn) return false;
    talkDrafts.delete(talkDraftKey(t,person,anchor));
    if (fromMain) {
      rememberMain({q,taskId:t.id,turnAt:turn.at});
      chatDraft='';route=mainConversationRoute(t.id);
    }
    render();save();focusTalk();
    const feed=root.querySelector('.execution-feed');if(feed) feed.scrollTop=feed.scrollHeight;
    announce('任务对话已更新');
    return true;
  }
  function applyDecision(action,t,note='') {
    if (action==='accept' && t.state==='review' && !conflictsWithBaseline(t)) {
      if (route.screen==='asset' && route.ver && route.ver!==t.ver) return;
      const facts=deliveryFacts(t), a=t.asset && asset(t.asset);
      const raw=store.tasks.find(item=>item.id===t.id);
      if (t.document && !currentVersion(a) && t.document.p!==t.p) {
        if (raw?.document && !store.runDocs[t.id]) raw.document.p=t.p;
        else store.runDocs[t.id]={...t.document,p:t.p};
      }
      const at=addEvent(t.p,'验收通过',a?'已验收《'+a.title+'》':'已验收「'+t.title+'」的结果',a?'asset':'task',a?a.id:t.id,t.ver);
      store.receipts[t.id]={...facts,at,p:t.p,ver:t.ver || ''};store.changes[t.id]='done';
      learnCallbackWorker(t,at);
    } else if (action==='return' && t.state==='review') {
      returnForChanges(t,note);
    } else if (action==='grant' && t.state==='access') {
      store.changes[t.id]='running';
      (store.workerNotes[t.id] ||= []).push({kind:'本次已授权',text:'仅允许本任务读取 Cimi One 项目的评审记录。'});
      addEvent(t.p,'授权通过','允许本次任务读取评审记录','task',t.id);
    } else if (action==='deny' && t.state==='access') {
      store.changes[t.id]='blocked';
      (store.workerNotes[t.id] ||= []).push({kind:'访问未获准',text:'发起人拒绝了本次评审记录的读取申请。'});
      addEvent(t.p,'授权未获准','评审材料需选择替代来源','task',t.id);
    } else if (action==='alternate' && t.state==='blocked') {
      store.changes[t.id]='running';
      (store.workerNotes[t.id] ||= []).push({kind:'已指定替代来源',text:'仅使用已授权的产品蓝图核对评审材料。'});
      addEvent(t.p,'任务恢复','评审材料改用已授权的产品蓝图','task',t.id);
    } else if (action==='clarify' && t.state==='clarify' && note) {
      store.changes[t.id]='running';
      (store.workerNotes[t.id] ||= []).push({kind:'我补充的评审听众',text:note});
      addEvent(t.p,'已补充说明','已明确周五评审材料的读者','task',t.id);
    } else if (action==='choose' && t.state==='choose' && t.options.includes(note)) {
      store.changes[t.id]='running';
      (store.workerNotes[t.id] ||= []).push({kind:'我确认的演示起点',text:note});
      const id='choice-'+t.id, title='评审演示'+note;
      const at=addEvent(t.p,'确认决策',title,'decision',id,'',t.refs);
      store.decisions.unshift({id,p:t.p,title,date:at.slice(5,10).replace('-','.'),why:'发起人在编排演示顺序的任务中确认了本次评审的起点。',scope:'本次周五产品评审',quote:note,task:t.id});
    } else if (action==='resubmit' && t.state==='running') {
      submitResult(t);
    } else if (action==='recheck' && conflictsWithBaseline(t)) {
      submitResult(t,true);
    } else {
      const transitions={
        start:['pending','running','启动任务','已启动，正在准备本次执行。'],
        pause:['running','paused','暂停任务','已暂停，保留当前资料与阶段结果。'],
        resume:['paused','running','恢复执行','已从上个保留步骤继续执行。'],
        'retry-task':['failed','running','重新执行','已从保留的附件索引继续核对来源。']
      };
      if (action==='cancel-task' && !['done','cancelled'].includes(t.state)) {
        store.changes[t.id]='cancelled';addEvent(t.p,'取消任务','已停止剩余步骤并保留已有记录','task',t.id);
      } else {
        const change=transitions[action];
        if (!change || t.state!==change[0]) return;
        if (action==='start') prepareContext(t);
        store.changes[t.id]=change[1];addEvent(t.p,change[2],action==='retry-task' && t.run?'按该期原定日期范围重新读取项目记录。':change[3],'task',t.id);
      }
    }
    const clean={...route};delete clean.form;
    if (clean.screen==='task') {
      const updated=task(t.id);
      clean.tab=['done','review'].includes(updated.state)?'delivery':updated.state==='cancelled'?'records':'progress';
      if (clean.person && !inWorkbench(clean)) clean.tab='progress';
    }
    navigate(clean,'replace');announce('任务状态已更新');
  }
  function confirmRule(id) {
    const k = derivedRules().find(item => item.id===id);
    if (!k || !pendingRules(k.p).some(item=>item.id===id)) return;
    store.confirmed.push(id);
    addEvent(k.p,'知识收录','收录'+k.title,'knowledge',id);
    openFolders.set('topic:'+k.p+':'+kTopic(k),true);openFolders.set('library:'+k.p,true);
    navigate(kRoute({...k,issue:'current'},true),'replace');announce('项目知识已收录');
  }
  function selectedText() {
    const p=content.querySelector('[data-passage]'),selection=root.ownerDocument.getSelection();
    if (!p || !selection?.rangeCount || selection.isCollapsed || !p.contains(selection.anchorNode) || !p.contains(selection.focusNode)) return '';
    return selection.toString().trim().slice(0,180);
  }
  root.addEventListener('pointerdown',e=>{
    selectedPassage=e.target.closest('[data-act="ask-passage"]')?selectedText():null;
  });
  root.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn || !root.contains(btn)) return;
    if (btn.dataset.go) {
      const dest = JSON.parse(btn.dataset.go);
      let mode = 'push';
      if (route.screen===dest.screen && (btn.getAttribute('role')==='tab' || (route.screen==='task' && route.id===dest.id) || (route.screen==='asset' && route.id===dest.id) || (route.screen==='project' && route.p===dest.p && route.tab===dest.tab) || (route.screen==='memory' && route.tab==='knowledge' && dest.tab==='knowledge'))) mode='replace';
      if (dest.entry && dest.p) {
        const chosen=knowledge(dest.p).find(k=>k.id===dest.entry);
        if (chosen) {openFolders.set('topic:'+chosen.p+':'+kTopic(chosen),true);openFolders.set('library:'+chosen.p,true);}
      }
      const tabId=btn.getAttribute('role')==='tab'?btn.id:null;
      if (inWorkbench() && inWorkbench(dest) && dest.screen==='task') {
        if (tabId) dest.side=route.side;
        else if (dest.person) dest.side='center';
        else if (!dest.side) dest.side='details';
        if (!tabId && (route.id!==dest.id || route.person!==dest.person)) mode='push';
      }
      navigate(dest,mode);
      if (dest.eventAt && dest.screen==='project' && dest.tab==='timeline') content.querySelector('.located-event')?.focus();
      if (dest.focusId) [...content.querySelectorAll('[data-focus-id]')].find(el=>el.dataset.focusId===dest.focusId)?.focus();
      if (dest.messageId) [...content.querySelectorAll('[data-message-id]')].find(el=>el.dataset.messageId===dest.messageId)?.focus();
      if (dest.section==='attention') content.querySelector('#cw-attention-heading')?.focus();
      if (dest.locate) content.querySelector('[data-search-hit]')?.scrollIntoView({block:'nearest',inline:'nearest'});
      if (tabId) root.querySelector('#'+tabId)?.focus({preventScroll:true});
      else if (dest.person) {drawerFocus=btn.dataset.go;focusRoute();}
      else if (dest.focusTalk) focusTalk();
      else if (inWorkbench() && dest.screen==='task') {
        const title=content.querySelector('#cw-desk-inspector h1');
        if (title) {title.tabIndex=-1;title.focus({preventScroll:true});}
      }
      return;
    }
    const {act:action,value} = btn.dataset;
    if (!action) return;
    if (action==='local-submit') {completeForm(btn.form);return}
    if (['toggle-resource','revoke-resource-form','grant-resource-form','revoke-resource','grant-resource'].includes(action)) {
      if (route.screen!=='agents' || route.tab!=='resources' || route.entry!==value || !resourceById(value)) return;
      const current=store.resourceAccess[value],dest={...route};delete dest.form;
      if (action==='revoke-resource-form' || action==='grant-resource-form') {
        navigate({...dest,form:action==='revoke-resource-form'?'revoke-access':'grant-access'},'replace');return;
      }
      const affected=affectedResourceTasks(value);
      if (action==='revoke-resource' && route.form==='revoke-access') store.resourceAccess[value]='revoked';
      else if (action==='grant-resource' && route.form==='grant-access' && current==='revoked') delete store.resourceAccess[value];
      else if (action==='toggle-resource' && current!=='revoked') {
        if (current==='disabled') delete store.resourceAccess[value];else store.resourceAccess[value]='disabled';
      } else return;
      recordResourceChanges(affected,resourceById(value),store.resourceAccess[value]?'已暂停访问':'已恢复访问');
      navigate(dest,'replace');announce('资源授权已更新');return;
    }
    if (action==='choose-decision-project') {
      const msg=store.messages.flatMap(m=>m.parts || [m]).find(m=>m.id===btn.dataset.message);
      if (msg?.pendingDecision && project(value) && (!msg.projectOptions?.length || msg.projectOptions.includes(value))) {
        recordChatDecision(msg,project(value));render();save();announce(msg.text);
      }
      return;
    }
    if (action==='finish-focus') {
      const focus=store.focusItems.find(f=>f.id===value);
      if (focus && !focus.done) {focus.done=true;render();save();announce('已完成这项重点');}
      return;
    }
    if (action==='open-materials' || action==='close-materials') {
      materialPicker=action==='open-materials';materialError='';delete route.picker;render();save();
      (materialPicker?root.querySelector('[data-main-files]'):root.querySelector('[data-act="open-materials"]'))?.focus({preventScroll:true});return;
    }
    if (action==='remove-material') {
      const m=materialDraft.find(m=>m.id===value);
      materialDraft=materialDraft.filter(m=>m.id!==value);materialError='';
      if (m?.kind==='file') files.remove(m.id).catch(()=>{});
      render();save();return;
    }
    if (action==='download-material') {
      files.get(value).then(file=>{
        if (!file) throw new Error();
        const url=URL.createObjectURL(file),a=document.createElement('a');
        a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();
        setTimeout(()=>URL.revokeObjectURL(url),60000);
      }).catch(()=>announce('当前浏览器中没有这份文件，请重新添加。'));return;
    }
    if (integrated() && ['desk-worker','desk-view','desk-status'].includes(action)) {
      const key={'desk-worker':'boardWorker','desk-view':'boardView','desk-status':'boardStatus'}[action];
      navigate(deskQueueDestination({[key]:value}),'replace');
      const area=action==='desk-worker'?content.querySelector('#cw-session-index'):content.querySelector('#cw-desk-inspector');
      if (action==='desk-worker' && compactWorkbench.matches) content.querySelector('.desk-mobile-nav [data-value="details"]')?.focus({preventScroll:true});
      else [...area.querySelectorAll('[data-act]')].find(el=>el.dataset.act===action && el.dataset.value===value)?.focus({preventScroll:true});
      return;
    }
    if (action==='desk-pane') {navigate({...route,side:value},'replace');content.querySelector('[data-act="desk-pane"][aria-pressed="true"]')?.focus({preventScroll:true});return;}
    if (action==='desk-board') {
      const oldId=route.id;
      const fullBoard=!integrated() && designId()==='focus';
      navigate(integrated()?deskQueueDestination():fullBoard?landingDesk():{screen:'home',side:'details'},'replace');
      const previous=[...content.querySelectorAll(fullBoard?'.triage-ticket-title':'.board-title')].find(el=>JSON.parse(el.dataset.go).id===oldId);
      (previous || content.querySelector(fullBoard?'.layout-focus-home button':'.integrated-board button,.board button'))?.focus({preventScroll:true});return;
    }
    if (action==='open-picker') {
      materialPicker=false;taskPickerQuery='';navigate({...route,picker:true},'replace');
      content.querySelector('#cw-reference-query')?.focus();return;
    }
    if (action==='close-picker') {const dest={...route,picker:false};navigate(dest,'replace');content.querySelector('[data-act="open-picker"]')?.focus();return;}
    if (action==='quote-task' && task(value)) {navigate({...mainConversationRoute(value),chosen:null,picker:false},'replace');focusTalk();return;}
    if (action==='prepare-work') {navigate({screen:'home',form:'setup'},'replace');return;}
    if (action==='compare-version') {navigate({...route,compare:!route.compare},'replace');return;}
    if (action==='design-dock' && ['queue','workers'].includes(value)) {
      root.dataset.dock=value;render();
      root.querySelector('[data-act="design-dock"][aria-pressed="true"]')?.focus({preventScroll:true});return;
    }
    if (action==='worker-feed') {
      const dest={...route,feed:value==='talk'?'talk':''};delete dest.step;delete dest.cycle;delete dest.eventAt;
      navigate(dest,'replace');
      root.querySelector('[data-act="worker-feed"][aria-pressed="true"]')?.focus({preventScroll:true});return;
    }
    if (action==='worker-close') {closeWorker();return;}
    if (action==='worker-expand') {navigate({...route,expanded:!route.expanded},'replace');focusRoute();return;}
    if (action==='advance-worker') {if(advanceWorker(task(value))){render();save();focusRoute();}return;}
    if (action==='remove-talk-file') {
      const key=btn.form?.querySelector('[data-talk-draft]')?.dataset.talkDraft;
      if (key && talkDrafts.has(key)) {delete talkDrafts.get(key).file;render();focusTalk();}return;
    }
    if (action==='focus-talk') {if (chatFor()) closeWorker();focusTalk();return;}
    if (action==='pin-task' && task(value)) {
      navigate({...mainConversationRoute(value),chosen:null,picker:false},'replace');focusTalk();return;
    }
    if (action==='release-talk') {
      navigate({...mainConversationRoute(null),picker:false},'replace');content.querySelector('#cw-chat')?.focus();return;
    }
    if (action==='resolve-task' && task(value)) {
      const pending=store.messages.findLast(m=>m.q===btn.dataset.question && m.choices?.includes(value));
      if (!pending) return;
      if (materialIssue(pending.materials || [],task(value).resourceP ?? task(value).p)) {announce('所选任务无法使用这些资料，请选择对应项目的任务。');return;}
      delete pending.choices;pending.text='已定位到「'+task(value).title+'」。';pending.dest=dt(value);pending.label='查看任务';
      sendFromMain(task(value),pending.q,pending.materials || []);return;
    }
    if (action==='ask-passage' && route.screen==='asset') {
      const a=asset(route.id),v=a?.versions.find(item=>item.id===value);
      if (!v) return;
      const quote=selectedPassage || selectedText() || v.para.slice(0,180);selectedPassage=null;
      navigate({...route,ver:v.id,talk:true,quote},'replace');focusTalk();return;
    }
    if (action==='close-passage') {const dest={...route};delete dest.talk;delete dest.quote;navigate(dest,'replace');content.querySelector('[data-act="ask-passage"]')?.focus({preventScroll:true});return;}
    if (action==='menu') {
      menuOpen=!menuOpen;root.querySelector('.side').classList.toggle('open',menuOpen);btn.setAttribute('aria-expanded',String(menuOpen));return;
    }
    if (action==='nav') {navigate(value==='home' && designId()?landingDesk():{screen:value},'root');return}
    if (action==='back') {goBack();return}
    if (action==='search') {
      if (route.screen!=='search') navigate({screen:'search',ctx:navKey(),projectFilter:sourceProject() || ''});
      content.querySelector('#cw-search')?.focus({preventScroll:true});return;
    }
    if (action==='lookup-within' || action==='lookup-all') {
      if (route.screen!=='search') return;
      const p=project(value),old=(route.query || '').trim();
      if (action==='lookup-within' && !p) return;
      const narrowed=p && p.name.toLowerCase().includes(old.toLowerCase())?'':old;
      navigate({...route,projectFilter:p?.id || '',query:narrowed});
      content.querySelector('#cw-search')?.focus({preventScroll:true});return;
    }
    if (action.startsWith('staff-')) {staffAction(action,value);return}
    if (action.startsWith('auto-')) {autoAction(action,value);return}
    if (action==='new-project') {navigate({...w('projects'),form:'project'},'replace');content.querySelector('[name=name]')?.focus({preventScroll:true});return}
    if (action==='affiliation') {
      const dest={...route};
      if (dest.form==='affiliation') delete dest.form;else dest.form='affiliation';
      navigate(dest,'replace');
      content.querySelector(dest.form==='affiliation'?'[name=primaryProject]':'[data-act=affiliation]')?.focus({preventScroll:true});return;
    }
    if (action==='close-form') {const dest={...route};delete dest.form;navigate(dest,'replace');return}
    if (action==='return-form') {navigate({...route,form:'return'},'replace');content.querySelector('[name=note]')?.focus({preventScroll:true});return}
    if (['accept','grant','deny','alternate','resubmit','start','pause','resume','retry-task','cancel-task','recheck'].includes(action)) {const t=task(value);if(t) applyDecision(action,t);return}
    if (action==='choose') {const t=task(route.id);if(t) applyDecision(action,t,value);return}
    if (action==='timeline-view') {
      navigate({...route,stream:value,eventAt:null},'replace');
      content.querySelector('[data-act="timeline-view"][aria-pressed="true"]')?.focus({preventScroll:true});return;
    }
    if (action==='task-view') {navigate({...route,view:value},'replace');return}
    if (action==='more-tasks') {navigate({...route,limit:(route.limit || 6)+6},'replace');return}
    if (action==='cancel-form') {navigate({...route,tab:'progress',form:'cancel'},'replace');content.querySelector('[data-act=cancel-task]')?.focus({preventScroll:true});return}
    if (action==='revision-form') {navigate({...route,tab:'delivery',form:'revision'},'replace');content.querySelector('textarea[name=note]')?.focus({preventScroll:true});return}
    if (['local-table','local-plain','project-table'].includes(action)) {
      const t=task(value);if (!t || t.id!==route.id || !['running','pending','review'].includes(t.state)) return;
      const m=suggestionFor(t),once=formatUses()[t.id];
      if (m && action!=='local-plain') {chooseFormat(t,m.id,action==='project-table'?'project':'once');return}
      if (action==='project-table' && t.p) confirmFormat(t.p,'以后这个项目的方案和字段对照都用表格。',t,true,!once);
      else noteLocalFormat(t,action==='local-plain'?'这次用文字说明，不用表格。':'这次用表格，只用于当前任务。',action!=='local-plain');
      if (t.state==='review' && !(action==='project-table' && once)) applyDecision('return',t,'按刚确认的格式要求重新交付。');
      else {render();save();announce('格式要求已记录');}
      return;
    }
    if (action==='format-project' || action==='format-once' || action==='format-skip') {
      const t=task(route.id);if (t) chooseFormat(t,value,action.slice(7));return;
    }
    if (action==='pref-edit-form' || action==='pref-delete-form') {
      if (!preference(value)) return;
      navigate({...mr('personal',{entry:value}),form:action==='pref-edit-form'?'pref-edit':'pref-delete'},'replace');
      content.querySelector('textarea[name=text], [data-act=pref-delete]')?.focus({preventScroll:true});return;
    }
    if (action==='pref-switch' || action==='pref-delete') {
      const m=preference(value);
      if (!m || (action==='pref-delete' && route.form!=='pref-delete')) return;
      if (action==='pref-delete') store.prefEdits[m.id]={state:'deleted',at:nextStamp()};
      else updatePref(m.id,{state:m.state==='off'?'on':'off'});
      navigate(mr('personal',action==='pref-delete'?{}:{entry:m.id}),'replace');
      announce(action==='pref-delete'?'记忆已删除':'记忆状态已更新');return;
    }
    if (action==='edit-knowledge') {
      const p=route.screen==='project'?route.p:(route.entry==='old-success'?'h':(projects().find(x=>baseKnowledge(x.id).some(k=>k.id===value))?.id));
      const base=baseKnowledge(p).find(k=>k.id===value);
      if (!base) return;
      const current=editions(base).at(-1);
      navigate({...kRoute(current,true),form:'knowledge-edit'},'replace');content.querySelector('textarea[name=body]')?.focus({preventScroll:true});return;
    }
    if (action==='keep-knowledge' && !store.disputes.callback) {
      const k=editions(articles.find(x=>x.id==='callback')).at(-1);
      store.disputes.callback='kept';
      addEvent('h','知识核实','已核实回调与任务验收的适用范围','knowledge','callback',String(k.revision));
      navigate(kRoute(k,true),'replace');announce('已沿用当前规则，旧演示说明归入历史记录');return;
    }
    if (action==='summary-by') {
      navigate(w('overview',value==='all'?{}:{summaryBy:value}));
      content.querySelector('[data-act="summary-by"][aria-pressed="true"]')?.focus({preventScroll:true});return;
    }
    if (action==='requests') {navigate({...route,allRequests:!route.allRequests},'replace');content.querySelector('[data-act=requests]')?.focus({preventScroll:true});return}
    if (action==='edit-step') {navigate({...route,form:'focus-step'},'replace');content.querySelector('[name=step]')?.focus({preventScroll:true});return}
    if (action==='confirm-rule') {confirmRule(value);return}
    if (action==='prompt') {sendChat(value);return}
    if (action==='toggle-own') {
      store.toggles.personalDone=!store.toggles.personalDone;
      justFinishedOwn=store.toggles.personalDone;
      addEvent('o','本人事项',justFinishedOwn?'已完成评审讲稿':'继续准备评审讲稿','focus','friday');
      render();save();announce(justFinishedOwn?'讲稿已完成':'讲稿已恢复');return;
    }
    if (action==='toggle') {
      store.toggles[value]=!store.toggles[value];render();save();announce('状态已更新');
    }
  });
  function completeForm(form) {
    if (!form || !form.reportValidity()) return;
    const values=new FormData(form), kind=form.dataset.form;
    const error=msg=>{const element=form.querySelector('[role=alert]');if(element) element.textContent=msg};
    if (kind==='chat') {if(!sendChat(String(values.get('chat')||''))) error(materialError || '请先输入消息。');return}
    if (kind==='team-draft' && route.screen==='agents' && route.form==='team-edit') {
      const d=store.teamDrafts[route.entry],name=String(values.get('name') || '').trim(),duty=String(values.get('duty') || '').trim(),method=String(values.get('method') || '').trim();
      if (!d || !name || !duty || !method) {error('请填写草稿名称、职责和工作方法。');return;}
      Object.assign(d,{name:name.slice(0,48),duty:duty.slice(0,240),method:method.slice(0,600)});
      const prev=trail.at(-1);
      if (prev?.form==='team-draft' && prev.entry===route.entry) goBack();
      else navigate(agentRoute('workers',route.entry,{form:'team-draft'}),'replace');
      announce('团队草稿已保存');return;
    }
    if (kind==='asset-knowledge') {collectAssetKnowledge(form,values,error);return;}
    if (kind==='work-resource') {saveWorkResource(values,error);return}
    if (kind==='device-add' && route.form==='device-add') {
      const title=String(values.get('name') || '').trim();
      if (!title || devices().some(d=>d.title.toLowerCase()===title.toLowerCase())) {error('请填写未被使用的设备名称。');return}
      const d={id:'device-'+(store.addedDevices.length+1),title,online:true,tools:[],last:nextStamp()};
      store.addedDevices.push(d);navigate(agentRoute('devices',d.id),'replace');announce('示例设备已连接');return;
    }
    if (kind==='personnel') {savePersonnel(form,values,error);return}
    if (kind==='watch-rule' || kind==='schedule-rule') {saveAutoForm(kind,form,values,error);return}
    if (kind==='focus-step') {
      const step=String(values.get('step')||'').trim().slice(0,80);
      if (!step) {error('请填写下一步要做的事。');return}
      if (store.nextStep!==step) {store.nextStep=step;addEvent('o','本人进展','讲稿下一步 · '+step,'focus','friday')}
      const dest={...route};delete dest.form;navigate(dest,'replace');announce('下一步已保存');return;
    }
    if (kind==='project') {
      const name=String(values.get('name')||'').trim(), goal=String(values.get('goal')||'').trim();
      if (!name || !goal) {error('请填写项目名称和目标。');return}
      if (projects().some(p=>p.name.toLocaleLowerCase()===name.toLocaleLowerCase())) {error('已经有同名项目。');return}
      const p=createProject(name.slice(0,36),goal.slice(0,110));route=w('projects');navigate(pr(p.id));announce('项目已创建');return;
    }
    if (kind==='pref-edit') {
      const m=preference(form.dataset.id),text=String(values.get('text') || '').trim(),scope=String(values.get('scope')),type=String(values.get('use'));
      if (!m || !text || (scope!=='all' && !project(scope)) || !Object.hasOwn(useTypes,type)) {error('请填写记忆及有效的适用范围。');return}
      const change={text:text.slice(0,120),scope,type,state:m.state==='off'?'off':'on'};
      if (m.state==='pending') change.confirmation={quote:'我确认「'+change.text+'」适用于'+scopeName(scope)+'。',at:nextStamp()};
      updatePref(m.id,change);navigate(mr('personal',{entry:m.id}),'replace');announce('记忆已保存，后续相关任务将按新范围准备');return;
    }
    if (kind==='knowledge-edit') {
      const base=baseKnowledge(form.dataset.p).find(k=>k.id===form.dataset.id);
      if (!base) return;
      const old=editions(base).at(-1),title=String(values.get('title') || '').trim(),body=String(values.get('body') || '').trim(),use=String(values.get('use') || '').trim();
      const inactive=values.get('valid')==='invalid';
      if (!title || !body || !use) {error('请填写标题、内容和适用范围。');return}
      if (old.title!==title || old.body!==body || old.use!==use || !!old.inactive!==inactive) {
        const edits=store.knowledgeEdits[base.id] ||= [];
        const at=addEvent(base.p,inactive?'知识停用':'知识更正',(inactive?'已标记失效 · ':'更正 · ')+title,'knowledge',base.id,String(edits.length+1));
        edits.push({title:title.slice(0,65),body:body.slice(0,360),use:use.slice(0,180),inactive,at});
        if (base.id==='callback') store.disputes.callback='corrected';
      }
      navigate(kRoute(editions(base).at(-1),true),'replace');announce('知识说明已保存');return;
    }
    if (kind==='affiliation') {
      const t=task(form.dataset.task), p=String(values.get('primaryProject') || '');
      if (!t || (p && !project(p))) {error('请选择已有项目。');return}
      updateAffiliation(t,p,values.getAll('refs'));return;
    }
    if (kind==='task-talk') {
      const t=task(form.dataset.task),person=form.dataset.person || null,q=String(values.get('note') || '').trim().slice(0,220);
      if (!q || !t) {error('请填写消息。');return;}
      const a=asset(String(values.get('ref') || '')),v=a?.p===t.resourceP && currentVersion(a);
      const anchor=passageContext(t),draft=talkDrafts.get(talkDraftKey(t,person,anchor));
      sendToTask(t,q,person,anchor,v?{id:a.id,ver:v.id}:null,draft?.file || null);return;
    }
    const note=String(values.get('note')||'').trim().slice(0,180),t=task(form.dataset.task || route.id);
    if (!note || !t) {error('请写下具体要求。');return}
    if (kind==='revision') {newRevision(t,note);return}
    if (kind==='return') {applyDecision('return',t,note);return}
    if (kind==='clarify') {applyDecision('clarify',t,note);return}
  }
  root.addEventListener('submit',e => {
    e.preventDefault();completeForm(e.target);
  });
  root.addEventListener('input',e => {
    if (e.target.dataset.talkDraft) {
      const key=e.target.dataset.talkDraft;
      talkDrafts.set(key,{...talkDrafts.get(key),text:e.target.value});
    }
    if (e.target.id==='cw-reference-query') {
      taskPickerQuery=e.target.value;
      root.querySelector('#cw-reference-results').innerHTML=taskPickerRows(taskPickerQuery);
    }
    if (e.target.id==='cw-task-query') {
      route={...route,term:e.target.value,limit:6};
      const matches=taskSelection(route.screen==='project'?route.p:null);
      root.querySelector('#cw-task-count').textContent=matches.length+' 项';
      root.querySelector('#cw-task-results').innerHTML=taskListResults(matches);
    }
    if (e.target.id==='cw-library-search') {
      const fixed=route.screen==='project'?project(route.p):null;
      route={...route,kTerm:e.target.value};delete route.entry;delete route.form;
      const notices=root.querySelector('#cw-library-notices');
      notices.hidden=!!route.kTerm;
      root.querySelector('#cw-library-results').innerHTML=libraryResult(fixed);refreshIcons();
    }
    if (e.target.id==='cw-chat') {
      chatDraft=e.target.value;
      if (materialError && !filesLoading) {
        materialError='';const error=e.target.form?.querySelector('[role="alert"]');if (error) error.textContent='';
      }
      if (inWorkbench()) {try {sessionStorage.setItem(draftKey('draft'),chatDraft);} catch {}}
    }
    if (e.target.id==='cw-search') {
      route={...route,query:e.target.value};
      root.querySelector('#cw-matches').innerHTML=searchMatches(route.query);
    }
  });
  root.addEventListener('change',async e => {
    const type=e.target.dataset.change;
    if (type==='summary-scope') {
      navigate(w('overview',{summaryBy:route.summaryBy,summaryId:e.target.value}));
      content.querySelector('[data-change="summary-scope"]')?.focus({preventScroll:true});return;
    }
    if (type==='desk-task' && integrated() && personalTasks().some(t=>t.id===e.target.value)) {
      navigate(deskTaskDest(e.target.value));content.querySelector('[data-change=desk-task]')?.focus({preventScroll:true});return;
    }
    if (e.target.dataset.material) {
      const r=resourceById(e.target.dataset.material);if (!r) return;
      materialDraft=materialDraft.filter(m=>m.id!==r.id);
      if (e.target.checked && canAttach(r)) materialDraft.push({kind:'resource',id:r.id,name:r.title});
      materialError='';render();save();return;
    }
    if (e.target.hasAttribute('data-main-files')) {
      const chosen=Array.from(e.target.files || []);if (!chosen.length) return;
      const targetScope=draftScope;
      filesLoading++;materialError='';render();
      for (const f of chosen) {
        try {
          const item=await files.add(f);
          if (targetScope===draftScope) materialDraft.push(item);
          else sessionStorage.setItem(draftKey('materials',targetScope),JSON.stringify([...savedMaterials(targetScope),item]));
        } catch {materialError='无法在本浏览器保存「'+f.name+'」，请重新选择文件。';}
      }
      filesLoading--;render();save();return;
    }
    if (e.target.name==='localFile' && e.target.form?.dataset.form==='task-talk') {
      const f=e.target.files?.[0],key=e.target.form.querySelector('[data-talk-draft]').dataset.talkDraft;
      if (f) {
        const file={name:f.name.slice(0,150),size:f.size};
        talkDrafts.set(key,{...talkDrafts.get(key),file});
        try {file.excerpt=(await f.slice(0,2400).text()).replaceAll('\u0000','').trim().slice(0,600);} catch {}
        if (root.querySelector('#cw-worker-input')?.dataset.talkDraft===key) {render();focusTalk();}
      }
      return;
    }
    if (e.target.name==='ref' && e.target.form?.dataset.form==='task-talk') {
      const key=e.target.form.querySelector('[data-talk-draft]').dataset.talkDraft;
      talkDrafts.set(key,{...talkDrafts.get(key),ref:e.target.value});return;
    }
    if (type==='lookup-scope') {
      navigate({...route,projectFilter:project(e.target.value)?.id || ''},'replace');
      content.querySelector('[data-change="lookup-scope"]')?.focus({preventScroll:true});return;
    }
    if (type==='resource-project') {navigate({...route,projectFilter:e.target.value},'replace');content.querySelector('[data-change=resource-project]')?.focus({preventScroll:true});return;}
    if (type==='resource-kind') {
      const group=e.target.form.querySelector('[data-device-field]'),select=group.querySelector('select'),local=e.target.value==='本地目录';
      group.hidden=!local;select.disabled=!local;select.required=local;return;
    }
    if (type==='knowledge-state' && Object.hasOwn(kLabels,e.target.value)) {
      const dest={...route,kState:e.target.value};delete dest.entry;delete dest.form;navigate(dest,'replace');
      content.querySelector('[data-change=knowledge-state]')?.focus({preventScroll:true});return;
    }
    if (type==='task-filter' || type==='project-filter') {
      const field=type==='task-filter'?'filter':'projectFilter';
      navigate({...route,[field]:e.target.value,limit:6},'replace');
      content.querySelector('[data-change="'+type+'"]')?.focus({preventScroll:true});
    }
    if (type==='task-attention') {navigate({...route,filter:route.filter==='attention'?'all':route.filter,onlyMine:e.target.checked,limit:6},'replace');content.querySelector('[data-change=task-attention]')?.focus({preventScroll:true});return}
    if (type==='priority' && task(route.id)) {store.priorities[route.id]=e.target.value;save();announce('优先级已更新');return}
    if (e.target.name==='primaryProject') {
      for (const box of e.target.form.querySelectorAll('input[name=refs]')) {
        const isPrimary=box.value===e.target.value;
        box.disabled=isPrimary;box.closest('label').hidden=isPrimary;
      }
    }
    if (['cw-search','cw-chat','cw-task-query','cw-library-search'].includes(e.target.id)) save();
  });
  root.addEventListener('toggle',e => {
    if (e.target.matches('details[data-folder]')) openFolders.set(e.target.dataset.folder,e.target.open);
  },true);
  root.addEventListener('keydown',e => {
    if (e.key==='Escape' && materialPicker) {e.preventDefault();root.querySelector('[data-act="close-materials"]')?.click();return;}
    if (e.key==='Escape' && route.picker) {e.preventDefault();content.querySelector('[data-act="close-picker"]')?.click();return;}
    if (e.key==='Escape' && chatFor()) {e.preventDefault();closeWorker();return;}
    if (e.key==='Escape' && inWorkbench() && route.screen==='task') {e.preventDefault();content.querySelector('[data-act="desk-board"]')?.click();return;}
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k') {e.preventDefault();root.querySelector('[data-act="search"]')?.click();return;}
    if (e.key==='Enter' && !e.isComposing && e.target.form && (e.target.matches('input') || (e.target.matches('textarea') && (e.ctrlKey || e.metaKey)))) {
      e.preventDefault();completeForm(e.target.form);return;
    }
    const tab=e.target.closest('[role=tab]');
    if (!tab || !['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
    e.preventDefault();
    const peers=Array.from(tab.parentElement.querySelectorAll('[role=tab]'));
    const i=peers.indexOf(tab), n=peers.length;
    const next=e.key==='Home'?0:e.key==='End'?n-1:(i+(e.key==='ArrowRight'?1:n-1))%n;
    peers[next].click();
  });
  let lastIntegrated=integrated();
  document.addEventListener('cimi-layout-change',()=>{
    const changed=lastIntegrated!==integrated();
    lastIntegrated=integrated();
    if (changed && (inWorkbench() || (route.screen==='work' && (!route.tab || route.tab==='overview')))) {
      const edit=content.querySelector('[data-form="focus-step"] input[name=step]')?.value;
      if (!lastIntegrated && route.screen==='home' && chatDraft.trim()) {route={...route,desk:'chat'};writeRoute(route);}
      render();
      if (edit!==undefined) {const field=content.querySelector('[data-form="focus-step"] input[name=step]');if (field) field.value=edit;}
      return;
    }
    if (inWorkbench()) {
      if (route.screen==='home' && chatDraft.trim() && benchMode(null,null)==='overview') {
        route={...route,desk:'chat'};writeRoute(route);
      }
      syncBenchLayout();
    }
    const overview=content.querySelector('[data-project-layout]'),brief=content.querySelector('[data-task-layout]');
    if (overview) overview.innerHTML=projectLayout(project(route.p),designId());
    if (brief) brief.innerHTML=taskLayout(task(route.id),designId());
    const views=content.querySelector('[data-layout-task-views]');
    if (views) {
      views.innerHTML=taskViewSwitch();
      content.querySelector('#cw-task-results').innerHTML=taskListResults(taskSelection(route.screen==='project'?route.p:null));
    }
  });
  compactWorkbench?.addEventListener('change',()=>{if (inWorkbench()) render();});
  window.addEventListener('popstate',()=>{
    const dest=currentRoute();switchComposer(dest);route=dest;menuOpen=false;render();focusRoute();
  });
  window.addEventListener('storage',event=>{
    if (event.key!==storageKey || !event.newValue || event.newValue===storedData) return;
    const data=readWorkspace(storageKey);
    if (data) {store=Object.assign(fresh(),data);storedData=event.newValue;paintLive();}
  });
  readComposer(composerScope(route));
  render();
  const initialChat=chatFor();
  if (initialChat) {activateWorker(initialChat.t,initialChat.person);focusRoute();}
  scheduleSimulation();
}
