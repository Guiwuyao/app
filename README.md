# Toolbox | 沉浸式工具集

> 化繁为简，静心创造。

五个独立的浏览器工具，共用深色背景、毛玻璃卡片和霞鹜文楷字体。首页和全部工具均由 Astro 静态生成，交互使用 TypeScript。浏览器支持同源跨文档过渡时，页面内容会短暂淡入、滑动并变清晰。启用减少动效偏好后关闭过渡动画。

## 本地运行与构建

在仓库根目录使用 Node.js 22.23.4 或更高版本和 npm（`.node-version` 锁定为 Node `24`）。首次安装或锁文件更新后运行 `npm ci`。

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

星空在前台每秒约绘制 30 次，切到后台暂停。开启减少动效后星空静止，木鱼保留文字和声音。正常模式下单次敲击保留彩带，连续敲击时减少彩带和文字叠加。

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
| [src/pages/](src/pages/) | 首页及五个工具路由 |
| [src/layouts/](src/layouts/) | 页面骨架、背景、返回导航 |
| [src/components/](src/components/) | 公共操作按钮和引用卡片 |
| [src/data/tools.ts](src/data/tools.ts) | 工具清单，构建时渲染首页卡片 |
| [src/tools/](src/tools/) | 工具专属脚本、样式与说明 |
| [src/scripts/](src/scripts/) | 公共粒子和涟漪特效 |
| [src/styles/](src/styles/) 和 [src/utils/](src/utils/) | 公共样式、页面过渡、控件与复制辅助函数 |
| [public/_headers](public/_headers) | Cloudflare Pages 静态资源缓存与安全响应头 |
| [astro.config.mjs](astro.config.mjs) 和 [.node-version](.node-version) | 静态构建配置、默认 `/` 前缀与 Node 24 版本锁定 |
| [package.json](package.json) 和 [tsconfig.json](tsconfig.json) | 依赖清单、脚本与严格 TypeScript 配置 |

## 部署说明

正式站点由 Cloudflare Pages 连接 `main` 分支自动构建与发布：

- **Framework preset**：`Astro`
- **Build command**：`npm run build`
- **Build output directory**：`dist`
- **Root directory**：留空
- **Production branch**：`main`

仓库仅保留网站构建与运行必需文件。原静态旧站已归档至 Git 标签 `archive/legacy-static`（`2a992ee`）。
