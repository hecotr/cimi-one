from pathlib import Path
import json, subprocess, sys, re
root=Path(r"D:\cc\cimi-super-agent\output\html-report-skill")
skill=root/"build-html-report"
# Static validation of all delivered pages, and old author configs after the builder extension.
outputs=list((root/"template-library").glob("*/dist/report-*.html"))
for file in outputs:
    r=subprocess.run([sys.executable,str(skill/"scripts/check_report.py"),str(file)],capture_output=True,text=True,encoding="utf-8")
    if r.returncode:raise SystemExit(r.stdout+r.stderr)
for name in ["report.json","deck.json","report-long.json","atlas.json"]:
    r=subprocess.run([sys.executable,str(skill/"scripts/build_report.py"),str(skill/"assets/example"/name),"--out",str(root/"qa-v2/compatibility"/name.replace(".json",""))],capture_output=True,text=True,encoding="utf-8")
    if r.returncode:raise SystemExit(r.stderr)
dest=root/"qa-v2/scaffold-smoke"
before={str(p.relative_to(dest)):p.read_bytes() for p in dest.rglob("*") if p.is_file()}
r=subprocess.run([sys.executable,str(skill/"scripts/scaffold_report.py"),"--template","stage-thesis","--out",str(dest)],capture_output=True,text=True,encoding="utf-8")
assert r.returncode!=0 and "must be empty" in r.stderr
assert all((dest/p).read_bytes()==b for p,b in before.items())
missing=[]
for file in skill.rglob("*.md"):
    for target in re.findall(r'\]\(([^)]+)\)',file.read_text(encoding="utf-8")):
        if not target.startswith(("http:","https:","#")) and "<" not in target:
            if not (file.parent/target.split("#")[0]).exists():missing.append((str(file),target))
assert not missing,missing
print(json.dumps({"static_pages":len(outputs),"old_configs_built":4,"existing_draft_preserved":True,"markdown_links":"passed"},ensure_ascii=False))
