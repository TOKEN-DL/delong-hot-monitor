# 热点监控工具 - 方案设计文档

## 1. 系统架构

### 1.1 整体架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                         前端层 (Frontend)                        │
├─────────────────────────────────────────────────────────────────┤
│  Next.js 15 + shadcn/ui + Tailwind CSS                         │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐  │
│  │仪表盘   │ │关键词   │ │数据源   │ │通知设置 │ │热点详情 │  │
│  └─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                         API层 (Backend)                          │
├─────────────────────────────────────────────────────────────────┤
│  Next.js API Routes + Server Actions                            │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐               │
│  │ /api/keywords│ │ /api/feeds  │ │ /api/monitor│               │
│  └─────────────┘ └─────────────┘ └─────────────┘               │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                         业务逻辑层 (Service)                     │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐               │
│  │监控引擎     │ │AI分析服务   │ │通知服务     │               │
│  │MonitorEngine│ │OpenRouter   │ │Notifier     │               │
│  └─────────────┘ └─────────────┘ └─────────────┘               │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                         数据源层 (Sources)                       │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐               │
│  │RSS适配器    │ │Twitter适配器│ │网页爬虫     │               │
│  │RssAdapter   │ │TwitterAdapter││WebScraper   │               │
│  └─────────────┘ └─────────────┘ └─────────────┘               │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                         数据层 (Data)                            │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐               │
│  │Prisma ORM   │ │SQLite/PG    │ │外部API      │               │
│  └─────────────┘ └─────────────┘ └─────────────┘               │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. 数据库设计

### 2.1 ER图

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Keyword    │     │    Feed      │     │   HotItem    │
├──────────────┤     ├──────────────┤     ├──────────────┤
│ id (PK)      │     │ id (PK)      │     │ id (PK)      │
│ word         │     │ name         │     │ title        │
│ active       │     │ url          │     │ url          │
│ createdAt    │     │ type         │     │ content      │
└──────────────┘     │ active       │     │ source       │
                     │ createdAt    │     │ aiScore      │
                     └──────────────┘     │ isReal       │
                                           │ matchedKeyword│
                                           │ createdAt    │
                                           └──────────────┘
                                                │
                                                ▼
                                      ┌──────────────┐
                                      │Notification  │
                                      ├──────────────┤
                                      │ id (PK)      │
                                      │ type         │
                                      │ target       │
                                      │ itemId (FK)  │
                                      │ sent         │
                                      │ sentAt       │
                                      │ createdAt    │
                                      └──────────────┘
```

### 2.2 Prisma Schema

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite" // 生产环境切换到 "postgresql"
  url      = env("DATABASE_URL")
}

// 关键词
model Keyword {
  id          String   @id @default(cuid())
  word        String   @unique
  description String?
  active      Boolean  @default(true)
  group       String?  // 分组
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([active])
}

// 数据源
model Feed {
  id          String   @id @default(cuid())
  name        String
  url         String   @unique
  type        FeedType
  config      String?  // JSON配置，如Twitter API Key
  active      Boolean  @default(true)
  lastFetchAt DateTime?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([active, type])
}

enum FeedType {
  RSS
  TWITTER
  WEB_SCRAPER
  API
}

// 热点内容
model HotItem {
  id            String    @id @default(cuid())
  title         String
  url           String    @unique
  content       String?
  source        String    // 来源名称
  feedId        String?   // 关联的数据源
  feedType      FeedType?

  // AI分析结果
  aiScore       Float     @default(0)  // 相关性评分 0-1
  isReal        Boolean?  // 真实性验证
  aiAnalysis    String?   // AI分析详情
  matchedKeywords String[] // 匹配到的关键词

  // 元数据
  publishedAt   DateTime?
  createdAt     DateTime  @default(now())

  // 关联
  notifications Notification[]

  @@index([createdAt])
  @@index([aiScore])
  @@index([source])
}

// 通知记录
model Notification {
  id        String   @id @default(cuid())
  type      NotifyType
  target    String   // 邮箱地址或Webhook URL
  status    NotifyStatus @default(PENDING)
  itemId    String   // 关联的HotItem
  errorMsg  String?
  sentAt    DateTime?
  createdAt DateTime @default(now())

  hotItem   HotItem  @relation(fields: [itemId], references: [id])

  @@index([status, createdAt])
}

enum NotifyType {
  EMAIL
  WEBHOOK_DINGTALK
  WEBHOOK_WECOM
  WEBHOOK_FEISHU
}

enum NotifyStatus {
  PENDING
  SENT
  FAILED
}

// 系统配置
model SystemConfig {
  id        String   @id @default(cuid())
  key       String   @unique
  value     String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

---

## 3. 核心模块设计

### 3.1 监控引擎 (MonitorEngine)

**职责**: 协调数据源抓取、AI分析、通知发送

```typescript
// lib/monitor/engine.ts

