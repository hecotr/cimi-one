from pathlib import Path
root=Path(r"D:\cc\cimi-super-agent\output\html-report-skill/build-html-report")
p=root/"assets/templates/layouts.css"
with p.open("a",encoding="utf-8") as f:f.write("\n.board-status .template-kicker{color:inherit;opacity:.8}\n")
p=root/"assets/motion.js";s=p.read_text(encoding="utf-8")
s=s.replace("const index=buttons.findIndex(b=>b.dataset.stepTo===key);root.style.setProperty","const index=buttons.findIndex(b=>b.dataset.stepTo===key);root.style.setProperty('--step-index',index);root.style.setProperty")
p.write_text(s,encoding="utf-8")
p=root/"assets/motion.css"
with p.open("a",encoding="utf-8") as f:f.write("""
.sequence-visual{width:100%;height:142px;display:block;margin:12px 0 4px;overflow:visible}
.sequence-visual .scene-line{fill:none;stroke:var(--line);stroke-width:2}
.sequence-visual .scene-marker{fill:var(--accent);cx:calc(80px + var(--step-index,0)*250px);transition:cx 600ms cubic-bezier(.2,.75,.2,1)}
.sequence-visual .scene-node circle{fill:var(--surface);stroke:var(--accent);stroke-width:2}
.sequence-visual .scene-node text{fill:var(--ink);font:17px "Microsoft YaHei",sans-serif;text-anchor:middle}
.sequence-visual .scene-node .scene-number{font:15px Consolas,monospace;fill:var(--accent)}
.sequence-visual .scene-node.is-focused circle{fill:var(--accent)}
.sequence-visual .scene-node.is-focused .scene-number{fill:var(--surface)}
[data-style=stage] .sequence-visual .scene-node.is-focused .scene-number{fill:var(--bg)}
.sequence-with-scene [data-step-panel]{min-height:130px;padding:16px 0}
@media screen and (max-width:540px){.sequence-visual{display:none}}
@media print{.sequence-visual{display:none!important}.sequence-with-scene [data-step-panel]{min-height:0}}
""")
for ident in ["forest-journey","blueprint-sequence","stage-spotlight"]:
    p=root/"assets/templates"/ident/"sections/detail.html";s=p.read_text(encoding="utf-8")
    nodes="".join(f'<g class="scene-node" data-map-node="s{i+1}"><circle cx="{80+i*250}" cy="38" r="23"/><text class="scene-number" x="{80+i*250}" y="44">0{i+1}</text><text x="{80+i*250}" y="88">{label}</text></g>' for i,label in enumerate(["目标明确","资源就绪","安排执行","收集证据"]))
    graphic='<svg class="sequence-visual" viewBox="0 0 910 125" aria-hidden="true"><path class="scene-line" data-draw d="M80 38H830"/>'+nodes+'<circle class="scene-marker" cy="112" r="5"/></svg>'
    s=s.replace('data-report-interactive class="','data-report-interactive class="sequence-with-scene ')
    s=s.replace('<div class="sequence-track"',graphic+'<div class="sequence-track"',1)
    p.write_text(s,encoding="utf-8")
print("Added synchronized visual steps to three process templates; repaired dark-panel kicker contrast.")
