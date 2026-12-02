const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('C:/Users/hector.he/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root='D:/cc/cimi-super-agent/output/html-report-skill/template-library',qa='D:/cc/cimi-super-agent/output/html-report-skill/qa-v2';
fs.mkdirSync(qa,{recursive:true});fs.mkdirSync(root+'/previews',{recursive:true});
const catalog=JSON.parse(fs.readFileSync(root+'/catalog-manifest.json','utf8')).templates.filter(t=>['forest-board','forest-journey','blueprint-sequence','stage-spotlight'].includes(t.id));
const geom=()=>{
 const issues=[],root=document.documentElement;
 if(root.scrollWidth>innerWidth+2)issues.push('page overflow '+root.scrollWidth);
 const foot=document.querySelector('.report-footer').getBoundingClientRect();
 for(const s of document.querySelectorAll('.report-section')){
  const r=s.getBoundingClientRect();if(!r.height)continue;
  if(document.body.classList.contains('presenting')){
   const f=s.querySelector('.section-foot').getBoundingClientRect();
   for(const el of s.querySelectorAll('.section-content h1,.section-content h2,.section-content h3,.section-content p,.section-content table,.section-content li,.section-content svg')){
    if(el.closest('[hidden]'))continue;
    const t=el.getBoundingClientRect();if(!t.height)continue;
    if(t.bottom>f.top+2||t.right>r.right+2||t.left<r.left-2)issues.push('deck overflow '+el.tagName+' '+el.textContent.slice(0,30));
   }
  }
  if(document.body.dataset.mode==='brief'&&s.id==='summary'&&innerWidth>900&&r.bottom>foot.top+2)issues.push('brief first-screen bottom '+r.bottom+' footer '+foot.top);
 }
 return [...new Set(issues)];
};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const results=[];
 for(const t of catalog){
  const errors=[],requests=[];const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\//,r=>{requests.push(r.request().url());return r.abort()});
  await page.goto(pathToFileURL(root+'/'+t.id+'/dist/report-'+t.style+'.html').href);await page.waitForTimeout(100);
  const views=[];
  for(const vp of [{width:1440,height:1000},{width:1366,height:768},{width:390,height:844}]){
   await page.setViewportSize(vp);
   if(t.mode==='deck'){
    const is=await page.locator('body').evaluate(e=>e.classList.contains('presenting'));
    if(is!==(vp.width>=800))await page.locator('#view-mode').click();
   }
   for(let i=0;i<2;i++){
    await page.locator('.chapter-nav a').nth(i).click();await page.waitForTimeout(80);
    views.push({viewport:vp.width,section:i,issues:await page.evaluate(geom)});
    if(vp.width===1440&&i===0)await page.screenshot({path:root+'/previews/'+t.id+'.png'});
    if(vp.width===390&&i===0)await page.screenshot({path:qa+'/'+t.id+'-mobile.png',fullPage:true});
   }
  }
  await page.setViewportSize({width:1440,height:1000});if(t.mode==='deck'&&!await page.locator('body').evaluate(e=>e.classList.contains('presenting')))await page.locator('#view-mode').click();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.locator('.chapter-nav a').first().click();await page.waitForTimeout(750);
  await page.locator('#replay-motion').click();
  const replayAnimations=await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length);
  await page.waitForTimeout(1000);
  await page.locator('.chapter-nav a').nth(1).click();await page.waitForTimeout(750);
  const groups=await page.locator('[data-sequence]').count();let interaction=true;
  if(groups){
   const group=page.locator('[data-sequence]').first(), buttons=group.locator('[data-step-to]');
   await buttons.last().click();await page.waitForTimeout(50);
   const key=await buttons.last().getAttribute('data-step-to');
   interaction=await group.getAttribute('data-active-step')===key&&await buttons.last().getAttribute('aria-pressed')==='true'&&await group.locator('[data-step-panel="'+key+'"]').isVisible();
  }
  await page.locator('#toggle-motion').click();const stopped=await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length===0);
  await page.emulateMedia({reducedMotion:'reduce'});const reduced=await page.locator('#replay-motion').isDisabled();
  await page.emulateMedia({media:'print'});await page.evaluate(()=>dispatchEvent(new Event('beforeprint')));
  const print=await page.evaluate(()=>({sections:[...document.querySelectorAll('.report-section')].filter(s=>s.getBoundingClientRect().height>0).length,hiddenPanels:[...document.querySelectorAll('[data-step-panel]')].filter(p=>getComputedStyle(p).display==='none').length,overflow:document.body.classList.contains('print-deck')?[...document.querySelectorAll('.report-section')].filter(e=>{const r=e.getBoundingClientRect();return r.left< -1||r.right>innerWidth+1}).length:0}));
  if(['paper-memo','forest-journey','blueprint-sequence','stage-horizon'].includes(t.id))await page.pdf({path:qa+'/'+t.id+'.pdf',preferCSSPageSize:true,printBackground:true});
  const result={id:t.id,views,errors,requests,replayAnimations,interaction,stopped,reduced,print};
  result.passed=views.every(v=>!v.issues.length)&&!errors.length&&!requests.length&&replayAnimations>0&&interaction&&stopped&&reduced&&print.sections===2&&print.hiddenPanels===0&&print.overflow===0;
  results.push(result);console.log(JSON.stringify({id:t.id,passed:result.passed,issues:views.filter(v=>v.issues.length),errors,replayAnimations,interaction,stopped,reduced,print}));
  await page.close();
 }
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 await page.goto(pathToFileURL(root+'/index.html').href);await page.locator('[data-filter="paper"]').click();
 const filterWorks=await page.locator('article:visible').count()===3;
 await page.locator('[data-demo]').first().click();const modalWorks=await page.locator('#demo').evaluate(e=>e.open);
 await page.locator('#close-demo').click();await page.locator('[data-filter="all"]').click();await page.screenshot({path:qa+'/gallery.png',fullPage:true});
 const report={templates:results,views:results.reduce((n,r)=>n+r.views.length,0),filterWorks,modalWorks,passed:results.every(r=>r.passed)&&filterWorks&&modalWorks};
 fs.writeFileSync(qa+'/refined-results.json',JSON.stringify(report,null,2));await browser.close();console.log(JSON.stringify({passed:report.passed,templates:results.length,views:report.views,filterWorks,modalWorks}));process.exitCode=report.passed?0:1;
})().catch(e=>{console.error(e);process.exitCode=2});