interface MonitorConfig {
  interval: number;        // 监控间隔（分钟）
  keywords: string[];      // 活跃关键词
  feeds: Feed[];          // 活跃数据源
}

interface FetchResult {
  items: RawItem[];       // 原始数据
  source: string;
  feedType: FeedType;
}

class MonitorEngine {
  // 执行一次监控周期
  async runCycle(config: MonitorConfig): Promise<void> {
    // 1. 并行抓取所有数据源
    const results = await this.fetchAllSources(config.feeds);

    // 2. 去重
    const uniqueItems = this.deduplicate(results);

    // 3. AI分析
    const analyzedItems = await this.analyzeWithAI(uniqueItems, config.keywords);

    // 4. 过滤高相关性内容
    const relevantItems = analyzedItems.filter(item =>
      item.aiScore >= 0.6 && item.isReal !== false
    );

    // 5. 存储到数据库
    await this.storeItems(relevantItems);

    // 6. 发送通知
    await this.sendNotifications(relevantItems);
  }

  // 抓取所有数据源
  private async fetchAllSources(feeds: Feed[]): Promise<FetchResult[]> {
    const adapters = this.getAdapters(feeds);
    return Promise.allSettled(
      adapters.map(adapter => adapter.fetch())
    );
  }

  // AI分析
  private async analyzeWithAI(
    items: RawItem[],
    keywords: string[]
  ): Promise<AnalyzedItem[]> {
    return AIService.batchAnalyze(items, keywords);
  }

  // 发送通知
  private async sendNotifications(items: AnalyzedItem[]): Promise<void> {
    const notifier = new Notifier();
    await notifier.sendBatch(items);
  }
}
```

### 3.2 数据源适配器

**接口定义**:

```typescript
// lib/sources/base.ts

interface SourceAdapter {
  fetch(): Promise<RawItem[]>;
  validateConfig(config: any): boolean;
}

interface RawItem {
  title: string;
  url: string;
  content?: string;
  publishedAt?: Date;
  metadata?: Record<string, any>;
}
```

**RSS适配器**:

```typescript
// lib/sources/rss.ts

import Parser from 'rss-parser';

class RSSAdapter implements SourceAdapter {
  private parser: Parser;

  constructor(private url: string) {
    this.parser = new Parser({
      timeout: 10000,
      customFields: {
        item: ['pubDate', 'content:encoded', 'description']
      }
    });
  }

  async fetch(): Promise<RawItem[]> {
    const feed = await this.parser.parseURL(this.url);
    return feed.items.map(item => ({
      title: item.title || '',
      url: item.link || '',
      content: item['content:encoded'] || item.description || '',
      publishedAt: item.pubDate ? new Date(item.pubDate) : undefined
    }));
  }

  validateConfig(config: { url: string }): boolean {
    try {
      new URL(config.url);
      return config.url.includes('http');
    } catch {
      return false;
    }
  }
}
```

**Twitter适配器**:

```typescript
// lib/sources/twitter.ts

interface TwitterConfig {
  apiKey: string;
  query: string;
}

class TwitterAdapter implements SourceAdapter {
  private baseUrl = 'https://api.twitterapi.io/twitter/tweet/advanced_search';

  constructor(private config: TwitterConfig) {}

