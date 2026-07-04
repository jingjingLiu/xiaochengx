# arch-background — 品牌产品下单管理系统

> 项目代号：miniproduct-order
> Tier: **0**
> 方法档：`docs/URS-产品下单管理系统.md` v0.1 + `docs/PRD/0.common/PRD-Overview.md` v0.1
> Tier 判定理由：1-3 品牌 + 几百用户 + 本地 Docker + 无 SLA → 不做 quality attribute workshop，仅保留 bullet 级 NFR
> 派生自：URS / PRD 全部需求、Step 2-7 固化的全部 Q&A 决议

> 用途：补全 `arch-design.md` 第 §3-5 的「为什么」，是 ADR 的完整叙事。
> 索引见 `arch-design.md §5`；本文件按 ADR 编号顺序排列叙事。

---

## §1 系统上下文

### 1.1 参与者（Actors）

| 参与者 | 类型 | 入口 | 关键能力 |
|---|---|---|---|
| 超级管理员（SuperAdmin） | 后台用户（Web 端） | `code/admin-web/`（Vue 3 SPA） | 品牌、产品、用户绑定、订单、账号管理 |
| 小程序已绑定用户（BoundWxUser） | 外部用户 | 微信小程序 | 浏览本品牌产品 + 下单 + 查看我的订单 |
| 小程序未绑定用户（UnboundWxUser） | 外部用户 | 微信小程序 | 仅看到「请联系管理员」提示 |

### 1.2 外部系统（External Systems）

| 系统 | 用途 | 接入方式 |
|---|---|---|
| 微信开放平台 | 小程序一键登录，拿 `openid` | 小程序端 `wx.login()` → 后端用 code 换 openid |
| 阿里云 OSS | 产品图 / 头像存储 | **后端中转上传**（不下发 STS） |
| MySQL 8.0 | 主数据库 | 本地 Docker 起步，准备迁阿里云 RDS for MySQL |

### 1.3 系统边界（C4-L0 一句话）

```
[超级管理员]──HTTP/JSON──┐
                         ├──▶ [Egg.js 后端] ──▶ [MySQL 8.0]
[小程序用户]──wx.login()──┘            │
                                       ├──▶ [阿里云 OSS]（后端中转）
                                       └──▶ [Winston JSON 日志 → 本地文件]
```

> Tier 0 不展开 C4-L1 / L2 容器拓扑，详见 §5 部署章节的一句话说明。

---

## §2 数据归属

> 跨模块读写冲突候选（PRD 附录 A 已标注），由本节正式定义 Owner 与跨模块读 / 写边界。

### 2.1 实体 Owner 与跨模块访问矩阵

| 实体 | Owner（写入主责） | 其它模块读 / 协作 |
|---|---|---|
| `brand` | **01 品牌管理** | 02、03、04、06、07 仅读（校验 brand_id 存在与启用） |
| `category` / `product` / `product_image` / `product_sku` | **02 产品管理** | 04 仅读 `price` / `sku.stock` 用于下单；07 仅读用于展示；下单时 04 在**事务内**调 02 service 减扣 SKU stock |
| `wx_user`（含 `brand_id`） | **06 小程序用户与登录**（创建 + 维护 `openid` / 昵称 / 头像）+ **03 用户绑定管理**（写 `brand_id` 绑定关系 / 解绑） | 04、07 仅读（校验绑定 + 关联订单） |
| `order` / `order_item` / `order_address` | **04 订单管理** | 07 通过内部 service（不跨模块 HTTP）调 04 创建接口 |
| `super_admin` | **05 后台账号管理** | 仅 05 |

### 2.2 概念 ER（Tier 0 简版）

```
brand (id PK, name, logo, intro, status, created_at, updated_at, deleted_at)
  │
  │ 1 : N
  ▼
category (id PK, brand_id FK → brand.id, name, sort, created_at, updated_at, deleted_at)
  │
  │ 1 : N
  ▼
product (id PK, brand_id FK, category_id FK, name, cover, intro, status, created_at, updated_at, deleted_at)
  ││
  ││ 1 : N
  │▼
  │product_image (id PK, product_id FK, url, sort, created_at, deleted_at)
  │
  │ 1 : N
  ▼
product_sku (id PK, product_id FK, spec, price[分], stock, created_at, updated_at, deleted_at)

wx_user (id PK, openid UQ, nickname, avatar, brand_id NULL FK → brand.id, created_at, updated_at, deleted_at)
  │
  │ 1 : N（仅当 brand_id NOT NULL）
  ▼
order (id PK, order_no UQ, brand_id FK, wx_user_id FK, status, total[分], remark, created_at, updated_at, deleted_at)
  │
  │ 1 : N
  ▼
order_item (id PK, order_id FK, product_id FK, sku_id FK, sku_spec, price[分], qty)
  │
  │ 1 : 1
  ▼
order_address (id PK, order_id FK UQ, receiver, phone, province, city, district, detail)

super_admin (id PK, username UQ, password_hash, created_at, updated_at)
```

