/**
 * Hot Monitor - Agent Skills Definition
 *
 * 这个技能可以被其他AI系统调用，提供热点监控能力
 */

export const hotMonitorSkill = {
  name: 'hot_monitor',
  displayName: '热点监控工具',
  version: '1.0.0',
  description: 'AI驱动的智能热点监控工具，支持RSS、Twitter、网页爬虫等多数据源聚合',

  // API端点
  endpoint: '/api/skills',

  // 可用的工具
  tools: [
    {
      name: 'search_hot',
      displayName: '搜索热点',
      description: '搜索数据库中的热点内容，支持关键词过滤',
      parameters: {
        keyword: {
          type: 'string',
          description: '搜索关键词（可选）',
          required: false,
        },
        limit: {
          type: 'number',
          description: '返回数量，默认10',
          default: 10,
          required: false,
        },
      },
      response: {
        type: 'array',
        items: {
          title: 'string',
          url: 'string',
          source: 'string',
          relevance: 'number', // 0-1
          createdAt: 'string',
        },
      },
    },
    {
      name: 'add_keyword',
      displayName: '添加关键词',
      description: '添加一个新的监控关键词',
      parameters: {
        word: {
          type: 'string',
          description: '要监控的关键词',
          required: true,
        },
        description: {
          type: 'string',
          description: '关键词描述（可选）',
          required: false,
        },
      },
      response: {
        id: 'string',
        word: 'string',
      },
    },
    {
      name: 'get_trending',
      displayName: '获取趋势热点',
      description: '获取最近N小时内相关性最高的热点',
      parameters: {
        hours: {
          type: 'number',
          description: '时间范围（小时），默认24',
          default: 24,
          required: false,
        },
        limit: {
          type: 'number',
          description: '返回数量，默认10',
          default: 10,
          required: false,
        },
      },
      response: {
        type: 'array',
        items: {
          title: 'string',
          url: 'string',
          source: 'string',
          relevance: 'number',
          createdAt: 'string',
        },
      },
    },
    {
      name: 'run_monitor',
      displayName: '运行监控',
      description: '手动执行一次完整的监控周期，包括抓取、分析、通知',
      parameters: {},
      response: {
        itemsProcessed: 'number',
        itemsStored: 'number',
        notificationsSent: 'number',
        errors: 'array',
      },
    },
  ],

  // 使用示例
  examples: [
    {
      description: '搜索AI相关的热点',
      action: 'search_hot',
      params: { keyword: 'AI', limit: 5 },
    },
    {
      description: '添加新的监控关键词',
      action: 'add_keyword',
      params: { word: 'Claude 3.5', description: 'Claude 3.5相关动态' },
    },
    {
      description: '获取最近12小时的趋势热点',
      action: 'get_trending',
      params: { hours: 12, limit: 10 },
    },
    {
      description: '立即运行监控',
      action: 'run_monitor',
      params: {},
    },
  ],

  // 配置要求
  config: {
    env: [
      'DATABASE_URL',
      'OPENROUTER_API_KEY',
      'SMTP_HOST',
      'SMTP_PORT',
      'SMTP_USER',
      'SMTP_PASS',
      'EMAIL_TO',
      'WEBHOOK_DINGTALK',
      'WEBHOOK_WECOM',
      'WEBHOOK_FEISHU',
      'TWITTER_API_KEY',
    ],
  },
};

// 导出工具函数供其他系统使用
export async function callHotMonitorSkill(
  action: string,
  params: Record<string, any> = {}
) {
  const response = await fetch('/api/skills', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, params }),
  });

  return response.json();
}
