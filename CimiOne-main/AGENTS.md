# Cimi One 交互原型

基于 `Cimi-One-产品蓝图.md` 的高保真可交互原型（React 19 + Vite + Tailwind v4 + lucide-react）。

## 命令
- 安装：`pnpm install`
- 开发：`pnpm dev`（http://localhost:5173）
- 类型检查：`pnpm typecheck`
- 构建：`pnpm build`

## 结构
- 默认入口是 `src/workspace/` 的个人工作空间。`application.js` 连接工作台、项目、交付、资源和 Worker 对话，`execution.js` 维护模拟步骤和每轮执行记录，`navigation.js` 处理可分享的页面地址与浏览器恢复。
- `src/store.tsx` 管理周一至周五跨日场景的意图识别、任务推进、验收、版本、关注和提醒。
- `src/data/`：类型与种子数据（蓝图各版本内容、Agent、资源、记忆）。
- `src/ui/`：基础组件（Button、Badge、StatusIcon、Segmented、Toggle 等），设计令牌在 `src/index.css` 的 `@theme`。
- `src/views/`：工作台（Home/Board）、任务空间、产物详情、项目与各管理页、侧滑面板（关注/提醒/决定）。

## 设计约定
- 参考 affectUI Clean 风格：浅底 + 白色工作面板、0.5px 发丝描边、13px Inter、颜色只表达状态。
- 界面文字只写帮助用户操作的内容；次要信息折叠或放到侧滑面板。
- 左下「原型走查」提供首次使用和跨日场景入口。首次使用与示例工作区分开保存。跨日场景保留「走查时间」，跳转时会自动补齐之前的步骤。