> 字段列只列 owner 模块负责 / 跨模块必须能读到的最小集；具体 schema 细节在 TDD / 代码侧落定，不在本文件复制。

### 2.3 跨模块写入冲突预防

- `wx_user.brand_id` 由 03 写、06 读；06 不直接 UPDATE `brand_id`。
- `product_sku.stock` 由 02 维护，下单扣减由 04 在**事务内**调 02 service 完成；02 暴露 service 契约 `decrementStock(skuId, qty)` 与 `incrementStock(skuId, qty)`，事务由 04 启动。
- `order.total` 与 `order_item` 由 04 在单事务内写入，07 不直接 INSERT。

---

## §3 模块间 & 外部契约

> Tier 0 仅列契约边界，**不写 OpenAPI 详细 schema**（详见 `code/backend/` 实际生成的 OpenAPI 文档）。

### 3.1 内部契约（同进程 service 边界）

| 调用方 | 被调方 | 契约方法 | 行为约束 |
|---|---|---|---|
| 04 订单管理 | 02 产品管理 | `decrementStock(skuId, qty)` | 必须在调用方事务中，行锁 + 读后写 |
| 04 订单管理 | 02 产品管理 | `incrementStock(skuId, qty)` | 订单取消 / 回退时使用（一期无订单取消，备位） |
| 04 订单管理 | 06 小程序用户与登录 | `getBoundWxUser(wxUserId, brandId)` | 校验 `wx_user.brand_id == brandId` |
| 04 订单管理 | 01 品牌管理 | `getActiveBrand(brandId)` | 校验品牌存在且 `status=active` |
| 07 小程序产品与下单 | 02 产品管理 | `listActiveProducts(brandId, categoryId?, page, pageSize)` | 仅返回 `status=on_sale` + 未软删 |
| 07 小程序产品与下单 | 04 订单管理 | `createOrder(input)` | 内部 service，事务内：写 order / order_item / order_address + 减库存 |
| 03 用户绑定管理 | 06 小程序用户与登录 | `listWxUsers(filter, page, pageSize)` | 列表读 |
| 03 用户绑定管理 | 01 品牌管理 | `getActiveBrand(brandId)` | 绑定时校验 |

### 3.2 外部契约

| 接入方 | 被接入 | 协议 | 凭证 |
|---|---|---|---|
| 后端 | 微信开放平台 | HTTPS + JSON（`code2Session`） | 小程序 AppID + AppSecret（后端持有） |
| 后端 | 阿里云 OSS | OSS SDK（Node.js） | AccessKey（后端持有；不下发前端） |
| 后端 | MySQL 8.0 | TCP + mysql2 协议 | 账号密码（`config/config.default.ts` 管理） |

### 3.3 HTTP API 路由前缀（鉴权分桶）

| 前缀 | 鉴权 | 适用端 |
|---|---|---|
| `/admin/*` | 后台 admin JWT（HS256，admin 密钥桶） | `code/admin-web/` |
| `/wx/*` | 小程序 wxuser JWT（HS256，wxuser 密钥桶） | `code/miniprogram/` |
| `/public/*` | 无需登录 | 微信 code 换 openid、登录等 |

> 鉴权统一入口：`app/middleware/auth.ts`，按前缀选密钥桶。

---

## §4 NFR / 质量场景

> Tier 0 仅 bullet 级；不展开 stimulus→response→measure 表（参见 `arch-design.md` 头部的 Tier 判定理由）。

### 4.1 性能

- 接口 P95 < 800ms（下单流程端到端）；**不接压测**。

### 4.2 可用性

- **无 SLA**。本地 Docker 部署；重启窗口由管理员手工执行。

### 4.3 安全

- bcrypt 存后台密码
- JWT HS256 分后台 / 小程序两套密钥
- egg-security 启用（CSRF / XSS / SQL 注入）
- 简单限流 5 req/s（egg-ratelimit）
- OSS **后端中转**上传，凭证只在后端，不下发小程序

### 4.4 合规

