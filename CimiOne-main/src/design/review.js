import './review.css';

const designs = [
  {
    id: 'focus', letter: 'A', name: '任务看板', mode: '按状态处理',
    description: '首页横排待验收、执行中、需要介入三列，底部直接发委托。点任务后在右侧核对交付。',
    reference: 'Linear', source: 'https://linear.app/docs/board-layout',
    basis: '参考 Linear 按状态分列、从卡片查看详情的布局。'
  },
  {
    id: 'folio', letter: 'B', name: '项目书桌', mode: '按项目阅读',
    description: '先选项目，再从左页翻知识、右页找产物和演进。主对话在页边，可以边看边问。',
    reference: 'Craft', source: 'https://www.craft.do/organize',
    basis: '参考 Craft 用空间、文件夹和嵌套页面组织内容的方式。'
  },
  {
    id: 'studio', letter: 'C', name: 'Worker 调度台', mode: '按会话跟进',
    description: '左侧挑选会话，中间查看步骤，下方追踪执行记录。进入 Worker 后，任务详情在右侧。',
    reference: 'Zed', source: 'https://zed.dev/blog/parallel-agents',
    basis: '参考 Zed 将会话列表、当前执行现场和上下文分栏的布局。'
  }
];
const scenes = [
  {id:'home',name:'工作台',hash:'#/home'},
  {id:'tasks',name:'我的任务',hash:'#/work?tab=tasks'},
  {id:'project',name:'项目概况',hash:'#/project/h?tab=overview'},
  {id:'detail',name:'任务详情',hash:'#/task/retry?ctx=work&tab=delivery'},
  {id:'worker',name:'Worker 窗口',hash:'#/task/callbacks?ctx=home&tab=progress&person='+encodeURIComponent('架构研究员')}
];
const notes = {
  tasks: {
    focus:'所有任务按状态排成看板。可以筛选项目、搜索，或切回列表。',
    folio:'任务收拢到各自的项目下。在同一页对照 Cimi Harness 与 Cimi One 的工作。',
    studio:'任务按当前负责的 Worker 分组，便于追踪每位执行者的分工。'
  },
  project: {
    focus:'项目概况先呈现本项目的任务板，再查看进展、知识和演进。',
    folio:'左栏点目录，中栏直接读知识正文，当前进展和演进放在页边。',
    studio:'同一项目的执行会话集中在顶部，点阶段即可定位对应记录。'
  },
  detail: {
    focus:'中间核对交付，右栏列出其他待验收任务，可以直接切到下一项。',
    folio:'以任务和交付正文为主，相关项目与知识排在页边，读完可接着追问。',
    studio:'任务标题下显示执行步骤，右栏可以围绕这项任务继续对话。'
  },
  worker: {
    focus:'中间按时间查看执行、补充要求，右侧核对整项任务与交付。',
    folio:'执行记录与本次引用的资料并排，右侧仍可查看任务进展。',
    studio:'会话目录、当前 Worker 和任务详情三栏联动，可以直接切换执行现场。'
  }
};
const recognized = value => designs.some(d=>d.id===value);
const param = () => new URL(location.href).searchParams.get('design');
function sceneForLocation() {
  const [path,query]=location.hash.split('?'),params=new URLSearchParams(query);
  if (path.startsWith('#/project/')) return 'project';
  if (path.startsWith('#/task/')) return params.has('person')?'worker':'detail';
  return path==='#/work' && params.get('tab')==='tasks'?'tasks':'home';
}

