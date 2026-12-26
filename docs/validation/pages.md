# 6.10 Cloudflare Pages 发布与 CI 说明

[CI 工作流](../../.github/workflows/ci.yml) · [自动化测试](automation.md) · [路线图](../roadmap.md)

6.8 阶段曾准备 GitHub Pages 受控发布工作流。6.10 阶段已确认 Cloudflare Pages 作为唯一正式发布渠道，移除 GitHub Pages 上传/部署任务，默认部署路径调整为域名根路径 `/`，同时保留 `/app/` 子路径兼容性构建校验。目标仓库为 `Guiwuyao/app`，生产分支 `main`。

## GitHub Actions 纯 CI

| 场景 | 验证 | 上传及部署 |
| --- | --- | --- |
| 面向 `main` 的拉取请求 | 运行 | 无 |
| `main` 分支推送 | 运行 | 无 |
| 手动启动 `workflow_dispatch` | 运行 | 无 |

工作流默认权限为空，`verify` 仅获 `contents: read` 权限，检出后不保留 Git 凭据。Ubuntu 24.04 通过 `.node-version` 锁定 Node 24，使用 `npm ci` 和锁定的 Playwright Chromium 执行 `npm test` 与 `npm run test:pages`。同一分支有新推送时取消旧运行（`cancel-in-progress: true`）。

Cloudflare Pages 与 GitHub Actions 独立运行，Cloudflare 不会自动等待 GitHub Actions 完成。建议在合并前保持本地测试通过，或按需启用 GitHub 主分支保护检查。

## Cloudflare Pages 配置

在 Cloudflare 控制台打开 **Workers & Pages → 原有项目 → Settings → Build**：

| 配置项 | 推荐值 | 说明 |
| --- | --- | --- |
| Framework preset | `Astro` | 官方静态构建预设 |
| Build command | `npm run build` | 默认构建 `/` 到 `dist/` |
| Build output directory | `dist` | 不得设为仓库根目录 |
| Root directory | 留空 | 仓库根目录即为 Astro 项目 |
| Production branch | `main` | 合并到 `main` 后自动发布 |

在 **Settings → Variables and Secrets**（Production 与 Preview）可按需显式设置双保险变量：

| 变量名 | 变量值 | 说明 |
| --- | --- | --- |
| `NODE_VERSION` | `24` | 仓库已内置 `.node-version`，显式配置可双保险 |
| `TOOLBOX_BASE` | `/` | 仓库默认已为 `/`，无需额外覆盖 |

## 静态响应头与旧链接兼容

- [public/_headers](../../public/_headers) 构建时复制到 `dist/_headers`，为全部路径设置 `X-Content-Type-Options: nosniff` 与 `Referrer-Policy: strict-origin-when-cross-origin`，为带哈希的 `/_astro/*` 资源设置 `Cache-Control: public, max-age=31536000, immutable`。不拦截外部字体和一言 API。
- 原站工具入口路径 `apps/<目录名>/index.html` 在根路径部署下保持不变。原根目录旧站文件已移入本地 `trash/cleanup_2026-12-26/` 并从主分支移除，历史源码保留在 Git 标签 `archive/legacy-static`（`2a992ee`）。

## 本地复核

```powershell
npm test
npm run test:pages
```

若需对齐 CI 浏览器引擎，先执行 `$env:TOOLBOX_BROWSER = 'chromium'`，再运行 `npm run test:browser`，结束后移除环境变量。

## 线上验收与回退

1. 保存 Cloudflare 构建配置后，确认最新 `main` 部署使用 `npm run build` 并发布 `dist/`（若自动触发未应用新配置，在 **Deployments** 对最新 `main` 记录点击 **Retry deployment**）。
2. 访问正式域名检查：首页样式/文楷字体/星空、五个工具直达与刷新、`apps/<目录名>/index.html` 路径、一言真实接口刷新、木鱼音效与彩带、手机横竖屏、跨页过渡动画，以及 `/_astro/*` 与 `_headers` 响应头是否无 404。
3. 如上线异常，在 **Deployments** 选择此前成功的生产部署，执行 **Rollback to this deployment** 回退。

## 2026-12-26 自检记录

- Windows、Node 24.22.3、npm 11.11.1、本机 Chrome。
- `npm test`（含 `ASTRO_TELEMETRY_DISABLED=1`）全套通过：`astro check` 25 个文件零错误/警告/提示，`tsc --noEmit` 通过，7/7 单元测试通过，双路径构建 `/` -> `dist/`（6 页 11 项资源，含 `_headers`）和 `/app/` -> `temp/quality/app/`（6 页 11 项资源）通过，Playwright Chrome 浏览器回归 21/21 通过。
- `npm run test:pages` 只读复检 `dist/` 通过（`/`，6 页 11 项资源）。`dist/_headers` 与 `public/_headers` SHA256 一致。
- 本机未安装 Playwright Chromium 1234，且未安装 `actionlint`；未执行 GitHub Actions 托管运行、Cloudflare 云端构建和实体手机验收。
