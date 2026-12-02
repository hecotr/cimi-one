const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('C:/Users/hector.he/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const out='D:/cc/cimi-super-agent/output/briefing-reference-review';
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL('C:/Users/hector.he/Downloads/汇报用-Cimi状态/authz-atlas/index.html').href,{waitUntil:'domcontentloaded'});
 await page.waitForTimeout(1800);
 await page.screenshot({path:path.join(out,'atlas-cover.png')});
 const sections=await page.locator('section.chapter').evaluateAll(es=>es.map(e=>({id:e.id,title:e.dataset.title,h:e.offsetHeight})));
 const shots={tour:'atlas-system.png',labch:'atlas-lab.png',derivech:'atlas-permission-matrix.png',defensech:'atlas-defense.png',choices:'atlas-choices.png'};
 for (const [id,name] of Object.entries(shots)) {await page.locator('#'+id).scrollIntoViewIfNeeded();await page.evaluate(id=>window.scrollTo(0,document.getElementById(id).offsetTop),id); await page.waitForTimeout(250);await page.screenshot({path:path.join(out,name)});}
 const controls=await page.locator('#labch button,#labch input,#derivech button,#defensech button').evaluateAll(es=>es.slice(0,100).map(e=>({tag:e.tagName,text:e.textContent.trim().slice(0,70),title:e.title,type:e.type,cls:e.className,aria:e.getAttribute('aria-label')})));
 await page.setViewportSize({width:390,height:844}); await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(300);await page.screenshot({path:path.join(out,'atlas-mobile.png')});
 const mobile=await page.evaluate(()=>({viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth}));
 await page.setViewportSize({width:1440,height:1000});
 await page.goto(pathToFileURL(path.join(out,'colleague-native-demo.html')).href,{waitUntil:'domcontentloaded'});await page.waitForTimeout(500);await page.screenshot({path:path.join(out,'colleague-cover.png')});
 const colleague=await page.locator('button,select,.slide').evaluateAll(es=>es.map(e=>({tag:e.tagName,id:e.id,cls:e.className,text:e.textContent.trim().slice(0,100)})).filter(x=>x.tag==='BUTTON'||x.tag==='SELECT'||String(x.cls).split(' ').includes('slide')));
 fs.writeFileSync(path.join(out,'inspection.json'),JSON.stringify({sections,controls,errors,mobile,colleague},null,2));
 console.log(JSON.stringify({sections,errors,mobile,colleague},null,2));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
