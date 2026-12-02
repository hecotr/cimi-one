from pathlib import Path
import shutil
root=Path(r"D:\cc\cimi-super-agent\output\html-report-skill")
p=root/"build-html-report/assets/base.css"
s=p.read_text(encoding="utf-8")
s+='\n@media print{body[data-style]{--surface:#fff;--ink:#111;--muted:#444;--accent:#234e44;--line:#bbb;--soft:#f1f3f1;color-scheme:light}}\n'
p.write_text(s,encoding="utf-8")
previews=root/"demo/previews"
previews.mkdir(exist_ok=True)
for mode,style in [("brief","paper"),("brief","forest"),("brief","editorial"),("deck","paper"),("deck","stage"),("report","editorial"),("report","minimal"),("atlas","blueprint")]:
    shutil.copy2(root/"qa"/(mode+"-"+style)/"1440-summary.png",previews/(mode+"-"+style+".png"))
print("Print palette refined; eight verified previews copied")

