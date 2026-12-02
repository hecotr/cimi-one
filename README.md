# Cimi One

面向个人工作的统一智能体入口：用户表达目标，Super-Agent 组织上下文、关联资源、安排执行，并跟踪到可验证的交付结果。

## 已确认方向

- 长期覆盖个人工作，第一版先验证软件研发工作的完整链路。
- 用户不必逐个切换项目、准备上下文或启动执行 Agent 的 session。
- 一个任务可以关联零个、一个或多个项目。
- 默认执行 Agent 为 OpenCode；设计上支持选择 Claude Code、Codex 等执行器。
- Super-Agent 保持统一入口，后台按需要使用独立执行任务和 session。

## 当前状态

仓库包含[产品蓝图](Cimi-One-产品蓝图.md)和[可运行的交互原型](CimiOne-main/)。原型使用模拟数据展示任务和 Worker 的执行过程。

从仓库根目录启动原型。

```sh
cd CimiOne-main
pnpm install --frozen-lockfile
pnpm dev
```

在浏览器打开 Vite 输出的本地地址。

阅读 [产品与执行器设计基线](docs/plans/2026-11-09-super-agent-design.md)，其中区分已确认方向、设计建议和待验证能力。
