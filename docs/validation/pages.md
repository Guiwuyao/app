# 6.8 GitHub Actions 与 Pages 发布说明

[工作流](../../.github/workflows/pages.yml) · [自动化测试](automation.md) · [路线图](../roadmap.md)

本阶段只完成本地配置与自检。未读取或修改远端 Pages 设置，未触发 Actions、上传产物或部署。目标仓库为 `Guiwuyao/app`，默认分支 `main`，目标站点前缀 `/app/`。

## 触发与权限

| 场景 | 验证 | 上传及部署 |
| --- | --- | --- |
| 面向 main 的拉取请求 | 运行 | 禁止 |
| 手动启动 workflow_dispatch | 运行 | 禁止 |
| main 推送，未设置发布变量或值为 false | 运行 | 禁止 |
| 原仓库 main 推送，变量为 true | 运行 | 仅验证成功后上传，上传成功后部署 |
| 其他分支直接推送 | 不触发 | 禁止 |

工作流默认权限为空。verify 仅获 contents 读取权限，检出后不保留 Git 凭据。Ubuntu 24.04 使用 Node 24、`npm ci` 和锁定的 Playwright Chromium。运行 `npm test` 后执行 `npm run test:pages`，再由 [upload-pages-artifact](https://github.com/actions/upload-pages-artifact) 打包 `./dist`。该阶段不上传测试报告、备份或源码。根路径测试输出留在 `temp/quality/root/`。

deploy 只有一个 [deploy-pages](https://github.com/actions/deploy-pages) 步骤，使用同一运行的默认 github-pages 产物。它依赖 verify 成功及上传步骤结果，使用 github-pages 环境，权限限于 pages 写入和 id-token 写入。主分支推送串行处理，避免取消正在进行的部署。四个官方动作固定到已核对的提交，更新时同时复核版本注释和输入。权限与产物要求见 [GitHub 自定义 Pages 工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

## 本地复核

在已安装依赖和浏览器的仓库根目录执行。以下命令均无发布步骤。

```powershell
npm test
npm run test:pages
actionlint .github/workflows/pages.yml
```

actionlint 是独立的工作流检查工具。若需对齐 CI 浏览器，先运行 `npx playwright install chromium --no-shell`，并在本终端设置 `$env:TOOLBOX_BROWSER = 'chromium'`。Linux 环境依照 [Playwright CI 安装说明](https://playwright.dev/docs/ci) 补齐系统依赖。

[产物检查](../../tests/artifact.mjs) 逐层核对目录、链接类型、文件大小，再复用 [路径断言](../../tests/paths.mjs)。在浏览器测试后复检原有目录，不重新生成文件。错误前缀、缺页、缺资源、未允许的目录或文件、符号链接、硬链接、特殊文件及空文件均应失败。需要调整产物结构时同步维护反例。

## 获得发布授权后

1. 记录原 Pages 来源、分支、目录、域名及最后可用提交。旧的分支发布或其他工作流可能独立生效，首次推送前核查。确认新版源码、配置、测试、锁文件和工作流完整纳入版本管理。不要提交 `dist/`。
2. 保持 `PAGES_DEPLOY_ENABLED` 未设置或为 `false`。按授权将工作流纳入默认分支，检查首次验证结果。手动运行仅用于复核。仓库如有同名组织变量，先核实实际取值。
3. 在 Settings → Pages → Build and deployment 中选择 GitHub Actions。将 github-pages 环境允许的部署分支限制到 main，按仓库需要设置审批。参见 [发布来源](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) 和 [部署环境](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)。
4. 准备发布时，在 Settings → Secrets and variables → Actions → Variables 设置仓库变量 `PAGES_DEPLOY_ENABLED=true`。使用[仓库变量](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables)，verify 阶段不读取部署环境变量。无需个人令牌。设置变量本身不会启动工作流。
5. 下次获准向 main 推送后，核对运行的提交、verify 和 deploy 结果。按部署输出的地址检查首页、五个工具直达与刷新、返回链接、木鱼媒体和站内请求。确认无额外的 dist 路径层级。不要重新运行旧的推送任务来做验证，以免发布历史版本。

## 暂停与回退

将仓库变量设为 `false` 阻止后续上传。另行检查已排队或进行中的任务，关闭变量不会撤回已发布内容。验证失败时先定位首个失败步骤，部署失败时核查 Pages 来源、环境限制、授权和产物是否过期。经授权后通过正常版本流程恢复已验证的版本并重新检查。若需回到旧站，先确认原来源和旧站内容安全，再按记录恢复原设置。不要为回退上传整个仓库。

## 2026-12-26 自检

- Windows、Node 24.22.3、npm 11.11.1、Playwright Chromium 151。主工作区和独立安装副本均通过完整测试与产物复检。Astro 与 TypeScript 通过，7 项单元、16 项浏览器测试通过。双前缀各 6 页、10 项资源。
- actionlint 1.7.12 无诊断。核对四个版本的动作输入、任务依赖和权限。将事件、分支、仓库、变量及验证结果组合为 72 个本地样例，仅预期组合允许进入上传步骤。
- 本地 tar 归档包含 16 个文件，逐字节匹配 `dist/`，根入口为 `index.html`。临时目录实测硬链接被拒绝。常规单元测试使用文件状态样例，不依赖系统创建链接的权限。
- 本地检查没有运行托管 Ubuntu 作业，未验证实际 GitHub 权限、审批、远端归档、OIDC、发布地址或线上访问。首次部署后再补记录。
