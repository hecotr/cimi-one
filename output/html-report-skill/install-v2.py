from pathlib import Path
import zipfile,hashlib,json,shutil,sys,subprocess
root=Path(r"D:\cc\cimi-super-agent\output\html-report-skill")
source=root/"build-html-report"
dest=Path(r"C:\Users\hector.he\.codex\skills\build-html-report")
# Recheck original installed files to avoid replacing edits made while this upgrade ran.
with zipfile.ZipFile(root/"build-html-report-v1-backup.zip") as old:
    baseline={}
    for name in old.namelist():
        parts=Path(name).parts
        if len(parts)>1 and not name.endswith("/"):
            relative=Path(*parts[1:]);baseline[relative]=old.read(name)
    for relative,content in baseline.items():
        p=dest/relative
        if not p.is_file() or p.read_bytes()!=content:
            raise SystemExit("Installed file changed since baseline: "+str(relative))
files=[p for p in source.rglob("*") if p.is_file() and "__pycache__" not in p.parts and p.suffix!=".pyc"]
for p in files:
    relative=p.relative_to(source);existing=dest/relative
    if existing.exists() and relative not in baseline and existing.read_bytes()!=p.read_bytes():
        raise SystemExit("Unexpected installed file collision: "+str(relative))
for p in files:
    target=dest/p.relative_to(source);target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,target)
for p in files:assert p.read_bytes()==(dest/p.relative_to(source)).read_bytes()
archive=root/"build-html-report.zip"
with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED) as z:
    for p in files:z.write(p,Path("build-html-report")/p.relative_to(source))
with zipfile.ZipFile(archive) as z:assert z.testzip() is None
qa=json.loads((root/"qa-v2/results.json").read_text())
refined=json.loads((root/"qa-v2/refined-results.json").read_text())
motion=json.loads((root/"qa-v2/motion-detail.json").read_text())
assert qa["passed"] and refined["passed"] and motion["passed"]
record={"version":2,"installed":str(dest),"archive":str(archive),"files":len(files),"templates":18,"styles":6,"modes":4,"example_sections":36,"gallery":str(root/"template-library/index.html"),"archive_bytes":archive.stat().st_size,"sha256":hashlib.sha256(archive.read_bytes()).hexdigest(),"qa":{"template_views":qa["views"],"refined_views":refined["views"],"motion_detail":motion["passed"]},"previous_package":str(root/"build-html-report-v1-backup.zip")}
(root/"delivery.json").write_text(json.dumps(record,ensure_ascii=False,indent=2),encoding="utf-8")
print(json.dumps(record,ensure_ascii=False,indent=2))
