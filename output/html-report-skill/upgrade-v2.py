from pathlib import Path
import json
root=Path(r"D:\cc\cimi-super-agent\output\html-report-skill\build-html-report")
p=root/"scripts/build_report.py"
s=p.read_text(encoding="utf-8")
s=s.replace('    css=(ROOT/"assets/base.css").read_text(encoding="utf-8")','    if data.get("motion","lift") not in {"lift","fade","wipe","none"}:\n        raise ValueError("motion must be lift, fade, wipe or none")\n    css=(ROOT/"assets/base.css").read_text(encoding="utf-8") + "\\n" + (ROOT/"assets/motion.css").read_text(encoding="utf-8")')
s=s.replace('    js=(ROOT/"assets/runtime.js").read_text(encoding="utf-8")','    js=(ROOT/"assets/runtime.js").read_text(encoding="utf-8") + "\\n" + (ROOT/"assets/motion.js").read_text(encoding="utf-8")')
s=s.replace('{"mode":data["mode"],"style":style,"notes":notes}','{"mode":data["mode"],"style":style,"notes":notes,"motion":data.get("motion","lift")}')
s=s.replace('<body data-mode="', '<body data-mode="',1)
p.write_text(s,encoding="utf-8")
p=root/"SKILL.md"
s=p.read_text(encoding="utf-8")
s=s.replace("本 Skill 自带原创基础样式、导航运行时和离线打包脚本。","本 Skill 自带 18 套原创可复用模板（6 种风格，每种 3 套不同版式）、讲解动效、导航运行时和离线打包脚本。")
s=s.replace("多选风格默认生成独立完整 HTML，共用同一事实底稿和叙事顺序，并生成 index.html 对比入口。不是只交付换色缩略图。","多选风格默认生成独立完整 HTML，共用同一事实底稿和叙事顺序；分别选择适配的版式，生成 index.html 对比入口。用户没有要求同版换色时，不把同一份片段仅套不同 CSS 作为多样方案。")
s=s.replace("## 三个独立选择维度","## 四个独立选择维度")
s=s.replace("这些是起点，不是穷举。","| 版式模板 | 18 套内置 starter，或按文档定制 | 同一风格下不同的信息构图与正文组织 |\n\n这些是起点，不是穷举。",1)
s=s.replace("### 3. 按内容选择表达方式","### 3. 选具体模板，再按内容改写")
s=s.replace("读取 [composition.md](references/composition.md)，再读 [runtime.md](references/runtime.md) 使用基础运行时。","读取 [templates.md](references/templates.md) 选择具体版式；按需读 [composition.md](references/composition.md) 与 [runtime.md](references/runtime.md)。自动推荐必须落到 template_id，并说明文档中的哪些信息适配它。多方向至少在主构图、信息组织、讲解交互中有两项不同；保留事实与结论一致，不能仅换色。\n\n先用 scripts/scaffold_report.py 复制真实模板，再改写正文与来源。模板含两段 Super Agent 示例，只是布局起点，不能原样当作其他文档的完整报告；扩展到任务所需章节。用户明确要求沿用既有布局时，优先保持它。")
s=s.replace("- 交互只在能帮助回答问题时加入", "- 使用动效时读取 [motion.md](references/motion.md)，选择翻页、流程聚焦、连线绘制、方案切换或展开细节。首屏结论无需等待；支持系统减少动态效果、手动关闭和打印等价内容。\n- 交互只在能帮助回答问题时加入")
s=s.replace("使用自带脚本是稳妥起点", "styles 数组继续支持同构布局的多主题导出，但只用于用户要求的同版比较。默认多样版本各有独立 report.json 与适配片段，不用数组批量换色代替版式设计。\n\n使用自带脚本是稳妥起点")
s=s.replace('- “用 $build-html-report，把这份文档做成给老板看的汇报，自动推荐。”','- “用 $build-html-report，把这份文档做成给老板看的汇报，自动推荐具体模板。”\n- “纸面风格，给我决策备忘录、领导信、批注简报三种版式，各生成独立 HTML。”\n- “用 blueprint-sequence 执行泳道模板，动效适中；保持首屏直接给结论。”')
p.write_text(s,encoding="utf-8")
p=root/"references/selection.md";s=p.read_text(encoding="utf-8")
s=s.replace("- styles 多选：一份内容，多个独立完整风格版本，公共对比入口。","- styles 多选：共享事实和叙事，按风格分别选具体模板，生成独立配置、正文与完整 HTML，公共对比入口。只有用户要求同版换色时，才直接用 styles 数组复用同一片段。")
s=s.replace("5. 选一套主组合和一个备选，用一两句解释文档中哪些内容支持它。","5. 从 templates.md 选具体 template_id，或说明为什么需要定制；选一个备选并解释材料依据。模板预设的模式与结构是建议，用户已指定的维度优先；改模式要调整内容密度。")
s+="\n## 版式选择\n\n模板是第四个维度，详见 [templates.md](templates.md)。同一风格可有决策备忘录、信件或证据批注等不同构图。模板不替代叙事结构，图谱也不意味着技术材料只能采用一种论证。\n推荐记录增加 template_id、layout_reason、motion 与 variant_differences。例如材料强调方向与接口未知，自动选 paper-dossier；若目的改为拍板架构，则考虑 paper-memo。首屏仍需明确结论和边界。\n"
p.write_text(s,encoding="utf-8")
p=root/"references/runtime.md";s=p.read_text(encoding="utf-8")
s+="\n## 从模板开始（推荐）\n\n~~~text\npython <skill>/scripts/scaffold_report.py --list\npython <skill>/scripts/scaffold_report.py --template paper-memo --out <output>/paper-memo\n# 阅读并改写 report.json、report-plan.json、sections/*.html，然后构建\npython <skill>/scripts/build_report.py <output>/paper-memo/report.json --out <output>/paper-memo/dist\npython <skill>/scripts/render_catalog.py --out <output>/template-library\n~~~\n\nrender_catalog 生成全部 18 套真实模板示例和筛选入口；示例每套两段，不声称是用户文档的完整汇报。scaffold 默认拒绝非空输出目录，不替换已有内容。\n配置可选 motion: lift / fade / wipe / none，分别是轻移、淡入、裁切展开与关闭。构建器嵌入 motion.css 与 motion.js；细节见 [motion.md](motion.md)。\n"
p.write_text(s,encoding="utf-8")
p=root/"references/validation.md";s=p.read_text(encoding="utf-8")
s+="\n## 模板与动效验证\n\n多样版本要比较真实构图，不仅比较主题色。逐一检查首屏、代表性正文、手机与打印。首次使用模板必须改写示例来源和事实，明确报告是否完整。\n动效分别用正常模式与 reduced-motion 检查：翻页有过渡、连线可重播、步骤按钮同步文字和进度、关键结论不等待动画、关闭后无动画、打印包含所有步骤、快速操作没有残留不可见内容。先检查动画期间，再检查稳定布局，避免只在静态截图中宣布动效通过。\n"
p.write_text(s,encoding="utf-8")
p=root/"references/design-origins.md";s=p.read_text(encoding="utf-8")
s+="\n18 套模板、布局 CSS 与动效代码为本次原创。继承用户认可的纸面预读、语义图谱、编辑排版和逐页讲解原则；没有复制所参考 Skill 的实现代码。旧版只有公共片段与主题色，本版增加独立可复制的模板资产；示例事实仍是 2026-11-09 Super Agent 设计快照。\n"
p.write_text(s,encoding="utf-8")
with (root/"assets/motion.css").open("a",encoding="utf-8") as f:f.write("\nhtml[data-motion=off] *,html[data-motion=off] *:before,html[data-motion=off] *:after{transition:none!important;animation:none!important}\n")
print("Builder, skill routing and references updated.")
