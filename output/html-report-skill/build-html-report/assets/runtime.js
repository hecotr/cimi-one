(() => {
  'use strict';
  const settings = JSON.parse(document.getElementById('report-settings').textContent);
  const sections = [...document.querySelectorAll('.report-section')];
  const links = [...document.querySelectorAll('.chapter-nav a')];
  const get = id => document.getElementById(id);
  let current = 0;
  let presenting = settings.mode === 'deck' && innerWidth >= 800;
  let printState = null;
  const notes = get('notes-dialog');
  const sources = get('sources-dialog');
  function active() {
    sections.forEach((s, i) => { s.classList.toggle('is-active', i === current); if (presenting && i !== current) s.setAttribute('aria-hidden','true'); else s.removeAttribute('aria-hidden'); });
    links.forEach((a, i) => { if (i === current) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    get('page-counter').textContent = (current + 1) + ' / ' + sections.length;
    get('progress-fill').style.width = ((current + 1) / sections.length * 100) + '%';
    get('previous').disabled = current === 0;
    get('next').disabled = current === sections.length - 1;
    get('notes-title').textContent = sections[current].dataset.title;
    get('notes-content').textContent = settings.notes[sections[current].id] || '此章节未添加讲稿。';
    document.dispatchEvent(new CustomEvent('report:section', {detail:{id:sections[current].id}}));
  }
  function scale() {
    if (!presenting) return;
    const r = get('report-main').getBoundingClientRect();
    document.documentElement.style.setProperty('--deck-scale', Math.min((r.width - 24)/1440,(r.height - 16)/810));
  }
  function go(index, scroll = true) {
    current = Math.max(0, Math.min(sections.length - 1, index));
    const section = sections[current];
    const details = section.closest('details');
    if (details) details.open = true;
    active();
    try { history.replaceState(null, '', '#' + section.id); } catch (_) {}
    if (scroll && !presenting) section.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
  }
  function setMode(value) {
    presenting = value;
    document.body.classList.toggle('presenting', presenting);
    get('view-mode').textContent = presenting ? '连续阅读' : '逐页演示';
    active(); scale();
    if (!presenting) sections[current].scrollIntoView({block:'start'});
  }
  links.forEach((a, i) => a.addEventListener('click', e => {e.preventDefault(); go(i);}));
  get('previous').addEventListener('click',()=>go(current-1));
  get('next').addEventListener('click',()=>go(current+1));
  get('view-mode').addEventListener('click',()=>setMode(!presenting));
  if (settings.mode !== 'deck') get('view-mode').hidden = true;
  get('notes-button').addEventListener('click',()=>{active();notes.showModal();});
  get('sources-button').addEventListener('click',()=>sources.showModal());
  document.querySelectorAll('[data-close-dialog]').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#source-"]');
    if (a) { e.preventDefault(); if (!sources.open) sources.showModal(); const target = get(a.getAttribute('href').slice(1)); if(target) target.scrollIntoView({block:'center'}); }
  });
  get('fullscreen-button').addEventListener('click',async()=>{
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch (_) {get('announcer').textContent='当前浏览器无法进入全屏。';}
  });
  get('print-button').addEventListener('click',()=>window.print());
  document.addEventListener('keydown',e=>{
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || e.target.closest('input,textarea,select,button,a,summary,[contenteditable="true"],[role="slider"],[data-report-interactive]')) return;
    let next=null;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') next=current+1;
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') next=current-1;
    if (e.key === 'Home') next=0;
    if (e.key === 'End') next=sections.length-1;
    if (next !== null) {e.preventDefault();go(next);}
  });
  let resizeFrame;
  window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(scale);});
  const observer=new IntersectionObserver(entries=>{
    if(presenting) return;
    const visible=entries.filter(x=>x.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio);
    if(visible.length){current=sections.indexOf(visible[0].target);active();}
  },{rootMargin:'-80px 0px -45% 0px',threshold:[0,.1,.4]});
  sections.forEach(s=>observer.observe(s));
  window.addEventListener('hashchange',()=>{const idx=sections.findIndex(s=>s.id===decodeURIComponent(location.hash.slice(1)));if(idx>=0)go(idx);});
  window.addEventListener('beforeprint',()=>{
    printState=[...document.querySelectorAll('details')].map(d=>[d,d.open]);
    printState.forEach(([d])=>d.open=true);
    sections.forEach(s=>s.removeAttribute('aria-hidden'));
  });
  window.addEventListener('afterprint',()=>{if(printState)printState.forEach(([d,open])=>d.open=open);active();});
  const idx=sections.findIndex(s=>s.id===decodeURIComponent(location.hash.slice(1)));
  if(idx>=0)current=idx;
  document.body.classList.add('js-ready');
  setMode(presenting);
  if(idx>=0)go(idx,false);
})();