export function startDesignReview() {
  let active=recognized(param())?param():'';
  let scene=sceneForLocation();
  let dialog=null;
  let trigger=null;

  function apply(id) {
    active=recognized(id)?id:'';
    const root=document.documentElement,theme=active || 'focus';
    const changed=root.dataset.design!==theme || root.hasAttribute('data-integrated')!==!active;
    root.dataset.design=theme;
    root.toggleAttribute('data-integrated',!active);
    if (changed) document.dispatchEvent(new Event('cimi-layout-change'));
  }
  function writeChoice() {
    const url=new URL(location.href);
    if (active) url.searchParams.set('design',active);
    else url.searchParams.delete('design');
    history.replaceState(history.state,'',url);
  }
  function renderCards() {
    const current=scenes.find(item=>item.id===scene);
    dialog.querySelector('.design-scenes').innerHTML=scenes.map(s=>
      '<button type="button" data-preview="'+s.id+'" aria-pressed="'+(scene===s.id)+'">'+s.name+'</button>').join('');
    dialog.querySelector('.design-candidates').innerHTML=designs.map(d=>{
      const chosen=d.id===active;
      const href=new URL(location.pathname,location.origin);
      href.searchParams.set('design',d.id);href.hash=current.hash;
      return '<article class="design-option" data-direction="'+d.id+'">'+
        '<div class="design-option-head"><span class="design-letter">'+d.letter+'</span><h2>'+d.name+'</h2></div>'+
        '<a class="design-shot" href="'+href.href+'" target="_blank" rel="noopener" aria-label="打开'+d.name+'的'+current.name+'示例（新窗口）"><img src="./design-review/'+d.id+'-'+scene+'.jpg?layout=2" width="1600" height="960" alt="'+d.name+'的'+current.name+'界面截图"><span>打开示例 ↗</span></a>'+
        '<div class="design-description"><h3>'+d.mode+'</h3><p>'+(notes[scene]?.[d.id] || d.description)+'</p></div>'+
        '<div class="design-basis"><p>'+d.basis+'</p><a href="'+d.source+'" target="_blank" rel="noopener noreferrer">'+d.reference+' 官方设计参考 ↗</a></div>'+
        '<button type="button" class="design-pick" data-pick="'+d.id+'" aria-label="切换为'+d.name+'">'+(chosen?'使用当前布局':'试用此布局')+'<span aria-hidden="true">→</span></button></article>';
    }).join('');
  }
  function open(button) {
    trigger=button;
    scene=sceneForLocation();
    if (!dialog) {
      dialog=document.createElement('dialog');
      dialog.className='design-review';dialog.setAttribute('aria-labelledby','cw-design-title');
      dialog.innerHTML='<div class="design-review-inner"><header class="design-review-top"><span class="design-wordmark"><i aria-hidden="true"></i>Cimi One</span>'+
        '<button type="button" data-dismiss-design aria-label="关闭设计对照">×</button></header>'+
        '<div class="design-intro"><div><h1 id="cw-design-title" tabindex="-1">比较三套布局</h1><p>切换场景，对照同一批任务在三种布局里的入口、内容顺序和操作位置。</p></div>'+
        '<div class="design-scenes" role="group" aria-label="比较画面"></div></div>'+
        '<div class="design-candidates"></div><footer class="design-review-footer"><button type="button" class="return-combined" data-use-workspace>使用整合版</button><span>点画面可打开独立示例。</span>'+
        '<a href="https://www.clevelandart.org/art/1933.220" target="_blank" rel="noopener noreferrer">手记封面 · 米友仁《云山图》，克利夫兰艺术博物馆开放馆藏 ↗</a></footer></div>';
      document.body.append(dialog);
      dialog.addEventListener('click',e=>{
        const button=e.target.closest('button');
        if (button?.hasAttribute('data-dismiss-design') || e.target===dialog) {dialog.close();return;}
        if (button?.hasAttribute('data-use-workspace')) {apply('');writeChoice();dialog.close();return;}
        if (button?.dataset.preview) {
          scene=button.dataset.preview;renderCards();dialog.querySelector('[data-preview="'+scene+'"]').focus();return;
        }
        if (recognized(button?.dataset.pick)) {apply(button.dataset.pick);writeChoice();dialog.close();}
      });
      dialog.addEventListener('close',()=>{
        if(param()==='compare') writeChoice();
        if(trigger?.isConnected) trigger.focus({preventScroll:true});
      });
    }
    renderCards();
    if(!dialog.open) dialog.showModal();
    dialog.querySelector('h1').focus({preventScroll:true});
  }
  apply(active);
  function prepareScenarioLink(e) {
    const scenario=e.target.closest('a[data-design-scenario],.scenarios a');
    if (!scenario) return;
    const url=new URL(scenario.href);
    if (active) url.searchParams.set('design',active);else url.searchParams.delete('design');
    scenario.href=url.href;
  }
  document.addEventListener('pointerdown',prepareScenarioLink);
  document.addEventListener('contextmenu',prepareScenarioLink);
  document.addEventListener('focusin',prepareScenarioLink);
  document.addEventListener('click',e=>{
    const launch=e.target.closest('[data-design-review]');
    if (launch) open(launch);
    else prepareScenarioLink(e);
  });
  window.addEventListener('popstate',()=>{
    const next=param();
    if(next==='compare') {open(null);return;}
    apply(next);
    if(dialog?.open) dialog.close();
  });
  if(param()==='compare') open(null);
}
