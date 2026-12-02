#!/usr/bin/env python3
"""Copy one real composition template into an editable report project."""
import argparse, json, shutil, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--template")
    ap.add_argument("--out",type=Path)
    ap.add_argument("--list",action="store_true")
    args=ap.parse_args()
    catalog=json.loads((ROOT/"assets/templates/catalog.json").read_text(encoding="utf-8"))
    if args.list:
        print(json.dumps(catalog,ensure_ascii=False,indent=2));return 0
    if not args.template or not args.out:ap.error("--template and --out are required unless --list")
    chosen=next((t for t in catalog["templates"] if t["id"]==args.template),None)
    if chosen is None:ap.error("Unknown template; use --list")
    dest=args.out.resolve()
    if dest.exists() and any(dest.iterdir()):ap.error("Output directory must be empty; existing reports are never replaced")
    source=ROOT/"assets/templates"/chosen["id"]
    dest.mkdir(parents=True,exist_ok=True)
    for item in source.rglob("*"):
        if item.is_file():
            target=dest/item.relative_to(source);target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(item,target)
    shutil.copy2(ROOT/"assets/templates/layouts.css",dest/"custom.css")
    plan={"template":chosen,"status":"template-example-needs-content-review","source_note":"Super Agent example is based on the 2026-11-09 design snapshot, not the user's future report facts.","authoring":"Replace example conclusions, evidence, boundary, sources and notes; add/remove sections according to the document. Preserve selected mode/structure/style unless user changes it."}
    (dest/"report-plan.json").write_text(json.dumps(plan,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps({"config":str(dest/"report.json"),"template":chosen["id"],"status":plan["status"]},ensure_ascii=False));return 0
if __name__=="__main__":sys.exit(main())
