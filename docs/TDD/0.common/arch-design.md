# arch-design — 品牌产品下单管理系统

> 项目代号：miniproduct-order
> Tier: **0**
> Generated: 2026-07-03
> Tier 判定理由：1-3 品牌 + 几百用户 + 本地 Docker + 无 SLA → 不做 quality attribute workshop，仅保留 bullet 级 NFR
> 派生自：`docs/URS-产品下单管理系统.md` v0.1、`docs/PRD/0.common/PRD-Overview.md` v0.1

> **Provenance 总览**
> - §1-2 `🟢 follows-code` 半：技术栈 / 原型对齐——描述既定的选型现状
> - §3-5 `🔒 design-authored` 半：模块依赖、跨切面约定、ADR 索引——约束后续代码生成

---

## §1 技术栈

> Provenance: `🟢 follows-code · owner /trio:arch-design` · Source: URS §1-3 + 固化的 Step 2 Q&A

### 1.1 前端

| 项 | 选型 |
|---|---|
| 后台前端框架 | Vue 3 + TypeScript（严格模式） |
| 后台状态管理 | Pinia |
| 后台路由 | Vue Router |
| 后台 UI 组件库 | Element Plus |
| 后台构建工具 | Vite |
| 小程序端 | 微信原生小程序 + TypeScript（不跨端） |

### 1.2 后端

| 项 | 选型 |
|---|---|
| 框架 | Egg.js 2.x |
| 运行时 | Node.js 20 LTS |
| 语言 | TypeScript（严格模式） |
| API 风格 | RESTful + JSON |
| API 文档 | egg-swagger-doc-ui 自动生成 OpenAPI 3 文档 |
| 鉴权 | JWT HS256（后台 admin token + 小程序 wxuser token，**两套密钥分桶**） |
| 日志 | egg-logger + Winston JSON（错误集中记录到 stdout + 文件） |
| 安全 | egg-security 插件（CSRF / XSS / SQL 注入）+ egg-ratelimit 简单限流（5 req/s 默认） |

### 1.3 数据访问

| 项 | 选型 |
|---|---|
| 主数据库 | MySQL 8.0（本地 Docker + 阿里云 RDS for MySQL 准备迁云） |
| ORM | Sequelize |
| 迁移工具 | umzug（Sequelize CLI 内置） |
| 缓存 / 消息 | **不引入 Redis**（一期） |
| 文件存储 | 阿里云 OSS（**后端中转上传**，不下发 STS 给前端直传） |

### 1.4 测试

| 项 | 选型 |
|---|---|
| 单元 + HTTP 集成测试 | Jest + egg-mock |
| E2E | **不做**（一期不接 Playwright） |
| 压测 | **不接**（一期无 SLA） |

### 1.5 构建部署

| 项 | 选型 |
|---|---|
| 容器 | Docker Compose（本地 + 云兼容） |
| 环境 | 仅 `dev` + `prod` |
| 监控 | 仅本地 Winston JSON 日志，不接 SLS / 钉钉告警 |
| 工具链 | ESLint + Prettier + Husky pre-commit |
| 提交规范 | Conventional Commits + commitlint（`feat / fix / docs / refactor / test / chore / build / ci`） |
| 仓库布局 | `code/` 下三个独立 .git：<br>· `code/backend/`（Egg.js 后端）<br>· `code/admin-web/`（Vue 3 后台）<br>· `code/miniprogram/`（微信小程序） |
| README | 含初始化脚本与调试命令 |

---

## §2 原型对齐

> Provenance: `🟢 follows-code · owner /trio:arch-design`

| 字段 | 取值 |
|---|---|
| 原型来源 | **无**（本期未提供原型） |
| 原型栈 | — |
| 是否对齐原型栈 | — |
| 样式系统 | — |

> 说明：原型对齐本期跳过；后续若补入原型，再开 ADR 追加对齐规则。

---

## §3 模块依赖 / 禁依赖

> Provenance: `🔒 design-authored · owner /trio:arch-design`

### 3.1 模块清单（与 PRD 7 个模块一一对应）

