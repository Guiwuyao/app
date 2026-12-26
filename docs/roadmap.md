# 优化计划

[架构说明](architecture.md) · [早期试点](validation/astro-pilot.md) · [6.3 验收](validation/astro-migration.md)

| 阶段 | 目标与验收 |
| --- | --- |
| 6.0 已完成 | 保存旧站、记录功能与资源基线，确定静态多页面路线 |
| 6.1 已完成 | 建立 Astro、严格 TypeScript、依赖锁文件和静态构建 |
| 6.2 已完成 | 首页和番茄钟试点，验证根路径与仓库子路径 |
| 6.3 已完成 | 四个剩余工具迁移，移除旧页复制和 Swup，统一原生过渡，验证减少动效与快速往返 |
| 6.4 已完成 | 番茄钟截止时间、暂停余量、模式与提示音，呼吸阶段同步、冻结恢复和跨工具回归。见 [计时验收](validation/timing.md) |
| 6.5 已完成 | 修正小屏溢出和首屏操作位置，统一布局、按钮、引用卡片与键盘焦点。见 [布局与可访问性验收](validation/responsive.md) |
| 6.6 已完成 | 限制背景绘制和木鱼连击开销，处理后台、动效偏好切换与弱网等待。见 [性能对照与验收](validation/performance.md) |
| 6.7 已完成 | 固化计时与数据单元测试、六页浏览器回归和双路径产物检查。见 [自动化验收](validation/automation.md) |
| 6.8 本地配置完成 | [工作流与产物验收](validation/pages.md) 已完成，仅发布 `dist/`。远端启用、首次运行和实际部署待授权 |
| 6.9 本地验收完成 | [多浏览器、触控模拟、持续运行与发布前验收](validation/release.md) 通过。实体手机、长时间功耗及线上验收待开展 |
| 6.10 已完成 | [Cloudflare Pages 部署适配与发布体系调整](validation/pages.md)：默认根路径 `/`、移除 GitHub Pages 发布改为纯 CI 工作流、新增 `.node-version` 与 `public/_headers`、同步测试与文档并合并推送至 `main` |

新工具参照 [番茄钟页面](../src/pages/apps/Pomodoro/index.astro) 和 [开发规范](../.agents/rules/development.md)。旧站模板只作历史参考。
