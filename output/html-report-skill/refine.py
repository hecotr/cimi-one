from pathlib import Path
import json
root=Path(r"D:\cc\cimi-super-agent\output\html-report-skill\build-html-report")
p=root/"assets/base.css"
css=p.read_text(encoding="utf-8").replace("scroll-margin-top:94px","scroll-margin-top:0")
rule='''
@media(min-width:901px){
[data-mode=brief] .report-main{max-width:1280px;padding-top:18px}
[data-mode=brief] .report-main>.report-section:first-child{padding:26px 38px}
[data-mode=brief] .report-main>.report-section:first-child .section-meta{padding-bottom:10px;margin-bottom:18px}
[data-mode=brief] .report-main>.report-section:first-child h1{font-size:43px;margin-bottom:16px}
[data-mode=brief] .report-main>.report-section:first-child .eyebrow{margin-bottom:12px}
[data-mode=brief] .report-main>.report-section:first-child .lead{font-size:18px;margin-bottom:16px}
[data-mode=brief] .report-main>.report-section:first-child .evidence-list{font-size:16px;line-height:1.7}
[data-mode=brief] .report-main>.report-section:first-child .evidence-list li{padding-block:12px}
[data-mode=brief] .report-main>.report-section:first-child .aside-note{padding:18px;font-size:16px}
[data-mode=brief] .report-main>.report-section:first-child .takeaway{font-size:17px;margin-block:16px;padding-block:13px}
[data-mode=brief] .report-main>.report-section:first-child .section-foot{margin-top:18px;padding-top:10px}
[data-mode=brief][data-style=editorial] .report-main>.report-section:first-child .takeaway{margin-inline:-38px;padding-inline:38px}
}
'''
css=css.replace("@media(max-width:900px)",rule+"\n@media(max-width:900px)")
p.write_text(css,encoding="utf-8")
p=root/"scripts/check_browser.cjs"
s=p.read_text(encoding="utf-8").replace("viewport:{width:1440,height:1000}})","viewport:{width:1440,height:1000},reducedMotion:'reduce'})")
p.write_text(s,encoding="utf-8")
p=root/"scripts/build_report.py"
s=p.read_text(encoding="utf-8").replace('id="notes-dialog"><div','id="notes-dialog" aria-labelledby="notes-title"><div').replace('id="sources-dialog"><div','id="sources-dialog" aria-labelledby="sources-title"><div').replace('<h2>来源与材料时点</h2>','<h2 id="sources-title">来源与材料时点</h2>',1 if False else 0)
# Add the dialog title id only, leaving the print appendix without a duplicated id.
s=s.replace('<div class="dialog-head"><h2>来源与材料时点</h2>','<div class="dialog-head"><h2 id="sources-title">来源与材料时点</h2>')
s=s.replace('"report-settings","report-main"','"sources-title","report-settings","report-main"')
p.write_text(s,encoding="utf-8")
p=root/"assets/example/sections/summary.html"
s=p.read_text(encoding="utf-8").replace("Super Agent · 首版方向","Super Agent · 产品与架构设计")
p.write_text(s,encoding="utf-8")
p=root/"references/runtime.md"
s=p.read_text(encoding="utf-8")+"\n## 可运行示例\n\n复制 assets/example 到本次输出目录后，按任务修改事实、片段和配置。report.json 展示一页简报的三个独立风格；deck.json 展示逐页产品介绍；report-long.json 展示连续方案报告；atlas.json 展示有共享状态的方案选择。示例依据 2026-11-09 的 Super Agent 设计材料，不是其他项目的事实模板。\n"
p.write_text(s,encoding="utf-8")
print("Patched compact brief layout, screenshot settling, and dialog labels")