| 编号 | 模块 | 范围 | Owner 主要写入表 |
|---|---|---|---|
| 01 | 品牌管理 | 品牌的 CRUD 与启停；维护品牌 logo、简介、状态 | `brand` |
| 02 | 产品管理 | 品牌下分类、产品的 CRUD；产品主图与详情图；多规格 SKU（价格/库存）；上下架 | `category` / `product` / `product_image` / `product_sku` |
| 03 | 用户绑定管理 | 查看小程序已注册用户（openid / 昵称 / 头像），将其与品牌做一对一绑定或解绑 | `wx_user`（`brand_id` 字段） |
| 04 | 订单管理 | 订单列表（按品牌/状态/时间筛选）、订单详情、状态流转（待处理→已处理） | `order` / `order_item` / `order_address` |
| 05 | 后台账号管理 | 超级管理员账号的登录、改密、登出；单角色、单账号 | `super_admin` |
| 06 | 小程序用户与登录 | 小程序端微信一键登录（openid），判断绑定状态，决定是否展示业务内容 | `wx_user`（`openid` 字段） |
| 07 | 小程序产品与下单 | 已绑定用户浏览本品牌已上架产品（支持分类过滤）、下单（含收货地址/备注）、查看我的订单 | 通过内部 service 调用 02、04 |

### 3.2 模块依赖（仅允许方向）

> 一期架构不引入跨模块 HTTP 通信，所有跨模块调用走「同进程内部 service」。

| 来源 → 目标 | 用途 | 性质 |
|---|---|---|
| 02 产品管理 → 01 品牌管理 | 校验 brand_id 存在与启用 | 内部 service 读 |
| 03 用户绑定管理 → 01 品牌管理 | 校验 brand_id 存在与启用 | 内部 service 读 |
| 03 用户绑定管理 → 06 小程序用户与登录 | 读取 wx_user 列表 | 内部 service 读 |
| 04 订单管理 → 01 品牌管理 | 校验 brand_id 存在与启用 | 内部 service 读 |
| 04 订单管理 → 02 产品管理 | 下单时在**事务内**减扣 `product_sku.stock` | 内部 service 写（含行锁） |
| 04 订单管理 → 06 小程序用户与登录 | 校验 wx_user 是否绑定当前 brand | 内部 service 读 |
| 07 小程序产品与下单 → 02 产品管理 | 拉取本品牌已上架产品 / 分类 | 内部 service 读 |
| 07 小程序产品与下单 → 04 订单管理 | 调 04 service 创建订单 + 扣库存 | 内部 service 写 |
| 07 小程序产品与下单 → 06 小程序用户与登录 | 校验当前 wx_user 已绑定 brand | 内部 service 读 |
| 07 小程序产品与下单 → 01 品牌管理 | 拉取品牌展示信息 | 内部 service 读 |

### 3.3 禁依赖（Hard Prohibitions）

| 禁项 | 理由 | 引用 |
|---|---|---|
| 禁跨模块 HTTP 调用 | 全部服务同进程部署；跨模块走内部 service，避免不必要的网络栈 | ADR-006 |
| 禁前端直传 OSS | 凭证不下发，统一由后端中转上传，避免泄漏 AccessKey | ADR-004 |
| 禁引入 Redis | 一期规模（1-3 品牌 / 几百用户）无并发/会话/缓存刚需 | ADR-005 |
| 禁引入 SLS / 钉钉告警 | 本地 Docker + 无 SLA，日志落文件即可 | ADR-005 / Step 2 |
| 禁在数据库存明文密码 | 后台密码必须 bcrypt | ADR-003 |
| 禁两套 JWT 互相混用 | 后台 admin / 小程序 wxuser 密钥分桶，路由前缀强制 | ADR-003 |
| 禁订单金额以浮点存储或传输 | DB 存整数「分」；接口透传整数；前端展示时除 100 | ADR-011 |
| 禁把软删字段当作硬删 | 所有业务表 `deleted_at` 过滤为默认查询条件 | ADR-012 |
| 禁页码分页以外的接口分页形式 | 一期统一页码分页，page_size ≤ 100 | ADR-013 |
| 禁库存扣减在事务外完成 | 必须行锁 + 事务内读后写，避免超卖 | ADR-014 |
| 禁前端绕过限流 | egg-ratelimit 5 req/s 为默认；命中后走 RFC 7807 错误体 | ADR-015 |
| 禁关闭 egg-security 核心开关 | CSRF / XSS / SQL 注入防护必须开启 | ADR-016 |

### 3.4 一期排除能力（与 PRD Part 4 对齐）

> 详见 `docs/PRD/0.common/PRD-Overview.md` §Part 4 已知偏差表；下列能力**不纳入**一期：会员/积分、营销/优惠券、库存预警、报表、消息推送、在线支付、购物车、订单取消、订单回退、订单导出、多门店、图片精细化限制、多角色/多级权限、应用级 UX 偏好（主题/语言/字号/角色切换）。

