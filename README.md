# 洗车施工速查

覆盖 Labocosmetica、Maniac Line、MAFRA、Koch-Chemie、CarPro、GYEON、BolaSolution、FEYNLAB、P&S 九个品牌的洗车施工速查。支持配比换算、材质交集筛选、收藏，以及 SDS 和 pH 依据查询。

## 技术栈

- Next.js App Router API、React 19、TypeScript；生产使用 [vinext](https://vinext.dev/) + Vite 构建并部署到 Cloudflare Workers
- React Compiler：自动记忆化，不需要手写 `useMemo` / `useCallback`
- 首页、品牌目录、流程总览、独立流程页和产品页在构建时预渲染，HTML / RSC 随版本保存到 Workers Static Assets；拦截路由由 Worker 处理
- `next/image` 配合 `<picture>` 按屏幕尺寸选择本地 WebP。手机卡片与流程标签优先使用构建生成的缩略图，详情和分享使用原图。
- `next/font`：Geist 构建时下载并自托管
- ESLint（`eslint-config-next`）、Vitest

## 页面与路由

| 路径 | 说明 |
| --- | --- |
| `/` | 产品速查：品牌 / 分类 / 关键词筛选 |
| `/brands/[slug]` | 品牌目录，按分类直接访问该品牌的产品、流程与组合 |
| `/flows` | 流程总览，保留 `/flows#流程id` 的滚动定位和高亮 |
| `/flows/[id]` | 基础流程独立页，展示所有备选方案。对应组合用 `/flows/基础流程id#组合id` 定位 |
| `/p/[id]` | 产品详情。从列表点开时以弹出面板显示（拦截路由），直接打开或刷新时是独立页面，便于分享和搜索引擎收录 |

旧版的 `/#产品id`、`/#flows`、`/#流程id` 链接会自动跳到新地址。

## 搜索与收录

- 首页与流程总览的「品牌目录」使用原生展开控件和普通链接。每款产品都能从首页经过品牌目录抵达，无需展开产品分类或启动 JavaScript。
- `src/lib/seo.ts` 生成标题、摘要、规范网址和分享信息。产品摘要保留场景和计量单位，跳过认证限值与缺失值。风险标记优先于配比例子。站点名称和面包屑由 `src/components/breadcrumbs.tsx` 输出为 JSON-LD。
- 站点地图只列完整页面和已有的产品图。筛选、搜索和跟踪参数沿用原页面的规范网址。组合与分支在对应的基础流程页展示。不存在的产品、品牌和流程返回 HTTP 404 和 `noindex`。
- 品牌的公开路径在 `src/lib/brand-path.ts` 维护，流程链接由 `src/lib/flow-path.ts` 生成。改名时保留已发布的路径和 ID。
- 运行 `pnpm test:e2e e2e/seo.spec.ts` 可构建并抓取整站。已有生产构建时，使用 `PLAYWRIGHT_SKIP_BUILD=1 pnpm test:e2e e2e/seo.spec.ts`。测试在预览服务上解析实际 HTML，核对站点地图、内部链接、图片与规范网址，并关闭脚本验证导航。
- 发布后在 Google Search Console 的「站点地图」中检查 [sitemap.xml](https://wash.kokoda.fun/sitemap.xml)，用「网址检查」抽查首页、品牌、产品和流程。实际收录、展示和点击以该站点的 Search Console 数据为准。

## 目录结构

```
catalog/
  <品牌>/products.json    产品、用量、材质、图片例外、pH 与 SDS
  <品牌>/flows.json       官方流程和产品组合
  subcategories.json     子分类定义和显示顺序
src/
  app/
    (guide)/          产品与流程路由，各自提供所需的目录投影
    brands/[slug]/    品牌目录与局部样式
    @modal/(.)p/[id]  拦截 /p/[id]，以弹出面板显示产品详情
    p/[id]/           独立产品页（含 SEO 元数据）
    globals.css       共享样式（颜色变量、深色模式）
  components/         卡片、详情、筛选栏等组件；带 'use client' 的是客户端组件
  data/
    schema.ts / recipe.ts 资料录入校验与配方定义，仅构建、报告和测试时执行
    records.ts            工具配件判定、分支及变体遍历
    generated/            仅供应用加载的生成文件，Git 忽略
    sds-sources.ts        SDS 来源机构
    product-view.ts / flow-view.ts        从完整资料构建列表和流程卡片
    product-summaries.ts / flow-list.ts   分页加载列表数据并生成检索索引
    catalog.ts            服务端列表与数据校验入口
    card-ratio.ts         卡片上的使用场景和用量
    materials.ts          材质标签字典
    tools.ts              工具名称字典
    ph.ts                 pH 的卡片摘要、详情与来源标签
    audit.ts              从当前产品生成资料覆盖报告
    taxonomy.ts           品牌、分类、场景
    types.ts              从校验规则推导的数据类型
  lib/                稀释换算、搜索、规范链接与页面元数据
public/img/           本地产品原图（文件名 = 产品 id）
public/thumb/         由 sharp 生成的 256px WebP 缩略图，Git 忽略
scripts/              目录编译、开发监听、离线缓存与回归检查
research/             历史核验记录，不作为当前产品数据库
```

[目录维护指南](catalog/README.md) 说明如何增删资料及填写配比。`scripts/catalog.ts` 读取每个品牌，校验字段、排序与引用。`scripts/generate-catalog.ts` 生成产品、流程、子分类、列表摘要、两份路由 ID 列表和分类导航摘要。代理只读取产品与基础流程 ID 及品牌路径表。校验库留在构建环境。

列表首屏预渲染为静态 HTML。产品速查和流程总览分别从带内容哈希的页面脚本读取各自的列表数据，避免在每份 HTML 和 RSC 中内联整批检索资料。产品索引由卡片字段、材质原文和附加检索词生成。流程索引复用步骤原文、分支、变体和引用的产品标签。产品详情中的施工步骤、SDS 和 pH 证据对象留在服务端。

手机宽度不超过 600px 时，卡片使用 256px 缩略图。列表仅首张卡片设为高优先级。缩略图缺失会重试原图，原图缺失时显示名称。编辑 `public/img/` 后重新运行 `pnpm build:assets` 或重启开发服务器。无需手工维护 `public/thumb/`。

- `filter-state` 读写 URL 筛选条件，`guide-state` 管理展开和滚动导航。`catalog-results.ts` 统一计算结果分组、首项、侧栏计数和空结果建议。每项数字保留其他条件，只替换该项。
- 列表可以延迟渲染。桌面按回车会按当前输入查找首项，输入法确认和空结果不会打开详情。自动化测试可以等待筛选栏的 `aria-busy="false"`，相邻查询的命中数量可能相同。
- 型号、重音、全角和瓶身下标由 `search.ts` 统一归一化。`Po` 可查 Pol Star，`Cg₀₁` 可查 Cg0.01。空格分开的词取交集。
- `local-preference.ts` 统一管理常用产品和换算水量，沿用原有存储键。正常保存的内容在同源标签页间同步。浏览器拒绝写入时会提示更改仅当前页面有效，下次操作时重新尝试保存。
- 筛选栏和分类标题的实际高度由 `sticky-height.ts` 记录。修改筛选栏或分类导航时，要验证标题换行的宽度以及关闭弹窗后的阅读位置。

## 本地开发

需要官方 Node.js 22.18+（须包含原生 TypeScript 支持）和 pnpm。

```bash
pnpm install       # 安装后生成目录
pnpm data:generate # 校验全部源文件并重新生成目录
pnpm dev          # http://localhost:3000，本地 Workers 运行时
pnpm test         # 数据完整性、搜索、pH 证据、报告和稀释换算测试
pnpm data:report  # 当前 SDS / pH 覆盖与来源缺口
pnpm lint
pnpm typecheck
pnpm build:assets # 依次生成列表数据、缩略图和带内容版本的 Service Worker
pnpm build        # 自动生成上述资源，构建并预渲染
pnpm start        # 本地预览生产 Worker
pnpm deploy       # 构建并部署到 Cloudflare Workers
pnpm exec playwright install --no-shell chromium
pnpm test:e2e     # 自动构建并启动生产服务，运行浏览器回归
pnpm check:payload # 检查生产构建的 HTML、RSC 和首屏引用脚本 gzip 预算
```

新增或修改资料后运行 `pnpm test`。安装、开发、类型检查、测试和生产构建都会自动校验并生成目录。开发期间修改 `catalog/` 会自动重新生成。如果 JSON 有误，开发服务器会保留上一次正确版本并在终端报告文件和字段位置。生产构建遇到错误则终止。

### 资料报告

`pnpm data:report` 打印按品牌统计的摘要。需要完整产品清单时运行：

```bash
pnpm --silent data:report --json > /tmp/wash-guide-audit.json
```

报告直接从 `catalog/` 读取当前资料，统计时排除工具配件，保留洗车泥和套装。配件的 `form` 区分工具和洗车泥，卡片、详情与统计共用 `isToolAccessory` 判定。

pH 分为有数值、仅定性、不适用和未记录四种互斥状态。来源未关联、口径差异是另外两个可重叠的指标。未关联 SDS 不代表网上不存在公开文件，有链接也不等于本次已验证可下载。

JSON 的 `sds.missing`、`ph` 各项和 `hostedSds.missingOriginalUrl` 包含产品 ID、名称、品牌及分类。输出不含运行时间，同一份数据生成相同结果，便于比较。

`research/sds-snapshot-2026-11-10.json` 是删除 MAFRA 专业装后的历史快照，保留当时的删除清单；其余日期文件也是历史核验依据。当前数量以报告命令为准，不手工更新历史文件。

## CI 与部署到 Cloudflare Workers

CI 用 GitHub Actions（`.github/workflows/ci.yml`），只在 PR 上运行，测的是合入 main 后的结果，合并后不在 main 上重跑；只改 Markdown 或 `research/` 时跳过。依次运行 lint、类型检查、单元测试、生产构建、传输预算检查和 Playwright 浏览器测试；失败时把 `test-results/` 的 trace 和截图作为构件上传。探索测试每次运行换一个随机种子，单次轮数较少，覆盖面靠多次运行累积。


`cloudflare.config.ts` 定义账号、Worker、静态资源路由和日志/追踪。`vite.config.ts` 配置 vinext、React Compiler 和只读预渲染缓存。使用匹配的 Cloudflare Vite 插件与 `cf` 版本，避免 Build Output 格式不兼容。

分支预览在部署前直接运行 `node scripts/generate-sw.mjs`，与本地和生产构建的 `pnpm build:assets` 共用同一入口。该入口依次生成目录、缩略图和离线版本。`pnpm check:payload` 根据产品原图逐张检查部署目录中的缩略图。预览验收时还需确认手机首图的 `/thumb/` 地址返回 WebP，避免原图回退掩盖文件缺失。

首次部署先运行 `pnpm exec cf auth login`。之后运行 `pnpm deploy`；已构建时可以执行 `pnpm exec cf deploy --prebuilt --mode production`。不要提交登录凭据。

- 正式地址为 `https://wash.kokoda.fun`。规范网址、`sitemap.xml` 和 `robots.txt` 统一使用此来源，可通过 `SITE_URL` 覆盖协议、主机和端口。
- `/img/*`、`/thumb/*` 和哈希 JS/CSS 由 Static Assets 直接提供。SDS PDF 统一托管在纯静态 Cloudflare R2 桶（`https://sds.kokoda.fun/<id>.pdf`）。页面和 RSC 经过 Worker，私有预渲染缓存目录不会公开访问。
- 静态页面缓存随部署替换，无需 KV 或数据库；收藏仍保存在用户浏览器。保留正式域名可以继续使用原有收藏和离线缓存更新机制。
- 安装离线缓存时，首页和流程页按完整 URL 共享进行中的静态资源请求，写完或失败后释放。哈希资源跨版本复用，HTML 和 RSC 独立存储。收藏详情单独预存原图。改动后要在全新浏览器环境确认共享资源只预存一次，再断网检查搜索、流程及收藏详情。
- 正式 Worker 关闭默认 `workers.dev` 入口，保留版本和分支预览。部署后分别检查正式域、站点地图、备用域和预览，确认新 `/sw.js` 能接管已有页面。
- Workers Logs / Traces 开启 `redactQueryString`。页面和正式域的响应头规则使用 `Referrer-Policy: strict-origin`，避免同站请求通过来源头带出搜索词。排查时使用合成参数和 Ray ID，在调用记录与追踪摘要中核对。单独管理的旧预览和历史日志需分别检查。
- GitHub 仓库 `zankoo/wash-guide` 已连接 Workers Builds：`main` 自动生产部署，其他分支生成独立预览；构建依赖缓存已开启，Markdown / research 变更跳过构建。生产部署前运行 lint、类型检查、单元测试、构建和传输预算检查，GitHub Actions 另跑完整浏览器回归。

保留 `pnpm dev:next`、`pnpm build:next` 和 `pnpm start:next` 用于比较 Next.js 行为。关闭尚未完整兼容的 Cache Components / 分段预取，使用完整预渲染；React ViewTransition 的支持与 Next.js 不完全相同。页面导航、弹窗、离线、慢网络交互和 404 行为由浏览器回归保护。

### 域名与边缘配置

`wash.kokoda.fun` 直接绑定 Worker Custom Domain，证书由 Cloudflare 管理；已移除原 Vercel CNAME 和 ACME 安全豁免。下表以 2026-11-17 的记录为基础，生产入口和来源策略更新于 2026-12-18。域名设置在 Cloudflare 控制台管理。

| 能力 | 配置与用途 |
| --- | --- |
| HTTPS | 强制 HTTPS、自动重写、Full (strict)、最低 TLS 1.2、TLS 1.3、ECH；HSTS 86400 秒，不含子域、不 preload |
| 传输 | HTTP/2、HTTP/3、0-RTT、IPv6、Brotli；自托管字体支持 Early Hints，首图按媒体条件预加载 |
| 静态资源 | Workers Static Assets 自动边缘缓存和分层取回；哈希 JS/CSS 使用 immutable，图片/PDF 通过 ETag 验证版本 |
| 更新一致性 | 移除旧图片 30 天强制 TTL；Service Worker 和 RSC 请求绕过域名缓存，预渲染内容随 Worker 版本更新 |
| 安全 | DNSSEC active、自动 DDoS 防护、Free Managed Ruleset 默认防护；nosniff 和 strict-origin 响应头 |
| 可观测性 | Workers Logs / Traces；已有 Cloudflare Web Analytics 自动安装，避免重复添加统计脚本 |
| 持续交付 | Workers Builds GitHub 连接、依赖缓存、生产分支部署与分支预览；GitHub Actions 浏览器回归 |

静态资源已经具有分层缓存，不需要额外引入 R2/KV 才能缓存。Speed Brain 不预取经过 Worker 的页面，应用自己的路由预取与离线缓存负责这一部分。Rocket Loader 保持关闭，避免改写 React 脚本执行顺序；现有 WebP 无需再次进行在线有损转换。Turnstile、Queues、D1、Durable Objects 等在出现表单、后台任务或服务端持久化需求时再引入；当前浏览器收藏不需要登录或服务端数据库。

参考：[Static Assets 缓存](https://developers.cloudflare.com/workers/static-assets/)、[Speed Brain 限制](https://developers.cloudflare.com/speed/optimization/content/speed-brain/)、[Free WAF 默认部署](https://developers.cloudflare.com/waf/get-started/)。

## 数据说明

比例 `1:10` 表示 1 份原液加 10 份水，PA 壶比例指壶内调配比例。换算器接受 10 ml 到 100 L 的水量，按整毫升保存。切换显示单位会保留水量精度，小于 1 ml 的原液用量最多保留三位小数。

- 计算器按结构化配比换算，保留原液端点、倒序区间和多个备选值。固定成品总量、瓶盖用量、按说明使用等只展示原文。流程中的多种用法各有独立的场景和配方。
- 材质筛选只读取 `include`，`exclude` 记录明确排除的材质。两组标签必须互斥。全文搜索仍保留资料原文。
- pH 数值随附测量口径，区分原液、1% 稀释液、资料标明不适用和暂未收录。

数据整理自各品牌官网产品页、技术资料与施工手册（2026 年 10 月）。施工前请先在不显眼处测试。

## 离线与缓存更新

`src/offline/service-worker.js` 是源文件；`pnpm build` 根据代码、资源和依赖生成版本及 `public/sw.js`，不要手工编辑生成文件。

- 首次安装仅预存首页、流程页和必要脚本/样式，不后台下载全目录产品图。
- HTML 与 RSC 分库存储。只有完整页面导航会移除已知的筛选参数；RSC 保留完整 URL 和 Vary 匹配。
- 断网点击产品或视图链接使用已缓存的 HTML；未缓存页面显示明确的离线回退。
- 联网、重新聚焦、收藏变化及 worker 更新时刷新收藏页，同时预存其脚本、样式与图片。每批最多预存 80 个收藏，缓存空间不足或未完成下载时不能保证离线可用。
- 页面最多 100 项（保留首页和流程页），RSC 160 项，图片 128 项，哈希静态资源 256 项。产品图后台更新；构建更新会清理本应用旧版本页面和图片，不清除其他应用的缓存。
- 外部 SDS 不在离线预存范围内。

浏览器回归覆盖筛选恢复、材质排除、换算、即时回车、弹窗历史、流程键盘导航、跨标签页收藏、离线刷新和响应式布局。`check:payload` 限制构建后 HTML/RSC 的 gzip 体积，图片、字体和 JS 另计。

以下命令在 WSL 中使用已有生产构建，按指定种子重放浏览器测试并关闭失败重试。修改源码后请先重新构建。

```bash
PLAYWRIGHT_SKIP_BUILD=1 EXPLORE_SEED=851209 pnpm exec playwright test --retries=0
```