- 金额：DB 整数「分」；接口透传整数；前端展示时除 100
- 时间：DB 存 UTC；接口返回 ISO 8601 字符串
- 软删：所有业务表 `deleted_at`，查询默认过滤
- 错误体：RFC 7807 `{ code, message, details }`

### 4.5 一期未承诺

- 高可用、多活、灾备
- 压测报告
- 24×7 SLA
- 监控告警链路（SLS / 钉钉）

---

## §5 部署 / 容器拓扑

> Tier 0 简化：单体后端 + 单体后台 + 单体小程序，**不做 C4-L2** 详细拓扑。

```
[Docker Compose]
 ├── backend (Egg.js + Node.js 20)
 ├── admin-web 静态构建产物 → Nginx 容器（或同 backend 反代）
 ├── miniprogram  ← 微信开发者工具本地 / 微信云发布
 └── mysql:8.0
```

- 容器：Docker Compose（本地 + 云兼容）
- 环境：仅 `dev` + `prod`
- 监控：仅本地 Winston JSON 日志（stdout + 文件），不接 SLS / 钉钉
- 详细部署命令见 `code/backend/README.md` / `code/admin-web/README.md` / 根 `README.md`

> 详见 `arch-design.md §1.5` 构建部署章节；部署拓扑以那节为准。

---

## §6 ADR 决策日志

> 按编号排列；状态值默认 `accepted`，被后续 ADR 取代时改为 `superseded (被 ADR-NNN 取代)`（由 `append-adr` 流程同步修改本节 + `arch-design.md §5` 索引行）。
> 索引见 `arch-design.md §5`。

### ADR-001 · 数据库选型：MySQL 8.0

- **背景**：1-3 品牌 + 几百用户 + 关系数据强 + 后续要迁阿里云 RDS。
- **决策**：MySQL 8.0，本地 Docker 起步，迁云目标为阿里云 RDS for MySQL。
- **理由**：关系型 + 事务刚需（订单、库存扣减、绑定关系）；RDS 迁云路径成熟；社区成熟、ORM 生态完整。
- **后果**：schema 必须显式声明 `utf8mb4` + 引擎 InnoDB；时间字段统一 UTC；金额字段统一整数「分」（见 ADR-011）。

### ADR-002 · ORM 选型：Sequelize + umzug 迁移

- **背景**：后端选型 Egg.js 2.x + TypeScript；需要 ORM 与可审计的迁移。
- **决策**：Sequelize 6.x + umzug（Sequelize CLI 内置）管理迁移。
- **理由**：Egg.js 生态成熟度最高；TS 类型生成可用；umzug 迁移脚本可纳入 CI。
- **后果**：所有表必须经 umzug migration 创建，禁止手工 DDL；模型放在 `app/model/`；service 层封装数据访问。

### ADR-003 · 鉴权机制：JWT HS256（两套密钥分桶）

- **背景**：后台与小程序端共用后端；一期不引入 Redis 做会话存储。
- **决策**：JWT HS256；后台 admin token 与小程序 wxuser token **两套密钥分桶**；路由按 `/admin/*` 与 `/wx/*` 前缀分发。
- **理由**：无状态 JWT 不需要 Redis；HS256 性能与部署成本优于 RS256（一期无第三方验签方）；前缀分桶 + 密钥分桶彻底隔离两套 token 互通风险。
- **后果**：`app/middleware/auth.ts` 为唯一鉴权入口；密钥走 `config/config.default.ts` + 环境变量；token 过期与刷新策略见 TDD 阶段。

### ADR-004 · 文件存储：阿里云 OSS 后端中转（不上 STS 直传）

- **背景**：产品图 / 头像需要 OSS 存储；前端直传通常用 STS 临时签名。
- **决策**：**后端中转**上传；前端不直接接触 OSS SDK / STS 凭证。
- **理由**：避免前端泄漏 AccessKey；一期规模小，后端中转网络成本可接受；安全边界更清晰。
- **后果**：`/admin/upload` 与 `/wx/upload` 暴露文件上传接口，后端校验类型 / 大小后 PUT 到 OSS；OSS 凭证仅存后端环境变量。

### ADR-005 · 一期不引入 Redis 与第三方监控

- **背景**：1-3 品牌 + 几百用户，缓存 / 会话 / 限流计数器是否必须独立？
- **决策**：**不引入 Redis**；**不引入 SLS / 钉钉告警**；本地 Winston JSON 日志 + 文件即可。
- **理由**：egg-ratelimit 内存限流已满足 5 req/s 默认；JWT 无状态不需要会话存储；本地日志 + 人工排查可承接一期故障。
- **后果**：限流是单机内存粒度，多实例部署不共享计数（本期单实例，无影响）；监控告警缺失需通过运维流程兜底。

