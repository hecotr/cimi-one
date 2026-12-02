const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('C:/Users/hector.he/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const root='D:/cc/cimi-super-agent/output/html-report-skill';
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 const result={firstScreen:[],interaction:{},gallery:[],pdf:[]};const must=(x,t)=>{if(!x)throw Error(t)};
 for(const style of ['paper','forest','editorial']){
  await page.setViewportSize({width:1366,height:768});
  await page.goto(pathToFileURL(root+'/demo/brief/report-'+style+'.html').href);
  const bounds=await page.evaluate(()=>({bottom:document.querySelector('#summary .takeaway').getBoundingClientRect().bottom,footer:document.querySelector('.report-footer').getBoundingClientRect().top}));
  must(bounds.bottom<=bounds.footer,'Summary boundary falls below first screen: '+style);
  result.firstScreen.push({style,...bounds});
 }
 await page.goto(pathToFileURL(root+'/demo/atlas/report-blueprint.html').href);
 await page.locator('[data-route="extension"]').click();must((await page.locator('#route-title').innerText()).includes('减少首版'),'Route change not reflected');
 must((await page.locator('#route-cost').innerText()).includes('生命周期'),'Route cost not reflected');
 await page.locator('[data-route="wrapper"]').click();must((await page.locator('#route-status').innerText()).includes('较窄'),'Route status not reflected');
 result.interaction.routeSelection=true;
 await page.goto(pathToFileURL(root+'/demo/deck/report-paper.html').href);
 await page.locator('#next').click();must((await page.locator('.is-active').getAttribute('id'))==='task','Next failed');
 await page.locator('#previous').click();must((await page.locator('.is-active').getAttribute('id'))==='summary','Previous failed');
 await page.evaluate(()=>document.activeElement.blur());await page.keyboard.press('ArrowRight');must((await page.locator('.is-active').getAttribute('id'))==='task','Keyboard navigation failed');
 await page.locator('#view-mode').click();must(!(await page.locator('body').evaluate(e=>e.classList.contains('presenting'))),'Reading toggle failed');
 result.interaction.deckControls=true;
 await page.setViewportSize({width:1440,height:1000});
 await page.goto(pathToFileURL(root+'/demo/index.html').href);
 for(const [mode,count] of [['brief',3],['deck',2],['report',2],['atlas',1]]){await page.locator('nav [data-mode="'+mode+'"]').click();const n=await page.locator('.sample:visible').count();must(n===count,'Gallery mode mismatch');result.gallery.push({mode,count:n});}
 await page.locator('nav [data-mode="brief"]').click();await page.screenshot({path:root+'/qa/gallery-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:root+'/qa/gallery-mobile.png',fullPage:true});must(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth),'Gallery horizontal overflow');
 for(const mode of ['brief','deck','report','atlas']){
  const dir=root+'/demo/'+mode;
  for(const name of fs.readdirSync(dir).filter(n=>n.startsWith('report-')&&n.endsWith('.html'))){
   await page.emulateMedia({media:'screen'});await page.setViewportSize({width:1440,height:1000});
   await page.goto(pathToFileURL(path.join(dir,name)).href);await page.emulateMedia({media:'print'});
   await page.evaluate(()=>dispatchEvent(new Event('beforeprint')));
   const dest=root+'/qa/'+mode+'-'+name.replace('report-','').replace('.html','')+'/print.pdf';
   await page.pdf({path:dest,preferCSSPageSize:true,printBackground:true});
   result.pdf.push(dest);
  }
 }
 fs.writeFileSync(root+'/qa/final-functional.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});

