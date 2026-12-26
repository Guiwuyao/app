# 静态多页面架构

[项目说明](../README.md) · [优化计划](roadmap.md) · [6.3 验收](validation/astro-migration.md)

## 从源码到页面

1. [Astro 配置](../astro.config.mjs) 使用静态输出，默认前缀为 `/`。设置 `TOOLBOX_BASE=/app/` 后重新构建可验证子路径兼容。`public/_headers` 会原样复制到 `dist/_headers`，为 Cloudflare Pages 提供 `/_astro/*` 长期缓存及基础安全响应头。
2. [首页](../src/pages/index.astro) 遍历 [工具清单](../src/data/tools.ts)，直接生成五个卡片链接。`BASE_URL` 加上大小写准确的 `apps/<目录名>/index.html` 组成目标地址。即使禁用脚本，入口仍可访问。
3. [基础布局](../src/layouts/BaseLayout.astro) 管理文档骨架、外部字体、[主题](../src/styles/global.css)、[背景特效](../src/scripts/effects.ts) 和 [公共过渡](../src/styles/transitions.css)。各工具通过 [工具布局](../src/layouts/ToolLayout.astro) 复用返回导航。
4. [工具页面](../src/pages/apps/) 各自导入 [专属逻辑和样式](../src/tools/)。生成的 `dist/` 包含首页、五个独立子页和构建器生成的 `_astro/` 资源。根目录旧站、协作规范、备份和工作记录均不作为发布输入。

## 布局和公共交互

- [全局样式](../src/styles/global.css) 定义主题、焦点、首页网格和静态面板。只有链接卡片响应悬停上移。工具使用 [共享样式](../src/styles/tools.css) 控制标题、间距、按钮状态与横屏排列。
- [ToolLayout](../src/layouts/ToolLayout.astro) 接收文档标题 `title` 和可选可见标题 `heading`。通过 `description`、默认内容、`actions` 和 `footer` 插槽排布页面。模式开关和木鱼头像保留专属控件。
- [ActionButton](../src/components/ActionButton.astro) 透传原生按钮属性，以 `primary` 标识主操作。[QuoteCard](../src/components/QuoteCard.astro) 为题目和短句提供统一的换行、引号及动态播报区域，默认插槽可附加出处。
- 复制反馈、木鱼赞美文字使用独立状态区域。计时数值保留 `timer` 语义，阶段和完成提示单独更新。详见 [6.5 验收](validation/responsive.md)。

## 页面跳转与退出

基础布局在外部样式之前内联声明跨文档过渡，避免快速跳转时共享样式尚未加载。动画细节仍由公共样式维护。

同源链接采用浏览器原生导航。跨文档 View Transitions 可用时，背景交叉淡化，唯一的 `main.container` 单独做轻微滑动、缩放和景深变化。离场 160ms，入场延迟 40ms 后持续 240ms。仅在无减少动效偏好时声明自动过渡，减少动效样式还显式关闭 root 和 content 的快照动画。基础布局在 `pagereveal` 中处理快照失效或取消导致的 `ready` 拒绝，其他异常继续抛出。浏览器可直接显示目标页面，普通链接无需脚本接管。

无需客户端路由和脚本重放。各页通过 `pagehide` 处理退出，浏览器可能保留文档并在后退时恢复。恢复与全新加载需分别考虑。

[星空](../src/scripts/stars.ts) 按 CSS 视口等比限制画布面积至 2,073,600 像素，最多 231 个粒子。每帧复用边长 100 的网格，只与相邻九格中已放入的点比较。按时间差移动，单步最多 100 毫秒。前台用 requestAnimationFrame 调度，目标每秒绘制 30 次。隐藏或离开时取消调度，恢复时重置时间基准。减少动效时只在初始化、尺寸或状态变化后画静帧。

[公共涟漪](../src/scripts/effects.ts) 至少间隔 100 毫秒，结束时移除。木鱼最多同时显示 6 条赞美，减少动效时只留 1 条。彩带至少间隔 200 毫秒，首次或停顿超过 650 毫秒发射 150 粒，连击降至 30 粒。回弹与震动至少间隔 80 毫秒，声音重播至少间隔 45 毫秒。隐藏或离开清理反馈并暂停音频，切换动效偏好时清理视觉反馈。

基础布局让文楷样式表以 print 媒体条件加载，就绪后切为 all。脚本禁用或下载失败时沿用系统字体。详见 [性能验收](validation/performance.md)。

