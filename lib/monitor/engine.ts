import { prisma } from '@/lib/prisma';
import { getOpenRouterService } from '@/lib/ai/openrouter';
import type { RawItem, FeedType } from '@/lib/sources/base';
import { createRSSAdapter } from '@/lib/sources/rss';
import { createTwitterAdapter } from '@/lib/sources/twitter';
import { createWebScraperAdapter } from '@/lib/sources/web-scraper';
import { Notifier } from '@/lib/notify/notifier';

export interface MonitorConfig {
  interval?: number; // 监控间隔（分钟）
  keywords?: string[];
  feeds?: Array<{
    id: string;
    name: string;
    url: string;
    type: string;
    config?: string;
  }>;
}

export interface MonitorResult {
  success: boolean;
  itemsProcessed: number;
  itemsStored: number;
  notificationsSent: number;
  errors: string[];
}

export class MonitorEngine {
  private notifier: Notifier;

  constructor() {
    this.notifier = new Notifier();
  }

  /**
   * 执行一次完整的监控周期
   */
  async runCycle(config?: MonitorConfig): Promise<MonitorResult> {
    const result: MonitorResult = {
      success: true,
      itemsProcessed: 0,
      itemsStored: 0,
      notificationsSent: 0,
      errors: [],
    };

    try {
      // 1. 获取活跃的关键词和数据源
      const keywords = config?.keywords ||
        (await prisma.keyword.findMany({
          where: { active: true },
          select: { word: true },
        })).map(k => k.word);

      const feeds = config?.feeds ||
        (await prisma.feed.findMany({
          where: { active: true },
        }));

      if (keywords.length === 0) {
        result.errors.push('没有活跃的关键词');
        return result;
      }

      if (feeds.length === 0) {
        result.errors.push('没有活跃的数据源');
        return result;
      }

      // 2. 并行抓取所有数据源
      const fetchResults = await this.fetchAllSources(feeds);
      result.itemsProcessed = fetchResults.reduce((sum, r) => sum + r.items.length, 0);

      // 3. 去重
      const uniqueItems = this.deduplicateItems(fetchResults);

      // 4. 过滤已存在的URL
      const newItems = await this.filterNewItems(uniqueItems);

      if (newItems.length === 0) {
        return result;
      }

      // 5. AI分析
      const analyzedItems = await this.analyzeWithAI(newItems, keywords);

      // 6. 过滤高相关性内容
      const relevantItems = analyzedItems.filter(item =>
        item.aiScore >= 0.5 && item.isReal !== false
      );

      // 7. 存储到数据库
      for (const item of relevantItems) {
        await this.storeItem(item);
      }
      result.itemsStored = relevantItems.length;

      // 8. 发送通知
      const notified = await this.notifier.sendBatch(relevantItems);
      result.notificationsSent = notified;

    } catch (error) {
      result.success = false;
      result.errors.push(error instanceof Error ? error.message : 'Unknown error');
    }

    return result;
  }

  /**
   * 抓取所有数据源
   */
  private async fetchAllSources(
    feeds: Array<{ id: string; name: string; url: string; type: string; config?: string }>
  ) {
    const adapters = feeds.map(feed => this.createAdapter(feed));

    const results = await Promise.allSettled(
      adapters.map(async adapter => {
        try {
          return await adapter.fetch();
        } catch (error) {
          return {
            items: [],
            source: adapter.getName(),
            feedType: 'RSS' as FeedType,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      })
    );

    return results
      .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
      .map(r => r.value);
  }

  /**
   * 创建适配器实例
   */
  private createAdapter(feed: { id: string; name: string; url: string; type: string; config?: string }) {
    const feedConfig = feed.config ? JSON.parse(feed.config) : {};

    switch (feed.type) {
      case 'RSS':
        return createRSSAdapter({ url: feed.url, name: feed.name });
      case 'TWITTER':
        return createTwitterAdapter({
          apiKey: feedConfig.apiKey || process.env.TWITTER_API_KEY || '',
          query: feedConfig.query || feed.url,
          name: feed.name,
        });
      case 'WEB_SCRAPER':
        return createWebScraperAdapter({
          urls: feedConfig.urls || [feed.url],
          name: feed.name,
        });
      default:
        throw new Error(`Unknown feed type: ${feed.type}`);
    }
  }

  /**
   * 去重（基于URL）
   */
  private deduplicateItems(fetchResults: Array<{ items: RawItem[] }>): RawItem[] {
    const seen = new Set<string>();
    const unique: RawItem[] = [];

    for (const result of fetchResults) {
      for (const item of result.items) {
        if (!seen.has(item.url)) {
          seen.add(item.url);
          unique.push(item);
        }
      }
    }

    return unique;
  }

  /**
   * 过滤已存在的URL
   */
  private async filterNewItems(items: RawItem[]): Promise<RawItem[]> {
    const urls = items.map(i => i.url);
    const existing = await prisma.hotItem.findMany({
      where: { url: { in: urls } },
      select: { url: true },
    });

    const existingUrls = new Set(existing.map(e => e.url));
    return items.filter(i => !existingUrls.has(i.url));
  }

  /**
   * AI分析
   */
  private async analyzeWithAI(items: RawItem[], keywords: string[]) {
    const aiService = getOpenRouterService();
    const analysisMap = await aiService.batchAnalyze(items, keywords);

    return items.map(item => {
      const analysis = analysisMap.get(item.url);
      return {
        ...item,
        aiScore: analysis?.score || 0,
        isReal: analysis?.isReal ?? true,
        aiAnalysis: analysis?.reason,
        matchedKeywords: JSON.stringify(analysis?.matchedKeywords || []),
      };
    });
  }

  /**
   * 存储单条热点
   */
  private async storeItem(item: any) {
    await prisma.hotItem.create({
      data: {
        title: item.title,
        url: item.url,
        content: item.content,
        source: item.source || 'Unknown',
        feedType: item.feedType,
        aiScore: item.aiScore,
        isReal: item.isReal,
        aiAnalysis: item.aiAnalysis,
        matchedKeywords: item.matchedKeywords,
        publishedAt: item.publishedAt,
      },
    });
  }
}

// 单例实例
let monitorEngine: MonitorEngine | null = null;

export function getMonitorEngine(): MonitorEngine {
  if (!monitorEngine) {
    monitorEngine = new MonitorEngine();
  }
  return monitorEngine;
}