  async fetch(): Promise<RawItem[]> {
    const response = await fetch(
      `${this.baseUrl}?query=${encodeURIComponent(this.config.query)}&queryType=Latest`,
      {
        headers: { 'x-api-key': this.config.apiKey },
        signal: AbortSignal.timeout(30000)
      }
    );

    if (!response.ok) {
      throw new Error(`Twitter API error: ${response.status}`);
    }

    const data = await response.json();
    return (data.tweets || []).map(tweet => ({
      title: tweet.text?.substring(0, 100) + '...' || '',
      url: `https://twitter.com/i/web/status/${tweet.id}`,
      content: tweet.text,
      publishedAt: tweet.created_at ? new Date(tweet.created_at) : undefined,
      metadata: {
        author: tweet.author_name,
        likes: tweet.likes,
        retweets: tweet.retweets
      }
    }));
  }
}
```

**网页爬虫适配器**:

```typescript
// lib/sources/web-scraper.ts

import * as cheerio from 'cheerio';
import { chromium } from 'playwright';
import Bottleneck from 'bottleneck';

class WebScraperAdapter implements SourceAdapter {
  private limiter: Bottleneck;

  constructor(private urls: string[]) {
    // 频率限制：每秒最多2个请求
    this.limiter = new Bottleneck({
      reservoir: 2,
      reservoirRefreshAmount: 2,
      reservoirRefreshInterval: 1000,
      maxConcurrent: 2,
      minTime: 500
    });
  }

  async fetch(): Promise<RawItem[]> {
    const tasks = this.urls.map(url =>
      this.limiter.schedule(() => this.fetchOne(url))
    );
    return Promise.allSettled(tasks).then(results =>
      results
        .filter((r): r is PromiseFulfilledResult<RawItem> => r.status === 'fulfilled')
        .map(r => r.value)
    );
  }

  private async fetchOne(url: string): Promise<RawItem> {
    // 先尝试Cheerio
    try {
      return await this.fetchWithCheerio(url);
    } catch {
      // 降级到Playwright
      return await this.fetchWithPlaywright(url);
    }
  }

  private async fetchWithCheerio(url: string): Promise<RawItem> {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0...' }
    });
    const html = await response.text();
    const $ = cheerio.load(html);

    return {
      title: $('title, h1').first().text() || '',
      url,
      content: $('article, main, .content').text().substring(0, 500)
    };
  }

  private async fetchWithPlaywright(url: string): Promise<RawItem> {
    const browser = await chromium.launch();
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'networkidle' });

    const title = await page.title();
    const content = await page.locator('body').textContent();

    await browser.close();

    return {
      title,
      url,
      content: content?.substring(0, 500) || ''
    };
  }
}
```

### 3.3 AI服务

```typescript
// lib/ai/openrouter.ts

import { OpenAI } from 'openai';
import { OpenRouterError } from './errors';

interface AnalysisResult {
  score: number;        // 相关性 0-1
  isReal: boolean;      // 真实性
  reason: string;       // 分析原因
}

class AIService {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: process.env.OPENROUTER_API_KEY,
      defaultHeaders: {
        'HTTP-Referer': process.env.APP_URL || 'http://localhost:3000',
        'X-OpenRouter-Title': 'Hot Monitor'
      }
    });
  }

  // 批量分析（优化成本）
  async batchAnalyze(
    items: RawItem[],
    keywords: string[]
  ): Promise<AnalyzedItem[]> {
    const batchSize = 10;
    const results: AnalyzedItem[] = [];

    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      const analyzed = await this.analyzeBatch(batch, keywords);
      results.push(...analyzed);
    }

    return results;
  }

  private async analyzeBatch(
    items: RawItem[],
    keywords: string[]
  ): Promise<AnalyzedItem[]> {
    const prompt = this.buildPrompt(items, keywords);

    const response = await this.client.chat.completions.create({
      model: 'google/gemini-flash-1.5', // 快速模型
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' }
    });

    const analysis = JSON.parse(response.choices[0].message.content || '{}');
    return this.mapAnalysisToItems(items, analysis);
  }

  private buildPrompt(items: RawItem[], keywords: string[]): string {
    return `
你是一个热点内容分析专家。请分析以下内容与关键词的相关性，并判断内容的真实性。

关键词: ${keywords.join(', ')}

请分析以下${items.length}条内容，返回JSON格式：
${items.map((item, i) => `
${i + 1}. 标题: ${item.title}
   链接: ${item.url}
   摘要: ${item.content?.substring(0, 200)}
`).join('')}

返回格式：
{
  "results": [
    {
      "index": 1,
      "score": 0.85,  // 相关性评分 0-1
      "isReal": true,  // 是否真实内容（非标题党、非虚假）
      "reason": "分析原因",
      "matchedKeywords": ["关键词1", "关键词2"]
    },
    ...
  ]
}

评分标准：
- 0.9-1.0: 高度相关，内容与关键词完全匹配
- 0.7-0.9: 相关性较强，内容涉及关键词
- 0.5-0.7: 有一相关性，需进一步判断
- 0.3-0.5: 弱相关
- 0-0.3: 不相关

真实性判断：
- 检查是否标题党（标题夸张但内容空洞）
- 检查是否为广告/软文
- 检查来源是否可信
- 检查内容是否具有实质性信息
`;
  }
}
```

### 3.4 通知服务

```typescript
// lib/notify/notifier.ts

