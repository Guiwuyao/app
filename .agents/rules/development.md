# 前端开发

## 新版 Astro 页面

1. 从 [类型化清单](../../src/data/tools.ts) 和 [路由](../../src/pages/) 定位功能。新增工具使用 `src/pages/apps/<目录名>/index.astro`，参照 [番茄钟](../../src/pages/apps/Pomodoro/index.astro) 复用 [ToolLayout](../../src/layouts/ToolLayout.astro)。标题、导航和站点结构交给布局。
2. 将工具专属逻辑和样式放入 `src/tools/<名称>/`，仅由该页导入。使用严格 TypeScript 和原生 DOM API，检查空值，避免全局变量。外部文本使用 `textContent`，核对外链协议与目标。
3. 采用原生文档导航。按行为在 `pagehide` 清理或暂停任务，考虑历史缓存恢复。明确计时、动画、监听、音频和异步请求的所有者。新版不依赖 Swup 或 `window.addPageCleanup`。
4. 在清单中填写唯一稳定的 `id`、标题、描述、文本图标及 `apps/<目录名>/index.html`。站内链接使用 `import.meta.env.BASE_URL`，核对大小写。不要硬编码项目名或本机路径。
5. 新依赖说明必要性、版本和失效影响，使用 npm 并同步锁文件。更新 [工具清单](../../README.md)，按 [测试规范](testing.md) 验收。

## 构建边界

全部工具由 Astro 生成。仅在 `src/` 下维护页面及工具资源，媒体用模块导入，按需使用 `?url`。共享控件查询和复制反馈复用 [辅助函数](../../src/utils/)。根目录不再保留旧站副本，所有生产页面均由 Astro 构建到 `dist/`。使用 [公共过渡](../../src/styles/transitions.css)，单个工具不拦截导航。

## 可测试性

计时等可独立计算的逻辑与 DOM 生命周期分开，单元测试直接导入正式模块。网站源码不得导入测试工具。新增开发依赖同步锁文件，测试用例和生产构建保持隔离。见 [自动化验收](../../docs/validation/automation.md)。

## 发布与 CI 边界

[CI 工作流](../../.github/workflows/ci.yml) 只做只读验证，不上传或部署产物。使用固定提交的官方动作，升级时复核输入、权限和兼容性。Cloudflare Pages 作为唯一正式发布渠道，直接从 `main` 构建发布 `dist/`（默认根路径 `/`）。调整站点前缀时同步检查 `.node-version`、`public/_headers`、构建配置、浏览器预览及路径断言。