### ADR-006 · 多仓布局：`code/` 下三个独立 .git

- **背景**：三个端（后端 / 后台前端 / 小程序）语言、构建、发布渠道差异巨大。
- **决策**：`code/` 下三个独立 .git（`code/backend/` / `code/admin-web/` / `code/miniprogram/`）；`.trio` 文档与配置文件不下沉到任一 .git。
- **理由**：技术栈异构 + 发布节奏不同 + 团队协作边界清晰。
- **后果**：跨仓改动需在 PR 描述里显式列出；根 `README.md` 给出三个仓的初始化顺序。

### ADR-007 · 后台前端栈：Vue 3 + Pinia + Element Plus + Vite

- **背景**：后台 Web 端需要快速搭建管理界面；团队 Vue 3 经验成熟。
- **决策**：Vue 3 + TypeScript（严格模式）+ Pinia + Vue Router + Element Plus + Vite。
- **理由**：Vue 3 组合式 API 适合中型后台；Element Plus 组件覆盖度足够；Vite 构建快。
- **后果**：`code/admin-web/` 仓内独立维护；ESLint + Prettier 规则与后端解耦（共享根目录配置）。

### ADR-008 · 小程序栈：微信原生 + TypeScript

- **背景**：一期一端，不跨端；小程序需长期维护。
- **决策**：微信原生小程序 + TypeScript。
- **理由**：原生体验最佳；TS 提质；Taro / uni-app 等跨端框架一期收益不抵复杂度。
- **后果**：`code/miniprogram/` 仓独立；构建走微信开发者工具；TS 通过 `miniprogram-api-typings` 提供类型。

### ADR-009 · 容器部署：Docker Compose

- **背景**：本地 + 云部署要求一致；规模小不上 K8s。
- **决策**：Docker Compose；环境仅 `dev` + `prod`。
- **理由**：本地起服务 + 一键迁移到云 ECS / 阿里云容器服务一致；小规模 K8s 成本不抵收益。
- **后果**：`docker-compose.yml` / `docker-compose.prod.yml` 维护在 `code/backend/`；后端镜像 / MySQL 镜像 / Nginx 静态资源容器一组。

### ADR-010 · 错误体：RFC 7807 风格

- **背景**：前端需要稳定的错误处理结构；多端（后台 + 小程序）需要一致格式。
- **决策**：错误体统一 RFC 7807 风格 `{ code, message, details }`；HTTP 状态码按 RFC 7807 语义映射。
- **理由**：RFC 7807 是 IETF 标准；前后端可统一解析；`details` 字段承载字段级错误。
- **后果**：所有 service 抛 `BizError` 经统一错误中间件转换为该格式；前端拦截器按 `code` 分流。

### ADR-011 · 时间 / 金额 / 订单号约定

- **背景**：跨时区 + 多端展示；金额精度敏感；订单号可读性 + 唯一性。
- **决策**：
  - 时间：DB 存 UTC；接口返回 ISO 8601 字符串；前端按本地时区展示。
  - 金额：DB 整数「分」；接口透传整数；前端展示时除 100。
  - `order_no`：14 位时间戳（`YYYYMMDDHHmmss`）+ 6 位随机数；列上加唯一索引。
- **理由**：避免时区/浮点双坑；订单号可读 + 强唯一。
- **后果**：所有 ORM 字段类型为 `BIGINT`（金额 / 时间戳）与 `DATE`/`DATETIME`（UTC）；前端金额展示组件统一封装 `formatCents`。

### ADR-012 · 软删：所有业务表 `deleted_at`

- **背景**：业务数据可恢复诉求 + 审计需求。
- **决策**：所有业务表加 `deleted_at`（NULLABLE DATETIME，UTC）；查询默认带 `deleted_at IS NULL` 过滤。
- **理由**：避免误删 / 审计；与一期规模匹配的最低成本方案。
- **后果**：ORM 层封装「默认作用域」；后台 UI 操作不直接 DELETE，统一调 `softDelete()`；定时清理任务本期不做。

### ADR-013 · 分页：页码分页

- **背景**：后台列表与小程序产品列表都需要分页。
- **决策**：统一 `?page=1&page_size=20`；`page_size` 上限 100。
- **理由**：页码分页对后台 / 小程序用户都直观；偏移分页在小规模数据下成本可接受。
- **后果**：列表接口契约固定；TDD 阶段统一封装 `parsePagination(query)`。