| 工具 | 资源及状态 |
| --- | --- |
| [呼吸](../src/tools/breath/breath.ts) | 以 19 秒周期计算阶段、剩余秒数和圆环动画位置，退出重置 |
| [写作灵感](../src/tools/inspiration/inspiration.ts) | [题库模块](../src/tools/inspiration/questions.ts) 提供静态计数和浏览器抽取数据，保留 [原题库来源说明](../apps/Inspiration/README.md) |
| [一言](../src/tools/hitokoto/hitokoto.ts) | 从 `https://api-hitokoto.wely.fun/api` 取句。请求使用递增的时间戳参数和 `cache: 'no-store'` 避免复用缓存。与上次成功显示的句子相同时仅补取一次，仍重复则显示提示。整轮共用 2.5 秒慢响应提示和 10 秒超时。退出取消请求，历史缓存恢复时补发中断的请求。刷新期间和失败后禁用复制 |
| [木鱼](../src/tools/muyu/muyu.ts) | 头像与声音通过 URL 导入，彩带通过 npm 模块打包。鼠标、触屏、键盘共用按钮。退出暂停声音并移除反馈 |
| [番茄钟](../src/tools/pomodoro/timer.ts) | 记录运行截止时间或暂停余量，到期切换到下一模式的待开始状态 |

[控件查询](../src/utils/dom.ts) 集中报告缺失的控件。[复制反馈](../src/utils/clipboard.ts) 只保留当前内容的复制结果，避免内容变化后显示旧操作的反馈。

## 计时与恢复

两个工具按 `Date.now()` 计算经过时间。定时回调仅触发显示更新，下一次唤醒对齐秒数变化。设备睡眠期间不要求脚本持续执行。手动修改系统时钟仍会影响结果。

- 番茄钟的运行、暂停、待开始三种状态分别保存截止时间、剩余毫秒和模式默认值。倒计时显示向上取整。到期先切换状态，再尝试[提示音](../src/tools/pomodoro/sound.ts)，不补跑多个周期。音频在用户点击时准备，暂停、退出、重置或提示结束后释放。
- 模式或状态变化时在当前历史条目写入 `history.state.pomodoro`。刷新或浏览器标识为已回收的页面可据此重建。写入受限时仍可在当前文档计时。普通新访问使用默认值。离页时取消回调并暂停内存状态，历史缓存返回后同步暂停快照。
- 呼吸练习以开始时间为原点，周期内第 0、4、11 秒分别进入吸气、屏息、呼气。页面隐藏时取消动画和刷新任务，回到前台按周期内偏移重新定位。减少动效时仅显示文字节奏，动态切换偏好不会重启本轮。

异常与边界复测见 [6.4 计时验收](validation/timing.md)。

## 自动化测试

[番茄钟余量](../src/tools/pomodoro/clock.ts) 和 [呼吸阶段](../src/tools/breath/phase.ts) 只接收状态和时间参数。浏览器脚本负责读时钟、更新界面及处理生命周期。Node 内置测试直接导入相同的 TypeScript 模块。

[构建检查](../tests/build.mjs) 分别为两个前缀调用生产构建，依据工具注册表与实际文件名核对路径。[浏览器回归](../tests/browser/) 通过 Astro 的 preview API 在本机动态端口挂载默认产物。测试工具只用于开发，网站运行时不加载测试依赖。命令、失败排查与覆盖边界见 [6.7 验收](validation/automation.md)。

[多浏览器配置](../playwright.compat.config.mjs) 复用默认预览、断言和网络隔离。触控用例分开检查固定横竖屏路径和计时中的尺寸变化。[持续运行脚本](../tests/soak.mjs) 使用现有默认产物和真实时钟，独立于主测试命令。运行边界见 [发布前验收](validation/release.md)。

## 发布与回退

保留旧站根入口。新版 [CI 工作流](../.github/workflows/ci.yml) 的 verify 任务只读检出，按锁文件安装并运行完整测试。双路径构建将 `/` 写入 `dist/`，子路径兼容样本隔离在 `temp/quality/app/`。浏览器测试后，[产物检查器](../tests/artifact.mjs) 再次读取待发布目录，核对页面、哈希资源、`_headers`，并拒绝意外目录、链接、空文件和异常路径。

Cloudflare Pages 作为唯一正式发布渠道，直接连接 GitHub 仓库的 `main` 分支执行 `npm run build` 并发布 `dist/`（Node 版本由 `.node-version` 锁定为 `24`）。GitHub Actions 与 Cloudflare Pages 独立运行，不互相触发。上线异常时通过 Cloudflare Pages 的 Deployments 回退到此前成功的生产部署。配置与验收见 [发布说明](validation/pages.md)。
