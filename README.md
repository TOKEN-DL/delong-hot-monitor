# 🔥 Hot Monitor

AI驱动的智能热点监控工具 - 第一时间发现行业热点，无需手动搜索。

## ✨ 功能特性

- **多数据源聚合**: 支持RSS订阅、Twitter/X API、网页爬虫等多种数据源
- **AI智能分析**: 使用OpenRouter集成多种AI模型，分析内容相关性和真实性
- **多渠道通知**: 支持邮件、钉钉、企业微信、飞书等通知方式
- **Agent Skills**: 可作为AI Agent技能被其他系统调用

## 🚀 快速开始

### 环境要求

- Node.js 18+
- npm 或 yarn

### 安装

```bash
# 克隆项目
cd delong-hot-monitor

# 安装依赖
npm install

# 初始化数据库
npm run db:push

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入必要的配置

# 启动开发服务器
npm run dev
```

访问 http://localhost:3000

## ⚙️ 配置说明

### 必需配置

```env
# 数据库
DATABASE_URL="file:./dev.db"

# OpenRouter AI服务（必需）
OPENROUTER_API_KEY="sk-or-..."
```

### 可选配置

```env
# 邮件通知
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"
EMAIL_TO="your-email@example.com"

# Webhook通知
WEBHOOK_DINGTALK="https://oapi.dingtalk.com/robot/send?access_token=..."
WEBHOOK_WECOM="https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=..."
WEBHOOK_FEISHU="https://open.feishu.cn/open-apis/bot/v2/hook/..."

# Twitter API
TWITTER_API_KEY="your-twitterapi-io-key"
```

## 📖 使用指南

### 1. 添加关键词

在"关键词管理"页面添加你要监控的关键词，如：
- AI编程
- Claude
- GPT-4

### 2. 添加数据源

在"数据源管理"页面添加数据源：
- **RSS**: 添加博客、新闻网站的RSS链接
- **Twitter**: 输入搜索查询，如 `AI programming OR Claude`
- **网页爬虫**: 输入要监控的网站URL

### 3. 运行监控

点击仪表盘上的"立即运行"按钮，或等待定时任务自动执行。

### 4. 查看热点

在仪表盘查看发现的热点，按相关性排序。

## 🤖 Agent Skills API

其他AI系统可以通过API调用本工具的能力：

```bash
# 获取技能列表
curl http://localhost:3000/api/skills

# 搜索热点
curl -X POST http://localhost:3000/api/skills \
  -H "Content-Type: application/json" \
  -d '{"action": "search_hot", "params": {"keyword": "AI", "limit": 5}}'

# 添加关键词
curl -X POST http://localhost:3000/api/skills \
  -H "Content-Type: application/json" \
  -d '{"action": "add_keyword", "params": {"word": "新关键词"}}'

# 获取趋势热点
curl -X POST http://localhost:3000/api/skills \
  -H "Content-Type: application/json" \
  -d '{"action": "get_trending", "params": {"hours": 12}}'

# 运行监控
curl -X POST http://localhost:3000/api/skills \
  -H "Content-Type: application/json" \
  -d '{"action": "run_monitor"}'
```

## 📁 项目结构

```
delong-hot-monitor/
├── app/                      # Next.js App Router
│   ├── api/                  # API路由
│   │   ├── keywords/         # 关键词CRUD
│   │   ├── feeds/            # 数据源管理
│   │   ├── monitor/          # 监控API
│   │   ├── hot-items/        # 热点列表
│   │   ├── notifications/    # 通知历史
│   │   └── skills/           # Agent Skills
│   └── dashboard/            # 前端页面
├── components/ui/            # shadcn/ui组件
├── lib/                      # 核心逻辑
│   ├── ai/                   # OpenRouter集成
│   ├── monitor/              # 监控引擎
│   ├── sources/              # 数据源适配器
│   └── notify/               # 通知服务
├── prisma/                   # 数据库Schema
└── skills/                   # Agent Skills定义
```

## 🛠️ 技术栈

- **前端**: Next.js 15, React 19, Tailwind CSS, shadcn/ui
- **后端**: Next.js API Routes, Prisma ORM
- **数据库**: SQLite (开发) / PostgreSQL (生产)
- **AI**: OpenRouter (支持Claude、GPT等多模型)
- **数据源**: RSS Parser, TwitterAPI.io, Cheerio, Playwright

## 📝 开发命令

```bash
# 开发
npm run dev

# 构建
npm run build

# 启动生产服务器
npm start

# 数据库操作
npm run db:generate    # 生成Prisma客户端
npm run db:push       # 推送Schema到数据库
npm run db:studio     # 打开数据库管理界面

# 代码检查
npm run lint
```

## 📄 文档

- [需求文档](./docs/requirements.md)
- [方案设计](./docs/design.md)
- [选型说明](./docs/tech-stack.md)

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交Issue和Pull Request！

---

**Made with ❤️ by AI编程博主**
