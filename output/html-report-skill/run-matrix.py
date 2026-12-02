from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess, os, json
root=Path(r"D:\cc\cimi-super-agent\output\html-report-skill")
node=r"C:\Users\hector.he\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
edge=r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
env=os.environ.copy()
env["CODEX_PRIMARY_RUNTIME_NODE_MODULES"]=r"C:\Users\hector.he\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules"
reports=sorted((root/"demo").glob("*/report-*.html"))
def run(p):
    dest=root/"qa"/(p.parent.name+"-"+p.stem.removeprefix("report-"))
    result=subprocess.run([node,str(root/"build-html-report/scripts/check_browser.cjs"),"--html",str(p),"--out",str(dest),"--browser",edge],env=env,capture_output=True,text=True,encoding="utf-8")
    item={"report":str(p.relative_to(root)),"code":result.returncode,"output":result.stdout,"errors":result.stderr}
    print(json.dumps(item,ensure_ascii=False),flush=True)
    return item
with ThreadPoolExecutor(max_workers=3) as pool:
    results=list(pool.map(run,reports))
(root/"qa/matrix-results.json").write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding="utf-8")
raise SystemExit(1 if any(x["code"] for x in results) else 0)

