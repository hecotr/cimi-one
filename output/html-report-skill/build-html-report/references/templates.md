# 具体版式库

选择模板后只读该目录的 report.json、sections/*.html；目录在 assets/templates/<id>/。公共构图位于 assets/templates/layouts.css。每套有两段真实示例，供复制改写，并非任意文档的成品。

| ID | 模板 | 风格 | 默认模式 / 叙事 | 适用材料 |
| --- | --- | --- | --- | --- |
| paper-memo | 决策备忘录 | 纸面 | brief / decision | 材料需要明确推荐、比较理由与行动条件时。 |
| paper-letter | 领导信 | 纸面 | report / product | 异步预读，需要用连贯文字解释价值与边界时。 |
| paper-dossier | 批注证据简报 | 纸面 | brief / research | 调研材料包含事实、推断与未决问题，需要可追溯判断时。 |
| forest-board | 进展指挥板 | 商务 | brief / progress | 需要快速判断阶段、已完成证据和阻塞时。 |
| forest-journey | 产品旅程 | 商务 | deck / product | 介绍产品如何围绕用户目标组织工作时。 |
| forest-change | 工作方式对照 | 商务 | report / solution | 材料主要解释采用方案前后，工作分工如何改变时。 |
| editorial-cover | 杂志封面 | 编辑 | deck / product | 短讲需要鲜明观点，再展开产品逻辑时。 |
| editorial-story | 观点长文 | 编辑 | report / research | 需要论证一个判断，保留阅读节奏和旁注时。 |
| editorial-case | 场景案卷 | 编辑 | report / product | 用一个具体任务说明产品价值与使用边界时。 |
| blueprint-map | 系统关系图谱 | 技术 | atlas / solution | 系统包含多个角色、资源和责任关系时。 |
| blueprint-sequence | 执行泳道 | 技术 | deck / solution | 需要解释跨角色的执行顺序与交接时。 |
| blueprint-matrix | 架构取舍矩阵 | 技术 | atlas / decision | 存在几条架构路径，需要对照约束而不是主观评分时。 |
| minimal-ledger | 状态证据账本 | 极简 | brief / progress | 进展证据明确，但没有可信的完成率或收益数字时。 |
| minimal-options | 方案比较表 | 极简 | report / decision | 备选方案信息密集，读者需要快速横向核对时。 |
| minimal-roadmap | 验证关口路线图 | 极简 | deck / progress | 需要说明推进顺序，但没有已批准的排期时。 |
| stage-thesis | 单一主张 | 演讲 | deck / product | 短时间讲清一个产品主张，需要强视觉焦点时。 |
| stage-spotlight | 聚光逐步讲解 | 演讲 | deck / solution | 现场讲机制，需要让听众每次聚焦一个责任时。 |
| stage-horizon | 阶段愿景 | 演讲 | deck / decision | 需要把近期验证与长期方向放在同一视野内时。 |

## 选择与改写

先看文档主要信息关系，再选版式：建议与理由→memo；连贯论证→letter/story；判断与证据→dossier；状态与阻塞→board/ledger；角色交接→sequence；多方关系→map；路径取舍→matrix/options；验证顺序→roadmap；短讲聚焦→thesis/spotlight。
不要因为喜欢一种风格就总使用它的第一个模板。用户指定风格后，在同风格的三套中根据内容推荐。没有匹配项时以最接近的版式为起点定制，不能为了模板制造指标、引语、日期或固定步骤。

同风格比较：保留字体色板和事实，改变主构图、信息安排与交互。跨风格比较：保留核心结论、证据与叙事顺序，允许相应的版式改编。默认每个版本独立配置与 HTML。模式与结构由用户指定时，模板预设不能覆盖用户选择。

## 实际复用

~~~text
python <skill>/scripts/scaffold_report.py --template paper-memo --out <output>/draft
~~~

复制得到 report.json、sections/、custom.css 和 report-plan.json。先改写事实与来源，再增加完成汇报所需的章节。示例中的 Super Agent、日期、执行器与状态都必须按真实材料替换；不套用为用户项目的事实。required_fields 只是该模板需要的语义，不意味着输入必须使用固定 JSON。

将 template_id、选择理由、显式维度、证据状态、motion、各版本结构差异记在 report-plan.json。若模板复用导致重复版式，适当组合别的片段，但不要暗中改变已确认叙事。

## 预览整个库

~~~text
python <skill>/scripts/render_catalog.py --out <output>/template-library
~~~

打开 index.html 按风格筛选。每套可打开独立 HTML，或在弹窗演示翻页/步骤切换。目录预览只是示例，不代替生成用户要求的完整报告。