import nodemailer from 'nodemailer';

interface NotificationConfig {
  email?: {
    smtp: { host: string; port: number; user: string; pass: string };
    from: string;
    to: string[];
  };
  webhooks?: {
    dingtalk?: string;
    wecom?: string;
    feishu?: string;
  };
}

class Notifier {
  private emailTransporter?: nodemailer.Transporter;

  constructor(private config: NotificationConfig) {
    if (config.email) {
      this.emailTransporter = nodemailer.createTransport({
        host: config.email.smtp.host,
        port: config.email.smtp.port,
        auth: {
          user: config.email.smtp.user,
          pass: config.email.smtp.pass
        }
      });
    }
  }

  async sendBatch(items: AnalyzedItem[]): Promise<void> {
    const tasks: Promise<void>[] = [];

    // 邮件通知
    if (this.config.email && items.length > 0) {
      tasks.push(this.sendEmail(items));
    }

    // Webhook通知
    for (const item of items) {
      if (this.config.webhooks?.dingtalk) {
        tasks.push(this.sendDingTalk(item));
      }
      if (this.config.webhooks?.wecom) {
        tasks.push(this.sendWeCom(item));
      }
      if (this.config.webhooks?.feishu) {
        tasks.push(this.sendFeishu(item));
      }
    }

    await Promise.allSettled(tasks);
  }

  private async sendEmail(items: AnalyzedItem[]): Promise<void> {
    if (!this.emailTransporter || !this.config.email) return;

    const html = this.buildEmailHtml(items);

    await this.emailTransporter.sendMail({
      from: this.config.email.from,
      to: this.config.email.to.join(','),
      subject: `🔥 发现 ${items.length} 个新热点`,
      html
    });
  }

  private async sendDingTalk(item: AnalyzedItem): Promise<void> {
    const webhook = this.config.webhooks?.dingtalk;
    if (!webhook) return;

    await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        msgtype: 'markdown',
        markdown: {
          title: '热点通知',
          text: `## 🔥 新热点发现\n\n**${item.title}**\n\n相关性: ${(item.aiScore * 100).toFixed(0)}%\n\n[查看详情](${item.url})`
        }
      })
    });
  }

  private async sendWeCom(item: AnalyzedItem): Promise<void> {
    const webhook = this.config.webhooks?.wecom;
    if (!webhook) return;

    await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        msgtype: 'markdown',
        markdown: {
          content: `## 🔥 新热点发现\n\n**${item.title}**\n\n相关性: ${(item.aiScore * 100).toFixed(0)}%\n\n[查看详情](${item.url})`
        }
      })
    });
  }

  private async sendFeishu(item: AnalyzedItem): Promise<void> {
    const webhook = this.config.webhooks?.feishu;
    if (!webhook) return;

    await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        msg_type: 'interactive',
        card: {
          header: { title: { content: '🔥 新热点发现', tag: 'plain_text' } },
          elements: [
            { tag: 'div', text: { content: `**${item.title}**`, tag: 'lark_md' } },
            { tag: 'div', text: { content: `相关性: ${(item.aiScore * 100).toFixed(0)}%`, tag: 'plain_text' } },
            { tag: 'action', actions: [{ tag: 'button', text: { content: '查看详情', tag: 'plain_text' }, url: item.url, type: 'default' }] }
          ]
        }
      })
    });
  }
}
```

---

## 4. API设计

### 4.1 REST API端点

| 端点 | 方法 | 描述 |
|------|------|------|
| `/api/keywords` | GET | 获取所有关键词 |
| `/api/keywords` | POST | 添加关键词 |
| `/api/keywords/[id]` | DELETE | 删除关键词 |
| `/api/feeds` | GET | 获取所有数据源 |
| `/api/feeds` | POST | 添加数据源 |
| `/api/feeds/[id]` | DELETE | 删除数据源 |
| `/api/feeds/[id]/test` | POST | 测试数据源连接 |
| `/api/hot-items` | GET | 获取热点列表 |
| `/api/hot-items/[id]` | GET | 获取热点详情 |
| `/api/monitor/run` | POST | 手动触发监控 |
| `/api/monitor/status` | GET | 获取监控状态 |
| `/api/notifications/history` | GET | 获取通知历史 |
| `/api/settings` | GET | 获取系统设置 |
| `/api/settings` | PUT | 更新系统设置 |

### 4.2 API响应格式

```typescript
// 统一响应格式
interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

