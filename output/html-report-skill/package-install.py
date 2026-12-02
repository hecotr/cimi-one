from pathlib import Path
import shutil, zipfile, hashlib, json
root=Path(r"D:\cc\cimi-super-agent\output\html-report-skill")
source=root/"build-html-report"
destination=Path(r"C:\Users\hector.he\.codex\skills\build-html-report")
if destination.exists():
    raise SystemExit("Refusing to replace existing skill: "+str(destination))
files=[p for p in source.rglob("*") if p.is_file() and "__pycache__" not in p.parts and p.suffix!=".pyc"]
assert files and (source/"SKILL.md").is_file()
destination.parent.mkdir(parents=True,exist_ok=True)
shutil.copytree(source,destination,ignore=shutil.ignore_patterns("__pycache__","*.pyc"))
for p in files:
    copied=destination/p.relative_to(source)
    assert hashlib.sha256(p.read_bytes()).digest()==hashlib.sha256(copied.read_bytes()).digest()
archive=root/"build-html-report.zip"
with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED) as z:
    for p in files:
        z.write(p,Path("build-html-report")/p.relative_to(source))
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
result={"installed":str(destination),"archive":str(archive),"files":len(files),"archive_bytes":archive.stat().st_size,"sha256":hashlib.sha256(archive.read_bytes()).hexdigest(),"gallery":str(root/"demo/index.html")}
(root/"delivery.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
print(json.dumps(result,ensure_ascii=False,indent=2))

