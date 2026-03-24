# 热点监控工具 - 选型说明文档

## 1. 前端技术栈

### 1.1 框架选择: Next.js 15

**选择理由**:

| 对比项 | Next.js | React + Vite | Nuxt |
|--------|---------|--------------|------|
| 全栈能力 | ✅ API Routes内置 | ❌ 需要额外后端 | ✅ 支持 |
| SSR/SSG | ✅ 开箱即用 | ⚠️ 需要配置 | ✅ 支持 |
| 生态成熟度 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| 部署便利性 | ✅ Vercel一键部署 | ⚠️ 需要配置 | ✅ 支持 |
| 学习成本 | 中等 | 低 | 中等 |

**最终选择**: **Next.js 15**

- 全栈框架，前后端一体化开发
- App Router提供现代化开发体验
- 内置API Routes，适合轻量级后端
- Server Components减少客户端负担
- Vercel部署零配置

**版本选择**: Next.js 15 (最新稳定版)

### 1.2 UI组件库: shadcn/ui

**选择理由**:

| 对比项 | shadcn/ui | Ant Design | Material-UI |
|---------|-----------|-------------|-------------|
| 设计风格 | 可定制性强 | 固定风格 | Material设计 |
| 代码所有权 | ✅ 代码在你手中 | ❌ 黑盒组件 | ❌ 黑盒组件 |
| 包体积 | ✅ 按需复制 | ⚠️ 全量引入 | ⚠️ 较大 |
| TypeScript | ✅ 原生支持 | ✅ 支持 | ✅ 支持 |
| 设计独特性 | ⭐⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐ |

**最终选择**: **shadcn/ui**

- 基于 Radix UI + Tailwind CSS
- 代码直接复制到项目中，完全可控
- 设计灵活，易于打造独特风格
- 与 Tailwind 完美集成
- 社区活跃，文档完善

### 1.3 样式方案: Tailwind CSS v4

**选择理由**:
- 原子化CSS，开发效率高
- v4版本性能更强，配置更简单
- 与shadcn/ui深度集成
- 响应式设计支持完善

---

## 2. 后端技术栈

### 2.1 API层: Next.js API Routes

**选择理由**:
- 与前端同栈，降低复杂度
- 支持Edge Runtime，性能优化
- 中间件支持，便于鉴权

### 2.2 ORM: Prisma

**选择理由**:

| 对比项 | Prisma | Drizzle | TypeORM |
|---------|--------|---------|---------|
| TypeScript类型安全 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ |
| 迁移工具 | ✅ 优秀 | ✅ 良好 | ⚠️ 一般 |
| 查询语法 | 直观 | 接近SQL | 传统ORM |
| 社区活跃度 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ |

**最终选择**: **Prisma**

- 类型安全的数据库客户端
- 声明式Schema，易于维护
- 优秀的迁移工具
- 支持多种数据库

### 2.3 数据库: SQLite

**选择理由**:

| 对比项 | SQLite | PostgreSQL | MySQL |
|---------|--------|------------|-------|
| 部署复杂度 | ⭐⭐⭐⭐⭐ 零配置 | ⭐⭐ 需要服务器 | ⭐⭐ 需要服务器 |
| 并发性能 | ⚠️ 适合读多写少 | ✅ 优秀 | ✅ 良好 |
| 迁移成本 | ✅ 单文件 | ⚠️ 需要导入导出 | ⚠️ 需要导入导出 |
| 适用场景 | 轻量应用、开发 | 生产环境 | 生产环境 |

**最终选择**: **SQLite (开发) → PostgreSQL (生产)**

- 开发阶段零配置，快速启动
- 单文件存储，便于备份
- Prisma支持无缝切换到PostgreSQL

---

## 3. AI服务选型

### 3.1 AI网关: OpenRouter

**选择理由**:

| 对比项 | OpenRouter | 直接调用OpenAI | 自建 |
|---------|-----------|----------------|------|
| 模型选择 | ⭐⭐⭐⭐⭐ 数百款模型 | ⭐⭐ 仅OpenAI | ⭐ 需要集成 |
| 成本优化 | ✅ 自动路由最便宜模型 | ❌ 固定价格 | ⚠️ 需要自己实现 |
| Fallback | ✅ 自动处理 | ❌ 需要手动实现 | ⚠️ 需要自己实现 |
| API统一性 | ✅ 统一接口 | ✅ 统一接口 | ❌ 需要适配 |
| 付费便利性 | ✅ 统一账单 | ⚠️ 每个平台单独 | ❌ 需要对接多个 |