// 分页响应
interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}
```

---

## 5. 前端设计

### 5.1 页面结构

```
┌──────────────────────────────────────────────────────────────┐
│  Header: Logo | 仪表盘 | 关键词 | 数据源 | 设置                │
├──────────────────────────────────────────────────────────────┤
│  ┌────────────┐  ┌─────────────────────────────────────────┐ │
│  │            │  │                                         │ │
│  │  侧边栏     │  │            主内容区                     │ │
│  │            │  │                                         │ │
│  │ - 状态卡片  │  │  ┌─────────┐ ┌─────────┐ ┌─────────┐   │ │
│  │ - 快捷操作  │  │  │  热点1  │ │  热点2  │ │  热点3  │   │ │
│  │ - 统计图表  │  │  └─────────┘ └─────────┘ └─────────┘   │ │
│  │            │  │                                         │ │
│  └────────────┘  └─────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

### 5.2 主题配置

```typescript
// tailwind.config.js
export default {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // 暗色主题 - 独特配色
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))'
        },
        // 强调色 - 科技感的青蓝色
        accent: {
          DEFAULT: 'hsl(190, 90%, 55%)',
          foreground: 'hsl(190, 90%, 15%)'
        }
      }
    }
  }
};
```

---

## 6. 定时任务设计

### 6.1 Cron配置

```typescript
// lib/monitor/scheduler.ts
import cron from 'node-cron';

class MonitorScheduler {
  private tasks: cron.ScheduledTask[] = [];

  // 每5分钟执行一次
  start() {
    const task = cron.schedule('*/5 * * * *', async () => {
      await this.runMonitor();
    }, { timezone: 'Asia/Shanghai' });

    this.tasks.push(task);
  }

  stop() {
    this.tasks.forEach(task => task.stop());
    this.tasks = [];
  }

  private async runMonitor() {
    const engine = new MonitorEngine();
    const config = await this.loadConfig();
    await engine.runCycle(config);
  }
}
```

---

## 7. Agent Skills设计

### 7.1 Skill定义

```typescript
// skills/hot-monitor-skill.ts

export const hotMonitorSkill = {
  name: 'hot_monitor',
  description: '监控和分析热点内容',
  version: '1.0.0',

  tools: [
    {
      name: 'search_hot',
      description: '搜索当前热点',
      parameters: {
        keyword: { type: 'string', description: '搜索关键词' },
        limit: { type: 'number', default: 10 }
      }
    },
    {
      name: 'add_keyword',
      description: '添加监控关键词',
      parameters: {
        word: { type: 'string', description: '关键词' }
      }
    },
    {
      name: 'get_trending',
      description: '获取趋势热点',
      parameters: {
        category: { type: 'string', description: '分类，如"AI编程"' },
        hours: { type: 'number', default: 24 }
      }
    },
    {
      name: 'check_alerts',
      description: '检查最新通知',
      parameters: {
        since: { type: 'string', description: 'ISO时间戳' }
      }
    }
  ]
};
```