---

## §4 跨切面约定

> Provenance: `🔒 design-authored · owner /trio:arch-design`
> 每条约定 = 一个跨模块统一规则，引用对应 ADR 编号。

| 约定项 | 取值 | ADR 引用 |
|---|---|---|
| ID 字段 | int32 自增主键 | — |
| `order_no` | 14 位时间戳（`YYYYMMDDHHmmss`）+ 6 位随机数 | ADR-011 |
| 分页 | `?page=1&page_size=20`，页码分页；`page_size` 上限 100 | ADR-013 |
| 鉴权入口 | `app/middleware/auth.ts` 统一解析 JWT；路由按 `/admin/*` 与 `/wx/*` 前缀分桶校验 token | ADR-003 |
| 错误码 / 错误体 | RFC 7807 风格 `{ code, message, details }` | ADR-010 |
| 时间 | DB 存 UTC；接口返回 ISO 8601 字符串 | ADR-011 |
| 金额 | DB 整数「分」；接口透传整数；前端展示时除 100 | ADR-011 |
| 软删 | 所有业务表 `deleted_at`，查询默认过滤 | ADR-012 |
| 日志格式 | Winston JSON（结构化字段） | ADR-005 / Step 2 |
| 限流 | 5 req/s 默认（egg-ratelimit） | ADR-015 |
| 安全 | egg-security 启用（CSRF / XSS / SQL 注入） | ADR-016 |
| 库存扣减 | 行锁（`SELECT ... FOR UPDATE`） + 事务内读后写 | ADR-014 |
| 文件上传 | 后端中转 OSS（前端不直传） | ADR-004 |
| ORM | Sequelize 6.x + umzug 迁移 | ADR-002 |
| 数据库 | MySQL 8.0（本地 Docker + 阿里云 RDS 准备迁云） | ADR-001 |
| 缓存 | 一期不引入 Redis | ADR-005 |
| 后台前端 | Vue 3 + Pinia + Element Plus + Vite | ADR-007 |
| 小程序 | 微信原生 + TypeScript | ADR-008 |
| 容器 | Docker Compose | ADR-009 |
| 仓库布局 | 3 个独立 .git（`backend` / `admin-web` / `miniprogram`） | ADR-006 |
| 提交规范 | Conventional Commits + commitlint | — |

---

## §5 ADR 索引

> Provenance: `🔒 design-authored · owner /trio:arch-design`
> 索引仅做引用；**完整叙事**（背景/决策/理由/后果）见 `arch-background.md §6`。

| ID | 标题 | 状态 |
|---|---|---|
| ADR-001 | 数据库选型：MySQL 8.0 | accepted |
| ADR-002 | ORM 选型：Sequelize + umzug 迁移 | accepted |
| ADR-003 | 鉴权机制：JWT HS256（后台 / 小程序两套密钥分桶） | accepted |
| ADR-004 | 文件存储：阿里云 OSS 后端中转（不上 STS 直传） | accepted |
| ADR-005 | 一期不引入 Redis 与第三方监控 | accepted |
| ADR-006 | 多仓布局：`code/` 下三个独立 .git | accepted |
| ADR-007 | 后台前端栈：Vue 3 + Pinia + Element Plus + Vite | accepted |
| ADR-008 | 小程序栈：微信原生 + TypeScript | accepted |
| ADR-009 | 容器部署：Docker Compose | accepted |
| ADR-010 | 错误体：RFC 7807 风格 | accepted |
| ADR-011 | 时间 / 金额 / 订单号约定（UTC + ISO 8601 + 整数分 + 14+6 位 order_no） | accepted |
| ADR-012 | 软删：所有业务表 `deleted_at` | accepted |
| ADR-013 | 分页：页码分页（`?page&page_size`，上限 100） | accepted |
| ADR-014 | 库存扣减：行锁 + 事务 | accepted |
| ADR-015 | 限流：egg-ratelimit 5 req/s | accepted |
| ADR-016 | 安全：egg-security 启用（CSRF / XSS / SQL 注入） | accepted |

---

> 本文档由 `/trio:arch-design-agent` mode=`seed` seed_scope=`full` 单次生成。下游消费方：
> - `/trio:userstory-dev` 读取 §3 / §4 / §5
> - `/trio:tdd-management` 读取 §1
> - `arch-background.md` 提供上下文 / 数据归属 / 契约 / NFR / 部署 / ADR 叙事 / gap
