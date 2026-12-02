# 事实与来源

每份报告共用事实底稿，变体不能产生不同的“事实”。主要数字、状态、比较和建议记录可定位来源。

report-plan.json 建议包含：
~~~json
{
  "audience": "管理者",
  "purpose": "说明首版方案与待验证事项",
  "snapshot": "材料日期；未提供就写未注明",
  "sources": [{"id":"S1","title":"来源名称","location":"相对路径或可靠链接","as_of":"来源日期"}],
  "claims": [{"id":"C1","text":"主张","status":"confirmed|design|proposal|inference|unknown|illustrative","source_ids":["S1"],"locator":"章节或页码"}],
  "choices": {
    "mode": {"value":"brief","origin":"explicit|recommended","reason":"具体原因"},
    "structure": {"value":"decision","origin":"explicit|recommended","reason":"具体原因"},
    "styles": {"value":["paper","forest"],"origin":"explicit|recommended","reason":"具体原因"}
  },
  "outline": [{"question":"这一节回答什么","takeaway":"核心判断","evidence":["C1"],"form":"comparison"}],
  "unresolved": ["会影响结论且尚未确认的信息"]
}
~~~

这是轻量作者记录，不是必须填满的企业表单。简单输入可缩减；不要向用户展示内部字段与实现细节。

- 已确认方向 ≠ 已实现；设计文档 ≠ 接入验收；局部演示 ≠ 全面可用。
- 没有证据时可写建议或待验证，不能补成功率、时间节省、预算或上线日期。
- 真实数字保留来源、单位、时点和范围；示例数字醒目标明示意。
- 规则推演说明输入与逻辑；无依据不称“风险概率”或“已通过安全验证”。
- 引用贴近主张，可通过 [S1] 跳到完整来源。打印保留来源附录。
- 引用用户材料无需公开链接，可以记录文件名、章节、日期。不要泄露完整本机用户名路径到对外汇报。
- 不自动扩大调研、联网或发布范围；若资料不足阻碍核心判断，询问必要事实或明确缺口。
