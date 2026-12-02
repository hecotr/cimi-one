from pathlib import Path
root=Path(r'D:\cc\cimi-super-agent\output\skill-comparison\huashu')
f=root/'design-demos/dir-2/slides/02-responsibility.html';s=f.read_text(encoding='utf-8').replace('建议将最小协调能力独立保存，通过适配器调用执行器。代价是增加任务状态与适配层；收益是任务与交付记录可延续。','建议独立保存任务与交付记录，通过适配器调用执行器。<br>首版代价：实现最小任务状态和执行适配层。');f.write_text(s,encoding='utf-8')
f=root/'polish-log.md';s=f.read_text(encoding='utf-8')+'\n## 最终检查\n- 最后六张实际截图已逐张打开复核，六页均无内容越界。\n- 三套原厂 deck 外壳都验证“开始演示 → ArrowRight 到第 2 页 → Escape 回概览”。\n- 控制台页面错误 0。画布 1920×1080，正文 26px 以上，注释最小 20px。\n- 官方 Python design_lint 与 thumbs 检查因缺 Python Playwright 自动跳过；采用 bundled Node Playwright 做等价的真实浏览器渲染、边界、字号和导航检查，结果在 verification.json。\n- 六候选总览已经截图并亲眼查看。正式版未获选择，未继续扩展。\n';f.write_text(s,encoding='utf-8')
print('Final polish recorded')
