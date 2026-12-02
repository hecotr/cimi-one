# 构建与扩展

从当前 SKILL.md 的位置解析技能目录，不依赖 cwd。需要 Python 3.10+ 标准库。浏览器检查可选 Node + 本机 Playwright + Chromium/Edge；无浏览器工具时保留结果并明确未做视觉验证。

## 文件布局

在本次任务输出目录中创建 report.json 和 sections/，可选 custom.css/custom.js。作者写真实正文 HTML；公共脚本嵌入 CSS、JS、正文，生成离线 HTML。它不是把一份任意 Markdown 自动排成优质汇报的转换器。

~~~json
{
  "title": "项目汇报",
  "subtitle": "材料日期与一句边界",
  "mode": "brief",
  "structure": "decision",
  "styles": ["paper", "forest"],
  "recommendation": "选择原因",
  "sections": [
    {"id":"summary","title":"先看结论","file":"sections/summary.html","notes":"讲稿为纯文本","sources":["S1"]},
    {"id":"options","title":"方案取舍","file":"sections/options.html","sources":["S1"]}
  ],
  "sources": [
    {"id":"S1","title":"设计基线","location":"docs/design.md · 第三节","as_of":"2026-11-09"}
  ],
  "custom_css": "custom.css",
  "custom_js": "custom.js"
}
~~~

sections 为任意长度非空列表，每节含一个清晰 h1 或 h2。第一节是摘要；id 是唯一 ASCII 字母开头的短名称。file 相对配置目录。没有自定义文件时省略相应字段。
sources 引用须存在；source 可额外提供 https/http 链接 url。
mode 和 styles 使用 selection.md 的标识。structure 是叙事记录，可为自定义名称，不负责自动改写正文。
用户数据进入 HTML 时转义；只有作者编写并审核的片段、CSS、JS 放入构建。脚本是本地作者工具，不是处理任意不可信代码的沙箱。
body 片段不能含 html/head/body/script/style/link/iframe 等文档或执行标签；自定义脚本放单独文件便于检查。静态图片可内嵌 data URI。常规网络资源不能保证离线。
不要在片段中依赖相对图片或外链模块；需要的自有素材先合法内嵌，或明确交付为文件包并调整检查方式。

## 执行

~~~text
python <skill>/scripts/build_report.py <output>/report.json --out <output>/dist
python <skill>/scripts/check_report.py <output>/dist/report-paper.html
node <skill>/scripts/check_browser.cjs --html <output>/dist/report-paper.html --out <output>/qa/paper --browser <本机 Chromium 或 Edge>
~~~

使用已安装运行时，无需下载浏览器。Playwright 不在普通模块路径时，可设置 CODEX_PRIMARY_RUNTIME_NODE_MODULES 为现有 node_modules 目录。
重新生成自己当前的交付可加 --overwrite；默认防止覆盖。
多种结构/模式：各用一份配置与正文目录，共用事实底稿。顶层对比页用真实链接组织，不自动产生所有排列组合。

## 正文原语

基础 CSS 提供常用类，但可按内容自定义：
- eyebrow / lead / takeaway / badge / muted / source-ref
- split / columns / panel / aside-note / stat / metric
- flow / flow-step（ol，任意节点数）/ timeline
- comparison / matrix（table，含表头与说明）
- diagram-wrap（复杂图局部横向滚动，手机保持文字大小）；区域加 tabindex="0" 和 data-report-interactive，避免章节快捷键抢走图内操作
- evidence-list / verdict / print-only / screen-only

布局语义由作者决定。一个 section 内可以是表、图、段落，或任意合理组合。
body 的 data-mode 和 data-style 可用于定向 CSS，例如：
~~~css
[data-style="editorial"] #summary .split { grid-template-columns: 1.7fr 1fr; }
[data-style="minimal"] #summary .panel { border-width: 0 0 1px; }
~~~

CSS 中 h1/h2 的样式由字体层级控制，不需要在内容中写死字体。独立风格如需要更大构图差异，可为报告提供风格专用片段配置，事实底稿仍共用。

## 自定义交互

custom.js 放在公共运行时之后，使用浏览器标准 API，事件监听限定在自己的 section 内。不要覆盖 document.onkeydown 或全局滚动。
页面提供 report:section 事件，detail.id 为当前章节；可用来同步示意图。
共享的数据和计算函数只保留一份；测试操作后的文本、图形和状态是否同步。
默认导航键忽略 input/textarea/select/contenteditable 及交互控件，避免抢走用户输入。
报告离线可打开，不依赖 fetch、本地服务器或外部包。不要在 HTML 写入凭据或作者工具配置。

## 可运行示例

复制 assets/example 到本次输出目录后，按任务修改事实、片段和配置。report.json 展示一页简报的三个独立风格；deck.json 展示逐页产品介绍；report-long.json 展示连续方案报告；atlas.json 展示有共享状态的方案选择。示例依据 2026-11-09 的 Super Agent 设计材料，不是其他项目的事实模板。

## 从模板开始（推荐）

~~~text
python <skill>/scripts/scaffold_report.py --list
python <skill>/scripts/scaffold_report.py --template paper-memo --out <output>/paper-memo
# 阅读并改写 report.json、report-plan.json、sections/*.html，然后构建
python <skill>/scripts/build_report.py <output>/paper-memo/report.json --out <output>/paper-memo/dist
python <skill>/scripts/render_catalog.py --out <output>/template-library
~~~

render_catalog 生成全部 18 套真实模板示例和筛选入口；示例每套两段，不声称是用户文档的完整汇报。scaffold 默认拒绝非空输出目录，不替换已有内容。
配置可选 motion: lift / fade / wipe / none，分别是轻移、淡入、裁切展开与关闭。构建器嵌入 motion.css 与 motion.js；细节见 [motion.md](motion.md)。
