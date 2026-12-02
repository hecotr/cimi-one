# 汇报动效

动效服务讲解层次，不承担隐藏事实或制造“系统正在执行”的表演。首屏结论直接出现；正文默认可读，无 JS 仍可阅读。

## 配方

| 机制 | 实现 | 适用内容 |
| --- | --- | --- |
| 章节过渡 | motion: lift / fade / wipe，动画应用到正文，不改缩放舞台 | 分页节奏；480–650ms |
| 逐步聚焦 | data-sequence、data-step-to、data-step-panel；同步按钮、进度和解释 | 流程、职责、验证关口；380ms |
| 关系连线 | SVG path data-draw；按实际 path 长度描绘 | 系统关系、阶段方向；850ms |
| 方案切换 | 同一 sequence 机制，按钮对应备选方案 | 查看收益、代价、待验证条件；不伪装成打分 |
| 展开依据 | details.motion-detail 或 appendix 的内容淡入 | 细节逐层阅读；300ms |
| 滚动进入 | 正文元素 data-reveal；进入视野一次 | 后续段落的阅读节奏；600ms |

示例结构：
~~~html
<div data-sequence data-report-interactive>
  <div class="sequence-controls">
    <button type="button" data-step-to="goal">目标</button>
    <button type="button" data-step-to="proof">证据</button>
  </div>
  <div class="sequence-track" aria-hidden="true"><span></span></div>
  <div data-step-panel="goal"><h3>明确交付</h3><p>说明任务要得到的结果。</p></div>
  <div data-step-panel="proof"><h3>核对产物</h3><p>说明实际检查证据。</p></div>
</div>
~~~

按钮与面板 key 一一对应，不限制数量；键盘可 Tab 到按钮后用 Enter/Space 操作。控件有 aria-pressed，状态通过 live region 宣告。相应 data-map-node 可随 key 调整焦点；有复杂依赖时用统一状态计算而非分别写死文本。

## 强度与无障碍

- 默认根据模板选 lift/fade/wipe；用户说“克制”优先 fade，说“无动画”设置 none。
- footer 提供重播与动效开关；系统 prefers-reduced-motion 优先，不被重播覆盖。
- 动效关闭立即取消当前 Web Animations，并停用 CSS 过渡。快速翻页取消旧过渡，不能留下隐身正文。
- 不自动推进章节、不无限循环、不摇晃正文、不编造计数增长。步骤进度只表示讲解位置，不是项目完成率。
- 进入打印时取消动画，所有步骤面板按顺序展开。不得在 PDF 中遗漏未选中的方案或边界。
- 动画作用于 section-content 或局部元素，不能覆盖 report-section 的演示缩放 transform。
- 文字内容过长要拆页；动画不能用于掩盖超出画布的内容。
