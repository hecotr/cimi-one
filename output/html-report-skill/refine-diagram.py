from pathlib import Path
root=Path(r"D:\cc\cimi-super-agent\output\html-report-skill\build-html-report")
p=root/"assets/base.css"
s=p.read_text(encoding="utf-8")+'\n.diagram-wrap{max-width:100%;overflow:auto}.diagram-wrap svg{display:block;width:100%;min-width:850px}.diagram-hint{display:none;font-size:12px;color:var(--muted)}@media(max-width:900px){.diagram-hint{display:block}}@media print{.diagram-wrap{overflow:visible}.diagram-wrap svg{min-width:0}.diagram-hint{display:none}}\n'
p.write_text(s,encoding="utf-8")
p=root/"assets/example/sections/roles.html"
s=p.read_text(encoding="utf-8").replace('<svg viewBox','<p class="diagram-hint">关系图可横向查看，文字保持可读。</p><div class="diagram-wrap" role="region" tabindex="0" data-report-interactive aria-label="职责关系图，可横向滚动"><svg viewBox').replace('</svg>','</svg></div>')
p.write_text(s,encoding="utf-8")
p=root/"assets/runtime.js"
s=p.read_text(encoding="utf-8").replace('[role="slider"]','[role="slider"],[data-report-interactive]')
p.write_text(s,encoding="utf-8")
p=root/"references/runtime.md"
s=p.read_text(encoding="utf-8").replace('- comparison / matrix（table，含表头与说明）','- comparison / matrix（table，含表头与说明）\n- diagram-wrap（复杂图局部横向滚动，手机保持文字大小）；区域加 tabindex="0" 和 data-report-interactive，避免章节快捷键抢走图内操作')
p.write_text(s,encoding="utf-8")
print("Responsive graph and keyboard focus corrected")

