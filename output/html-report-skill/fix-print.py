from pathlib import Path
root=Path(r"D:\cc\cimi-super-agent\output\html-report-skill\build-html-report")
p=root/"assets/base.css"
s=p.read_text(encoding="utf-8").replace("@media(max-width:","@media screen and (max-width:").replace("@media(min-width:","@media screen and (min-width:")
s+='\n@media print{body{overflow:visible!important}.report-section{left:auto!important;right:auto!important;top:auto!important;bottom:auto!important}}\n'
p.write_text(s,encoding="utf-8")
p=root/"scripts/check_browser.cjs"
s=p.read_text(encoding="utf-8")
s=s.replace("const printed=await page.locator", "const printOverflow=mode==='deck'?await page.locator('.report-section').evaluateAll(es=>es.filter(e=>{const r=e.getBoundingClientRect();return r.left < -1 || r.right > innerWidth+1;}).map(e=>e.id)):[];\n const printed=await page.locator")
s=s.replace("printedSections:printed,passed:","printedSections:printed,printOverflow,passed:")
s=s.replace("!errors.length&&!requests.length&&notesOpened", "!printOverflow.length&&!errors.length&&!requests.length&&notesOpened")
s=s.replace("issues:results.flatMap(r=>r.issues),printedSections:printed", "issues:results.flatMap(r=>r.issues),printOverflow,printedSections:printed")
p.write_text(s,encoding="utf-8")
print("Print positioning fixed at source; print overflow added to browser QA")