### ADR-014 · 库存扣减：行锁 + 事务

- **背景**：下单即扣库存，并发场景下要避免超卖。
- **决策**：`product_sku` 行锁（`SELECT ... FOR UPDATE`）+ 事务内读后写；调用方（04 订单管理）启动事务，调 02 service 减扣 stock。
- **理由**：MySQL InnoDB 行锁在 1-3 品牌 / 几百用户规模下足够；事务由调用方控制保证原子性。
- **后果**：下单 service 路径必须显式 `transaction`；超卖 / 库存不足统一返回 RFC 7807 错误码；TDD 阶段补并发测试用例。

### ADR-015 · 限流：egg-ratelimit 5 req/s

- **背景**：防止恶意刷单 / 登录爆破。
- **决策**：egg-ratelimit，**默认 5 req/s**；命中后返回 RFC 7807 错误体。
- **理由**：简单有效；单实例内存限流足够（一期单实例）；配置改阈值可平滑调整。
- **后果**：限流中间件在 `/admin/*` 与 `/wx/*` 全局生效；上传 / 登录接口可按需调高阈值（见 TDD 阶段细化）。

### ADR-016 · 安全：egg-security 启用

- **背景**：CSRF / XSS / SQL 注入是 Web 通用威胁。
- **决策**：egg-security 插件核心开关全部开启（CSRF / XSS / SQL 注入）。
- **理由**：默认开启是安全基线；ORM 参数化查询也作为纵深防御。
- **后果**：`config/config.default.ts` 中 `security.csrf = { enable: true }` 等；TDD 阶段补充 OWASP Top 10 验证用例。

---

## §7 待确认 / 待补充（Gaps）

> 机器可读清单；任何未在前置 Q&A 中确认的项都列在这里，**不得**在 `arch-design.md` 中以规则形式断言。

| # | Gap | 阻塞范围 | 建议处理方式 |
|---|---|---|---|
| G-01 | JWT token 过期时长与刷新策略（access / refresh 是否需要） | ADR-003、TDD 阶段 | 下一轮 Q&A 单独问 |
| G-02 | 后台 admin 是否需要「记住我」长 token | 05 模块 TDD | 下一轮 Q&A 单独问 |
| G-03 | 微信小程序 AppID / AppSecret 的注入方式（env / configmap） | 06 模块 TDD | 部署 Q&A 阶段问 |
| G-04 | 阿里云 OSS Bucket 区域 / 跨区访问策略 | 02、03 模块 TDD | 部署 Q&A 阶段问 |
| G-05 | `order_no` 6 位随机数生成方式（crypto / sequence） | 04 模块 TDD | TDD 阶段细化 |
| G-06 | `product_sku` 是否需要独立的「预留库存」机制 | 04 模块 TDD | 一期不做；明确列 PRD Part 4 |
| G-07 | 上传文件大小 / 类型 / 总数上限的精确阈值 | 02、03、04 模块 TDD | 部署 / 安全 Q&A 阶段问 |
| G-08 | 限流 5 req/s 是按 IP / 用户 / 全局？ | ADR-015 | 下一轮 Q&A 单独问 |
| G-09 | egg-ratelimit 是否需要分接口调阈值（登录 vs 业务） | ADR-015 | TDD 阶段细化 |
| G-10 | `deleted_at` 数据是否需要定期归档清理 | ADR-012 | 一期不做；预留 ADR 位置 |
| G-11 | 错误码字典（`code` 字段）是否需要集中维护 | ADR-010 | TDD 阶段产出 `error-codes.ts` |
| G-12 | `details` 字段在表单校验场景的结构（字段路径 + 错误消息） | ADR-010 | TDD 阶段细化 |
| G-13 | 后台操作日志是否纳入（who / when / what） | 05 模块 TDD | 一期未承诺；明确列 PRD Part 4 |
| G-14 | 小程序端是否需要请求级签名 / 防重放 | 06、07 模块 TDD | 下一轮 Q&A 单独问 |
| G-15 | 数据库字符集 / 排序规则（`utf8mb4_0900_ai_ci` vs `utf8mb4_general_ci`） | ADR-001 | TDD 阶段决定 |

> 上述 Gap 不得在 `arch-design.md §1-5` 中以「既定规则」形式出现；TDD / TC 阶段在对应章节标注「参见 arch-background §7」。
