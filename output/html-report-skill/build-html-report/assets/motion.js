
(() => {
  'use strict';
  const settings=JSON.parse(document.getElementById('report-settings').textContent);
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  let manualOff=settings.motion==='none', lastId=null, direction=1;
  const running=new Set();
  const enabled=()=>!manualOff&&!media.matches&&!matchMedia('print').matches;
  const animate=(el,frames,options={})=>{
    if(!el||!enabled()||!el.animate)return;
    const animation=el.animate(frames,{duration:520,easing:'cubic-bezier(.2,.75,.2,1)',...options});
    running.add(animation); animation.finished.catch(()=>{}).finally(()=>running.delete(animation));return animation;
  };
  function cancelAll(){for(const a of running)a.cancel();running.clear();}
  function reveal(section, replay=false){
    if(!section)return;
    const content=section.querySelector('.section-content');
    if(document.body.classList.contains('presenting')||replay){
      cancelAll();
      const recipe=settings.motion||'lift';
      const frames=recipe==='wipe'?[{opacity:.35,clipPath:'inset(0 16% 0 0)'},{opacity:1,clipPath:'inset(0 0 0 0)'}]:
        recipe==='fade'?[{opacity:.3},{opacity:1}]:[{opacity:.2,transform:'translateY('+direction*22+'px)'},{opacity:1,transform:'translateY(0)'}];
      animate(content,frames,{duration:recipe==='wipe'?650:480});
    }
    section.querySelectorAll('[data-draw]').forEach(path=>{
      if(!path.getTotalLength)return;const length=path.getTotalLength();
      animate(path,[{strokeDasharray:length,strokeDashoffset:length},{strokeDasharray:length,strokeDashoffset:0}],{duration:850});
    });
  }
  const footer=document.querySelector('.report-footer');
  const group=document.createElement('span');group.className='motion-tools';
  const replay=document.createElement('button');replay.id='replay-motion';replay.type='button';replay.textContent='重播动效';
  const toggle=document.createElement('button');toggle.id='toggle-motion';toggle.type='button';
  group.append(replay,toggle);footer.insertBefore(group,document.getElementById('notes-button'));
  function sync(){toggle.textContent=enabled()?'动效：开':'动效：关';toggle.setAttribute('aria-pressed',String(enabled()));replay.disabled=!enabled();document.documentElement.dataset.motion=enabled()?'on':'off';}
  toggle.addEventListener('click',()=>{manualOff=!manualOff;cancelAll();sync();if(media.matches&&!manualOff)document.getElementById('announcer').textContent='系统设置要求减少动态效果，已保持静止。';});
  replay.addEventListener('click',()=>reveal(document.querySelector('.report-section.is-active'),true));
  media.addEventListener('change',()=>{cancelAll();sync();});
  document.addEventListener('report:section',e=>{
    const sections=[...document.querySelectorAll('.report-section')], section=document.getElementById(e.detail.id);
    if(e.detail.id===lastId)return;
    direction=sections.indexOf(section)>=sections.findIndex(s=>s.id===lastId)?1:-1;
    if(lastId!==null)reveal(section);lastId=e.detail.id;
  });
  lastId=document.querySelector('.report-section.is-active')?.id;
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      // Never animate the opening conclusion out of view or animate a hidden deck slide.
      if(!document.body.classList.contains('presenting'))animate(entry.target,[{opacity:.4,transform:'translateY(16px)'},{opacity:1,transform:'translateY(0)'}],{duration:600});
      observer.unobserve(entry.target);
    }
  },{threshold:.15});
  document.querySelectorAll('.report-section:not(:first-child) [data-reveal]').forEach(el=>observer.observe(el));
  document.querySelectorAll('[data-sequence]').forEach(root=>{
    const buttons=[...root.querySelectorAll('[data-step-to]')],panels=[...root.querySelectorAll('[data-step-panel]')];
    const live=document.createElement('span');live.className='sr-only';live.setAttribute('aria-live','polite');root.append(live);
    function select(key, motion=true){
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.stepTo===key)));
      panels.forEach(panel=>{panel.hidden=panel.dataset.stepPanel!==key;if(!panel.hidden&&motion)animate(panel,[{opacity:.15,transform:'translateX(14px)'},{opacity:1,transform:'translateX(0)'}],{duration:380});});
      const index=buttons.findIndex(b=>b.dataset.stepTo===key);root.style.setProperty('--step-index',index);root.style.setProperty('--step-progress',((index+1)/buttons.length*100)+'%');
      root.querySelectorAll('[data-map-node]').forEach(node=>{node.classList.toggle('is-focused',node.dataset.mapNode===key);node.classList.toggle('is-muted',node.dataset.mapNode!==key);});
      if(motion)live.textContent=buttons[index]?.textContent||'';
      root.dataset.activeStep=key;
      root.dispatchEvent(new CustomEvent('report:step',{detail:{key,index},bubbles:true}));
    }
    buttons.forEach(button=>button.addEventListener('click',()=>select(button.dataset.stepTo)));
    root.classList.add('sequence-ready');if(buttons.length)select(buttons[0].dataset.stepTo,false);
  });
  document.querySelectorAll('details.motion-detail,details.appendix').forEach(detail=>detail.addEventListener('toggle',()=>{if(detail.open)animate(detail.querySelector('div,section'),[{opacity:.2,transform:'translateY(-7px)'},{opacity:1,transform:'translateY(0)'}],{duration:300});}));
  window.addEventListener('beforeprint',cancelAll);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAll();});
  sync();
})();
