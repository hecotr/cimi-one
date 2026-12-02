#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
function args(){const a={};for(let i=2;i<process.argv.length;i+=2){if(!['--html','--out','--browser'].includes(process.argv[i])||!process.argv[i+1])throw Error('Usage: node check_browser.cjs --html FILE --out DIR [--browser EDGE_OR_CHROME]');a[process.argv[i].slice(2)]=path.resolve(process.argv[i+1]);}if(!a.html||!a.out)throw Error('--html and --out required');return a;}
function playwright(){for(const name of ['playwright','playwright-core']){for(const candidate of [name,process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES&&path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,name)].filter(Boolean)){try{return require(candidate);}catch(_){}}}throw Error('Existing Playwright unavailable. Set CODEX_PRIMARY_RUNTIME_NODE_MODULES. No dependencies are downloaded.');}
function geometry(){
 const issues=[];const root=document.documentElement;
 if(root.scrollWidth>innerWidth+2)issues.push({kind:'page-horizontal-overflow',width:root.scrollWidth,viewport:innerWidth});
 const visible=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0&&!e.closest('dialog:not([open])');};
 for(const section of document.querySelectorAll('.report-section')){
  if(!visible(section))continue;
  const r=section.getBoundingClientRect(),foot=section.querySelector('.section-foot').getBoundingClientRect();
  const walker=document.createTreeWalker(section.querySelector('.section-content'),NodeFilter.SHOW_TEXT);
  let node;while(node=walker.nextNode()){
   const parent=node.parentElement;if(!node.textContent.trim()||!visible(parent)||parent.closest('svg,.sr-only'))continue;
   const range=document.createRange();range.selectNodeContents(node);
   for(const t of range.getClientRects()){
    if(!t.width||!t.height)continue;
    if(document.body.classList.contains('presenting')&&(t.left<r.left-2||t.right>r.right+2||t.top<r.top-2||t.bottom>r.bottom+2||t.bottom>foot.top+2))issues.push({kind:'slide-text-overflow',section:section.id,text:node.textContent.trim().slice(0,60)});
   }
  }
  for(const e of section.querySelectorAll('*')){if(!visible(e)||e.closest('svg'))continue;const s=getComputedStyle(e);if(['hidden','clip'].includes(s.overflowY)&&e.scrollHeight>e.clientHeight+3)issues.push({kind:'clipped-container',section:section.id,tag:e.tagName});}
 }
 return issues;
}
(async()=>{
 const a=args(),{chromium}=playwright();fs.mkdirSync(a.out,{recursive:true});
 const browser=await chromium.launch({headless:true,...(a.browser?{executablePath:a.browser}:{})});
 const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),errors=[],requests=[],results=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route(/^https?:\/\//,route=>{requests.push(route.request().url());return route.abort();});
 await page.goto(pathToFileURL(a.html).href,{waitUntil:'load'});await page.waitForTimeout(120);
 const mode=await page.locator('body').getAttribute('data-mode');
 const sections=await page.locator('.report-section').evaluateAll(es=>es.map(e=>e.id));
 for(const viewport of [{width:1440,height:1000},{width:1366,height:768},{width:390,height:844}]){
  await page.setViewportSize(viewport);
  if(mode==='deck'){
   const presenting=await page.locator('body').evaluate(e=>e.classList.contains('presenting'));
   if(presenting!==(viewport.width>=800))await page.locator('#view-mode').click();
  }
  for(let i=0;i<sections.length;i++){
   await page.locator('.chapter-nav a').nth(i).click();await page.waitForTimeout(180);
   const id=sections[i],issues=await page.evaluate(geometry);
   results.push({viewport,section:id,issues});
   await page.screenshot({path:path.join(a.out,viewport.width+'-'+id+'.png')});
  }
 }
 await page.locator('#notes-button').click();const notesOpened=await page.locator('#notes-dialog').evaluate(e=>e.open);await page.locator('#notes-dialog [data-close-dialog]').click();
 await page.locator('#sources-button').click();const sourcesOpened=await page.locator('#sources-dialog').evaluate(e=>e.open);await page.locator('#sources-dialog [data-close-dialog]').click();
 await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({media:'print'});
 await page.evaluate(()=>dispatchEvent(new Event('beforeprint')));
 const printOverflow=mode==='deck'?await page.locator('.report-section').evaluateAll(es=>es.filter(e=>{const r=e.getBoundingClientRect();return r.left < -1 || r.right > innerWidth+1;}).map(e=>e.id)):[];
 const printed=await page.locator('.report-section').evaluateAll(es=>es.filter(e=>e.getBoundingClientRect().height>0&&getComputedStyle(e).display!=='none').length);
 await page.pdf({path:path.join(a.out,'print.pdf'),preferCSSPageSize:true,printBackground:true});
 const result={html:a.html,mode,sections:sections.length,results,errors,networkRequests:requests,notesOpened,sourcesOpened,printedSections:printed,printOverflow,passed:!printOverflow.length&&!errors.length&&!requests.length&&notesOpened&&sourcesOpened&&printed===sections.length&&results.every(r=>!r.issues.length),scope:'Geometry, offline network requests, navigation, dialogs, print visibility. Visual and content review still required.'};
 fs.writeFileSync(path.join(a.out,'qa.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({passed:result.passed,mode,views:results.length,errors,networkRequests:requests.length,issues:results.flatMap(r=>r.issues),printOverflow,printedSections:printed},null,2));
 await browser.close();process.exitCode=result.passed?0:1;
})().catch(e=>{console.error(e.message);process.exitCode=2;});
