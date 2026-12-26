# Toolbox | 沉浸式工具集

> 化繁为简，静心创造。

五个独立的浏览器工具，共用深色背景、毛玻璃卡片和霞鹜文楷字体。首页和全部工具均由 Astro 静态生成，交互使用 TypeScript。浏览器支持同源跨文档过渡时，页面内容会短暂淡入、滑动并变清晰。启用减少动效偏好后关闭过渡动画。

## 运行新版

在仓库根目录使用 Node.js 22.23.4 或更高版本和 npm（本次使用 Node 24.22.3）。首次安装或锁文件更新后运行 `npm ci`。

```sh
npm ci
npm run dev
```

打开 [本地开发首页](http://localhost:4321/)，端口以终端输出为准。用 Ctrl+C 停止服务。验证生产版时依次运行以下命令。

```sh
npm run check
npm run build
npm run preview
```

[预览首页](http://localhost:4321/) 读取 `dist/`。默认部署前缀为 `/`，与 Cloudflare Pages 独立域名根路径一致。若需验证 `/app/` 子路径兼容，PowerShell 中先执行 `$env:TOOLBOX_BASE = '/app/'`，在同一终端重新构建和预览。切回默认值用 `Remove-Item Env:TOOLBOX_BASE`。

## 自动化测试

在 `npm ci` 后运行 `npm test`。默认使用已安装的 Google Chrome，自动启动本地预览并在测试结束时关闭。没有 Chrome 时，可用以下 PowerShell 命令安装并选择 Playwright Chromium。

```powershell
npx playwright install chromium
$env:TOOLBOX_BROWSER = 'chromium'
npm test
```

| 命令 | 检查范围 |
| --- | --- |
| `npm test` | Astro、TypeScript、单元、双路径构建和浏览器回归 |
| `npm run test:unit` | 计时边界、工具清单、题库和路径检查器反例 |
| `npm run test:build` | 重新构建并核对 `/` 与 `/app/` 的页面、资源和 `_headers` |
| `npm run test:browser` | 重新构建并检查 `/`，运行六页浏览器回归 |
| `npm run test:pages` | 只读复检现有 `dist/` 的目录、文件、引用、`/` 前缀和 `_headers`，不构建或上传 |
| `npm run test:compat` | 重建默认产物，在 Chromium、Firefox、WebKit 运行同一套页面与触控用例 |
| `npm run test:soak` | 对当前 `dist/` 进行约 5 分钟真实计时、呼吸与木鱼连续交互测试，默认使用 Chrome |

测试命令将 `dist/` 重建为根路径 `/` 版本。子路径测试产物另存于 `temp/quality/app/`。测试使用模拟一言接口和剪贴板，失败时查看 `test-results/`。详见 [自动化验收](docs/validation/automation.md)。

发布前专项检查请先运行 `npx playwright install chromium firefox webkit` 准备浏览器，再依次运行兼容性、持续运行和产物复检命令。没有 Chrome 时，持续运行可选用 `TOOLBOX_BROWSER=chromium`。模拟结果与实体手机待验清单见 [发布前验收](docs/validation/release.md)。

## 工具与源码

| 工具 | 用途 | 当前实现 |
| --- | --- | --- |
| [666 个写作灵感](src/pages/apps/Inspiration/index.astro) | 抽取、复制本地题目 | [抽题逻辑](src/tools/inspiration/inspiration.ts) |
| [禅定呼吸](src/pages/apps/Breath/index.astro) | 4-7-8 呼吸引导 | [节奏控制](src/tools/breath/breath.ts) |
| [极简番茄钟](src/pages/apps/Pomodoro/index.astro) | 专注 25 分钟、休息 5 分钟 | [TypeScript 计时逻辑](src/tools/pomodoro/timer.ts) |
| [解压敲击](src/pages/apps/Muyu/index.astro) | 敲击、音效、彩带 | [交互反馈](src/tools/muyu/muyu.ts) |
| [一言](src/pages/apps/Hitokoto/index.astro) | 获取短句和出处 | [请求与复制](src/tools/hitokoto/hitokoto.ts) |

原有 `apps/<目录名>/index.html` 链接保持可用。外部字体和一言接口需要联网。木鱼彩带库随工具构建，音频及剪贴板受浏览器策略影响。

字体较慢时先显示系统字体，加载完成后切换到文楷。一言刷新时若取到上一句，会自动再取一次。仍然重复时会提示未获取到新句子。等待 2.5 秒会提示网络较慢，10 秒超时后可点击刷新重试。

星空在前台每秒约绘制 30 次，切到后台暂停。开启减少动效后星空静止，木鱼保留文字和声音。正常模式下单次敲击保留彩带，连续敲击时减少彩带和文字叠加。详见 [性能验收](docs/validation/performance.md)。

## 计时与后台恢复

- **番茄钟**默认专注 25 分钟、休息 5 分钟。暂停后点“继续”保留进度。切换到另一模式会清零本轮进度，重复点当前模式不打断计时。到时显示完成提示并准备下一模式，等待手动开始。
- 切换标签或锁屏期间仍按实际经过时间计算。浏览器冻结页面时，提示可能延迟至恢复执行。刷新当前标签会尝试恢复本轮；从首页重新进入会开始新的会话。历史缓存返回时保留暂停进度。音频受限或刷新后可能只有文字提示。
- **禅定呼吸**按吸气 4 秒、屏息 7 秒、呼气 8 秒循环。切换标签后返回会直接显示当前阶段和剩余秒数。停止、离开或刷新会回到“准备”。开启减少动效后保留文字和倒计时。

## 布局与键盘操作

窄屏首页将图标与标题排在同一行。横屏手机在宽度足够时将工具标题、操作与主要内容左右排列。长句可自然换行，内容较多时可纵向滚动。

用 Tab 和 Shift+Tab 在控件间移动。按 Enter 打开链接，按 Enter 或空格激活按钮。番茄钟会用下划线标出当前模式。抽题、复制和木鱼敲击均有文字反馈。

## 项目结构

| 路径 | 职责 |
| --- | --- |
| [src/pages/](src/pages/) | 新版首页及工具路由 |
| [src/layouts/](src/layouts/) | 页面骨架、背景、返回导航 |
| [src/components/](src/components/) | 公共操作按钮和引用卡片 |
| [src/data/tools.ts](src/data/tools.ts) | 新版工具清单，构建时渲染卡片 |
| [src/tools/](src/tools/) | 工具专属脚本及样式 |
| [src/scripts/](src/scripts/) | 公共粒子和涟漪特效 |
| [src/styles/](src/styles/) 和 [src/utils/](src/utils/) | 公共样式、页面过渡、控件与复制辅助函数 |
| [astro.config.mjs](astro.config.mjs) | 静态构建、默认 `/` 前缀和开发服务设置 |
| [.node-version](.node-version) 和 [public/_headers](public/_headers) | Cloudflare Pages Node 24 版本锁定与静态资源缓存/安全响应头 |
| [tests/](tests/) 和 [Playwright 配置](playwright.config.mjs) | 自动化测试、产物检查和预览环境 |
| [GitHub Actions CI](.github/workflows/ci.yml) | 只读自动化验证与根路径产物复检 |
| [index.html](index.html)、[apps/](apps/)、[assets/](assets/) | 原站保留，新版构建与其独立 |
| [docs/](docs/) 和 [.agents/rules/](.agents/rules/) | 架构、计划、验证及协作规范 |

## 开发和发布边界

新增工具参照 [番茄钟页面](src/pages/apps/Pomodoro/index.astro) 和 [开发规范](.agents/rules/development.md)，登记工具并执行 [回归检查](.agents/rules/testing.md)。不要编辑 `.astro/` 和 `dist/` 中的生成文件。

直接打开根目录 HTML 看到的是旧站（保留供回退，不进入 `dist/`）。GitHub Actions 仅负责只读 CI 测试（`npm test` 与 `npm run test:pages`），不执行上传或部署。正式站点由 Cloudflare Pages 连接 GitHub 仓库的 `main` 分支自动构建（`npm run build`，输出目录 `dist`，Node 24），原有 `apps/<目录名>/index.html` 路径在域名根路径下保持可用。

本地复核可依次运行 `npm test` 和 `npm run test:pages`。Cloudflare 构建设置、预览验收与回退步骤见 [Cloudflare Pages 发布说明](docs/validation/pages.md)。`memory/`、`backup/`、`temp/`、`trash/` 均为本地目录。

[协作规则](AGENTS.md) · [架构说明](docs/architecture.md) · [优化计划](docs/roadmap.md) · [全站迁移验收](docs/validation/astro-migration.md) · [计时验收](docs/validation/timing.md) · [布局与可访问性验收](docs/validation/responsive.md)