**最终选择**: **OpenRouter**

- 统一API，一次接入多模型
- 支持Claude、GPT、Llama等
- 按需计费，无需预付
- 自动Fallback，提高可用性

**推荐模型**:
- 内容分析: `anthropic/claude-3.5-sonnet`
- 快速验证: `openai/gpt-4o-mini`
- 成本优化: `google/gemini-flash-1.5`

---

## 4. 数据源技术选型

### 4.1 Twitter/X 数据源: TwitterAPI.io

**选择理由**:

| 方案 | 优势 | 劣势 |
|------|------|------|
| **官方X API** | 官方支持 | 价格昂贵 ($100+/月) |
| **TwitterAPI.io** | 10万免费额度，价格合理 | 第三方服务 |
| **自建爬虫** | 完全控制 | 容易被封，维护成本高 |

**最终选择**: **TwitterAPI.io**

- 提供10万免费请求额度
- API简单易用
- 支持高级搜索语法
- 无800-1200条推文限制

**API端点**: `https://api.twitterapi.io/twitter/tweet/advanced_search`

### 4.2 RSS解析: rss-parser

**选择理由**:
- 轻量级纯JS库
- 支持所有RSS/Atom格式
- 浏览器和Node.js通用

### 4.3 网页爬虫: Cheerio + Playwright

| 场景 | 选择方案 | 理由 |
|------|----------|------|
| 静态网页 | **Cheerio** | 轻量快速，类jQuery语法 |
| 动态网页 | **Playwright** | 支持JS渲染，反爬能力强 |

**最终方案**: **双模式**
- 优先使用Cheerio（性能高）
- 遇到JS渲染页面切换Playwright

### 4.4 频率控制

**方案**: 使用 `bottleneck` 库
- 令牌桶算法
- 支持动态调整速率
- 自动重试

---

## 5. 通知系统选型

### 5.1 邮件通知: Nodemailer

**选择理由**:
- Node.js最成熟的邮件库
- 支持所有主流SMTP服务
- 支持附件、HTML邮件

### 5.2 Webhook通知: 自建封装

**支持平台**:
- 钉钉: `https://oapi.dingtalk.com/robot/send`
- 企业微信: `https://qyapi.weixin.qq.com/cgi-bin/webhook/send`
- 飞书: `https://open.feishu.cn/open-apis/bot/v2/hook/`

---

## 6. 定时任务选型

### 方案对比

| 方案 | 优势 | 劣势 |
|------|------|------|
| node-cron | 简单易用 | 进程级，不持久化 |
| Bull + Redis | 持久化、分布式 | 需要额外依赖 |
| Vercel Cron | 托管、免费 | 仅限Vercel |

**最终选择**: **node-cron (开发) → Vercel Cron (生产)**

---

## 7. 状态管理选型

### 方案: Server Actions + React状态

**选择理由**:
- Next.js 15原生支持
- 无需额外状态管理库
- Server Components减少客户端状态

---

## 8. 部署方案

### 8.1 主机: Vercel

**选择理由**:
- Next.js官方推荐
- 零配置部署
- 免费额度足够个人使用
- 边缘网络支持

### 8.2 数据库: Vercel Postgres (生产)

### 8.3 监控: Vercel Analytics

---

## 9. 开发工具

| 工具 | 用途 |
|------|------|
| TypeScript | 类型安全 |
| ESLint | 代码规范 |
| Prettier | 代码格式化 |
| Husky | Git Hooks |
| lint-staged | 提交前检查 |

---

## 10. 依赖版本锁定

```json
{
  "next": "^15.0.0",
  "react": "^19.0.0",
  "typescript": "^5.0.0",
  "tailwindcss": "^4.0.0",
  "@prisma/client": "^6.0.0",
  "@openrouter/sdk": "latest",
  "nodemailer": "^6.9.0",
  "rss-parser": "^3.13.0",
  "cheerio": "^1.0.0",
  "playwright": "^1.48.0",
  "bottleneck": "^2.19.0",
  "node-cron": "^3.0.0"
}
```

---

## 11. 技术风险与应对

| 风险 | 应对措施 |
|------|----------|
| TwitterAPI.io服务中断 | 预留爬虫备用方案 |
| OpenRouter限流 | 多模型轮换 + 本地缓存 |
| 爬虫反爬 | 代理IP池 + 随机延迟 |
| Vercel免费限制 | 监控用量，准备迁移方案 |