### 7.2 API端点

```typescript
// app/api/skills/[action]/route.ts

export async function POST(
  request: Request,
  { params }: { params: { action: string } }
) {
  const { action } = params;
  const body = await request.json();

  switch (action) {
    case 'search_hot':
      return searchHot(body);
    case 'add_keyword':
      return addKeyword(body);
    case 'get_trending':
      return getTrending(body);
    case 'check_alerts':
      return checkAlerts(body);
    default:
      return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  }
}
```

---

## 8. 错误处理

### 8.1 错误类型

```typescript
// lib/errors.ts

export enum ErrorCode {
  // 通用错误
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
  INVALID_REQUEST = 'INVALID_REQUEST',

  // 数据源错误
  FEED_NOT_FOUND = 'FEED_NOT_FOUND',
  FEED_FETCH_FAILED = 'FEED_FETCH_FAILED',
  FEED_INVALID_CONFIG = 'FEED_INVALID_CONFIG',

  // AI服务错误
  AI_SERVICE_ERROR = 'AI_SERVICE_ERROR',
  AI_RATE_LIMIT = 'AI_RATE_LIMIT',

  // 通知错误
  NOTIFY_FAILED = 'NOTIFY_FAILED',
  NOTIFY_RATE_LIMIT = 'NOTIFY_RATE_LIMIT'
}

export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public statusCode: number = 500
  ) {
    super(message);
  }
}
```

---

## 9. 安全设计

### 9.1 API密钥管理

- 使用环境变量存储敏感信息
- 数据库中加密存储API密钥
- 提供密钥掩码显示

### 9.2 请求限流

```typescript
// middleware.ts
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '1 m')
});

export async function middleware(request: NextRequest) {
  const ip = request.ip ?? '127.0.0.1';
  const { success } = await ratelimit.limit(ip);

  if (!success) {
    return new Response('Too Many Requests', { status: 429 });
  }

  return NextResponse.next();
}
```

---

## 10. 部署方案

### 10.1 环境变量

```env
# .env.example
DATABASE_URL="file:./dev.db"

# OpenRouter
OPENROUTER_API_KEY="sk-or-..."

# 邮件配置
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"

# Webhook
WEBHOOK_DINGTALK=""
WEBHOOK_WECOM=""
WEBHOOK_FEISHU=""

# Twitter API
TWITTER_API_KEY=""

# 监控间隔（分钟）
MONITOR_INTERVAL="5"
```

### 10.2 Vercel配置

```json
// vercel.json
{
  "crons": [
    {
      "path": "/api/cron/monitor",
      "schedule": "*/5 * * * *"
    }
  ]
}
```

---

## 11. 监控与日志

### 11.1 日志策略

```typescript
// lib/logger.ts
export const logger = {
  info: (message: string, meta?: any) => {
    console.log(JSON.stringify({ level: 'info', message, ...meta }));
  },
  error: (message: string, error?: any) => {
    console.error(JSON.stringify({ level: 'error', message, error: error?.message }));
  }
};
```

### 11.2 健康检查

```typescript
// app/api/health/route.ts
export async function GET() {
  const checks = {
    database: await checkDatabase(),
    openrouter: await checkOpenRouter(),
    feeds: await checkFeeds()
  };

  const healthy = Object.values(checks).every(v => v === true);

  return NextResponse.json({
    status: healthy ? 'healthy' : 'unhealthy',
    checks,
    timestamp: new Date().toISOString()
  }, { status: healthy ? 200 : 503 });
}
```

---

## 12. 版本规划

### v1.0 (MVP)
- [x] 关键词管理
- [x] RSS数据源
- [x] 基础AI分析
- [x] 邮件通知
- [x] 基础前端界面

### v1.1
- [ ] Twitter数据源
- [ ] 网页爬虫
- [ ] Webhook通知
- [ ] 通知历史

### v1.2
- [ ] Agent Skills封装
- [ ] 高级AI分析
- [ ] 热点趋势图
- [ ] 热点收藏

### v2.0
- [ ] 多用户支持
- [ ] 协作功能
- [ ] 移动端App
- [ ] API开放平台
