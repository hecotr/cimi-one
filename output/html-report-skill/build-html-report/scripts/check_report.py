#!/usr/bin/env python3
"""Inspect standalone report syntax invariants; does not verify factual accuracy or layout."""
from html.parser import HTMLParser
from pathlib import Path
import argparse
import json
import re
import sys

class Report(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids=[];self.anchors=[];self.resources=[];self.errors=[];self.sections=0;self.in_style=False;self.css=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if "id" in a:self.ids.append(a["id"])
        if tag=="style":self.in_style=True
        if "report-section" in a.get("class","").split():self.sections+=1
        for key in ("src","poster","xlink:href"):
            if a.get(key):self.resources.append(a[key])
        if tag=="link" and a.get("href"):self.resources.append(a["href"])
        if tag in ("image","use") and a.get("href"):self.resources.append(a["href"])
        if tag=="a" and a.get("href","").startswith("#"):self.anchors.append(a["href"][1:])
        if a.get("srcset"):self.errors.append("srcset needs manual offline verification")
    def handle_endtag(self,tag):
        if tag=="style":self.in_style=False
    def handle_data(self,text):
        if self.in_style:self.css.append(text)

def inspect(path):
    p=Report()
    p.feed(path.read_text(encoding="utf-8-sig"))
    for ident in set(p.ids):
        if p.ids.count(ident)>1:p.errors.append("Duplicate id: "+ident)
    for anchor in set(p.anchors):
        if anchor and anchor not in p.ids:p.errors.append("Missing anchor target: "+anchor)
    for resource in p.resources:
        if not resource.startswith(("data:","#")):p.errors.append("External/nonembedded resource: "+resource)
    css="\n".join(p.css)
    if re.search(r"@import\b",css,re.I):p.errors.append("CSS import dependency")
    for value in re.findall(r"url\(\s*[\"']?([^)'\"\s]+)",css,re.I):
        if not value.startswith(("data:","#")):p.errors.append("External CSS resource: "+value)
    if not p.sections:p.errors.append("No report sections")
    return {"file":str(path),"sections":p.sections,"errors":p.errors,"passed":not p.errors,"scope":"Static structure and resource references only; custom JavaScript network calls, factual accuracy and visual quality need separate review."}

if __name__=="__main__":
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument("html",type=Path,nargs="+");args=ap.parse_args()
    results=[inspect(path) for path in args.html]
    print(json.dumps(results,ensure_ascii=False,indent=2))
    sys.exit(1 if any(not r["passed"] for r in results) else 0)
