#!/usr/bin/env python3
"""Build standalone reports from author-reviewed fragments. Python standard library only."""
import argparse
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
STYLES = {"paper":"纸面简报","forest":"商务清晰","editorial":"中文编辑","blueprint":"技术图谱","minimal":"极简数据","stage":"聚焦演讲"}
MODES = {"brief":"一页简报","deck":"逐页演示","report":"连续报告","atlas":"交互图谱"}
RESERVED = {"sources-title","report-settings","report-main","notes-dialog","sources-dialog","page-counter","previous","next","view-mode","notes-title","notes-content","notes-button","sources-button","fullscreen-button","print-button","announcer","progress-fill"}
ID = re.compile(r"^[A-Za-z][A-Za-z0-9_-]*$")
esc = lambda value: html.escape(str(value), quote=True)

class Fragment(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.headings = 0
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in {"html","head","body","script","style","link","iframe","object","embed","base"}:
            raise ValueError("Fragment contains forbidden document/execution tag: " + tag)
        if tag in {"h1","h2"}:
            self.headings += 1
        for key, value in attrs.items():
            if key.startswith("on"):
                raise ValueError("Use custom_js instead of inline event handlers")
            if key == "id":
                self.ids.append(value)
            if key in {"href","src","xlink:href","poster"} and value:
                if value.lower().startswith(("javascript:","vbscript:")):
                    raise ValueError("Executable URL in fragment")
                resource = key in {"src","poster","xlink:href"} or tag in {"image","use"}
                if resource and not value.startswith(("data:","#")):
                    raise ValueError("Embed report resources for offline use: " + value)
            if key == "srcset":
                raise ValueError("Use one embedded image instead of srcset")

def read_text(base, value):
    if not isinstance(value,str) or not value.strip():
        raise ValueError("Expected non-empty file path")
    path = (base / value).resolve()
    return path.read_text(encoding="utf-8-sig")

def css_is_offline(text):
    if re.search(r"@import\b", text, re.I):
        raise ValueError("CSS @import is not offline")
    for url in re.findall(r"url\(\s*[\"']?([^)'\"\s]+)", text, re.I):
        if not url.startswith(("data:","#")):
            raise ValueError("Embed CSS resource: " + url)

def settings_json(value):
    return json.dumps(value,ensure_ascii=False).replace("<","\\u003c").replace(">","\\u003e").replace("&","\\u0026")

def source_list(sources, ids=True):
    items=[]
    for source in sources:
        location=source.get("location","")
        date=source.get("as_of","未注明")
        link=""
        if source.get("url"):
            if not re.match(r"^https?://", source["url"]):
                raise ValueError("Source URL must use https/http")
            link=' · <a href="'+esc(source["url"])+'" target="_blank" rel="noopener noreferrer">查看原始来源</a>'
        anchor=' id="source-'+esc(source["id"])+'"' if ids else ''
        items.append('<li class="source-entry"'+anchor+'><strong>['+esc(source["id"])+'] '+esc(source["title"])+'</strong><small>'+esc(location)+' · 材料日期：'+esc(date)+'</small>'+link+'</li>')
    return '<ol>' + ''.join(items) + '</ol>'

def load_config(path):
    data=json.loads(path.read_text(encoding="utf-8-sig"))
    for key in ("title","mode","structure","styles","sections"):
        if key not in data:
            raise ValueError("Missing field: " + key)
    if not isinstance(data["title"],str) or not data["title"].strip():
        raise ValueError("title must be non-empty text")
    if data["mode"] not in MODES:
        raise ValueError("Unknown mode")
    if not isinstance(data["styles"],list) or not data["styles"] or len(set(data["styles"])) != len(data["styles"]):
        raise ValueError("styles must be a nonempty unique list")
    if any(s not in STYLES for s in data["styles"]):
        raise ValueError("Unknown style")
    if not isinstance(data["sections"],list) or not data["sections"]:
        raise ValueError("sections must be a nonempty list")
    sources=data.get("sources",[])
    source_ids=[]
    for source in sources:
        if not ID.fullmatch(source.get("id","")) or not source.get("title"):
            raise ValueError("Source needs valid id and title")
        source_ids.append(source["id"])
    if len(source_ids)!=len(set(source_ids)):
        raise ValueError("Duplicate source id")
    used=set(RESERVED)|{"source-"+s for s in source_ids}
    for section in data["sections"]:
        sid=section.get("id","")
        if not ID.fullmatch(sid) or sid in used:
            raise ValueError("Invalid, duplicate or reserved section id: " + sid)
        used.add(sid)
        if not isinstance(section.get("title"),str) or not section["title"].strip():
            raise ValueError("Section title is required")
        if not isinstance(section.get("notes",""),str):
            raise ValueError("notes must be plain text")
        if any(s not in source_ids for s in section.get("sources",[])):
            raise ValueError("Unknown source in section " + sid)
        section["_body"]=read_text(path.parent, section["file"])
        parser=Fragment()
        parser.feed(section["_body"])
        if not parser.headings:
            raise ValueError("Section needs a meaningful h1/h2: " + sid)
        for ident in parser.ids:
            if ident in used or not ID.fullmatch(ident):
                raise ValueError("Invalid/duplicate HTML id: " + str(ident))
            used.add(ident)
    if data.get("motion","lift") not in {"lift","fade","wipe","none"}:
        raise ValueError("motion must be lift, fade, wipe or none")
    css=(ROOT/"assets/base.css").read_text(encoding="utf-8") + "\n" + (ROOT/"assets/motion.css").read_text(encoding="utf-8")
    if data.get("custom_css"):
        css += "\n" + read_text(path.parent,data["custom_css"])
    css_is_offline(css)
    js=(ROOT/"assets/runtime.js").read_text(encoding="utf-8") + "\n" + (ROOT/"assets/motion.js").read_text(encoding="utf-8")
    if data.get("custom_js"):
        js += "\n" + read_text(path.parent,data["custom_js"])
    if "</style" in css.lower() or "</script" in js.lower():
        raise ValueError("Unexpected closing tag in author CSS/JS")
    data["_css"],data["_js"]=css,js
    return data

def build(data, style):
    total=len(data["sections"])
    nav=[]
    body=[]
    notes={}
    for i,s in enumerate(data["sections"]):
        nav.append('<a href="#'+esc(s["id"])+'">'+str(i+1).zfill(2)+' '+esc(s["title"])+'</a>')
        refs=''.join('<a href="#source-'+esc(sid)+'">['+esc(sid)+']</a>' for sid in s.get("sources",[]))
        chunk='<section class="report-section" id="'+esc(s["id"])+'" data-title="'+esc(s["title"])+'"><div class="section-meta"><span>'+esc(s["title"])+'</span><span>'+str(i+1).zfill(2)+' / '+str(total).zfill(2)+'</span></div><div class="section-content">'+s["_body"]+'</div><footer class="section-foot">'+esc(data.get("subtitle",""))+(' · 来源 '+refs if refs else '')+'</footer></section>'
        if data["mode"]=="brief" and i>0:
            chunk='<details class="appendix"><summary>'+str(i+1).zfill(2)+' · '+esc(s["title"])+'</summary>'+chunk+'</details>'
        body.append(chunk)
        notes[s["id"]]=s.get("notes","")
    config=settings_json({"mode":data["mode"],"style":style,"notes":notes,"motion":data.get("motion","lift")})
    print_css='@media print{@page{size:1440px 810px;margin:0}}' if data["mode"]=="deck" else ''
    return '''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="report-generator" content="build-html-report"><title>'''+esc(data["title"])+' · '+STYLES[style]+'''</title><style>'''+data["_css"]+'\n'+print_css+'''</style></head>
<body data-mode="'''+data["mode"]+'" data-style="'+style+'" class="'+('print-deck' if data["mode"]=="deck" else '')+'''">
<a class="sr-only" href="#report-main">跳到正文</a>
<header class="report-header"><div class="report-brand">'''+esc(data["title"])+'''<small>EXECUTIVE BRIEFING</small></div><nav class="chapter-nav" aria-label="汇报章节">'''+''.join(nav)+'''</nav><div class="header-controls"><button id="view-mode" type="button">逐页演示</button><button id="fullscreen-button" type="button">全屏</button></div></header>
<main class="report-main" id="report-main">'''+''.join(body)+'''<aside class="print-only print-sources"><h2>来源与材料时点</h2>'''+source_list(data.get("sources",[]),False)+'''</aside></main>
<footer class="report-footer"><span class="page-counter" id="page-counter"></span><span class="report-progress" aria-hidden="true"><span id="progress-fill"></span></span><span class="keyboard-hint">← → 章节 · Home / End</span><span class="spacer"></span><button id="notes-button" type="button">讲稿</button><button id="sources-button" type="button">来源</button><button id="print-button" type="button">打印</button><button id="previous" type="button" aria-label="上一章">←</button><button id="next" type="button" aria-label="下一章">→</button></footer>
<dialog class="dialog" id="notes-dialog" aria-labelledby="notes-title"><div class="dialog-head"><h2 id="notes-title">讲稿</h2><button type="button" data-close-dialog>关闭</button></div><div class="notes-text" id="notes-content"></div></dialog>
<dialog class="dialog" id="sources-dialog" aria-labelledby="sources-title"><div class="dialog-head"><h2 id="sources-title">来源与材料时点</h2><button type="button" data-close-dialog>关闭</button></div>'''+source_list(data.get("sources",[]))+'''</dialog>
<div class="sr-only" aria-live="polite" id="announcer"></div>
<script type="application/json" id="report-settings">'''+config+'''</script><script>'''+data["_js"]+'''</script></body></html>'''

def gallery(data):
    cards=[]
    for style in data["styles"]:
        url='report-'+style+'.html'
        cards.append('<article><div class="preview"><iframe title="'+STYLES[style]+'预览" src="'+url+'" loading="lazy" tabindex="-1"></iframe></div><h2>'+STYLES[style]+'</h2><a href="'+url+'">打开完整汇报 →</a></article>')
    return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(data["title"])+' · 版本对比</title><style>body{margin:0;background:#f3f4f0;color:#20302c;font:17px/1.7 "Microsoft YaHei",sans-serif}main{max-width:1400px;margin:auto;padding:48px 28px}h1{font-size:38px;line-height:1.3}p{max-width:68em}a{color:#195c4c}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));gap:22px;margin:32px 0}article{background:white;border:1px solid #cdd7d0;min-width:0;padding:20px}article h2{font-size:23px;margin-bottom:10px}.preview{height:260px;position:relative;overflow:hidden;background:#e7ece9}.preview iframe{width:1440px;height:1000px;transform:scale(.3);transform-origin:top left;border:0;pointer-events:none}.tag{font-size:13px;color:#5b6d66}@media(max-width:500px){main{padding:24px 16px}h1{font-size:30px}.preview{height:200px}.preview iframe{transform:scale(.22)}}</style></head><body><main><p class="tag">同一份事实底稿 · 独立 HTML · 可离线打开</p><h1>'+esc(data["title"])+'</h1><p>'+esc(data.get("recommendation",""))+'</p><p class="tag">展示：'+MODES[data["mode"]]+' · 结构：'+esc(data["structure"])+' · '+esc(data.get("subtitle",""))+'</p><section>'+''.join(cards)+'</section><p>缩略预览用于比较整体排版。点击“打开完整汇报”阅读、操作或打印；各 HTML 均自包含。</p></main></body></html>'

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("config",type=Path)
    ap.add_argument("--out",required=True,type=Path)
    ap.add_argument("--overwrite",action="store_true")
    args=ap.parse_args()
    try:
        data=load_config(args.config.resolve())
        outputs={"report-"+style+".html":build(data,style) for style in data["styles"]}
        outputs["index.html"]=gallery(data)
        for name in outputs:
            if (args.out/name).exists() and not args.overwrite:
                raise ValueError("Refusing to overwrite "+str(args.out/name)+"; pass --overwrite for intentional regeneration")
        args.out.mkdir(parents=True,exist_ok=True)
        for name,text in outputs.items():
            (args.out/name).write_text(text,encoding="utf-8")
        print(json.dumps({"files":[str(args.out/name) for name in outputs],"mode":data["mode"],"sections":len(data["sections"]),"styles":data["styles"]},ensure_ascii=False))
    except (ValueError,OSError,KeyError,TypeError) as e:
        print("ERROR: "+str(e),file=sys.stderr)
        return 1
    return 0
if __name__=="__main__":
    sys.exit(main())
