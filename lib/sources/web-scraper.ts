import * as cheerio from 'cheerio';
import { chromium } from 'playwright';
import Bottleneck from 'bottleneck';
import type { SourceAdapter, RawItem, FetchResult, FeedType } from './base';

export interface WebScraperConfig {
  urls: string[];
  name?: string;
  concurrency?: number;
  requestsPerSecond?: number;
}

export class WebScraperAdapter implements SourceAdapter {
  private limiter: Bottleneck;

  constructor(private config: WebScraperConfig) {
    // 频率限制器：避免被封
    this.limiter = new Bottleneck({
      reservoir: config.requestsPerSecond || 2,
      reservoirRefreshAmount: config.requestsPerSecond || 2,
      reservoirRefreshInterval: 1000,
      maxConcurrent: config.concurrency || 2,
      minTime: 500,
    });
  }

  getName(): string {
    return this.config.name || 'Web Scraper';
  }

  validateConfig(config: WebScraperConfig): boolean {
    return !!(config.urls && config.urls.length > 0);
  }

  async fetch(): Promise<FetchResult> {
    try {
      const tasks = this.config.urls.map(url =>
        this.limiter.schedule(() => this.fetchOne(url))
      );

      const results = await Promise.allSettled(tasks);

      const items: RawItem[] = results
        .filter((r): r is PromiseFulfilledResult<RawItem> => r.status === 'fulfilled')
        .map(r => r.value);

      return {
        items,
        source: this.getName(),
        feedType: 'WEB_SCRAPER' as FeedType,
      };
    } catch (error) {
      return {
        items: [],
        source: this.getName(),
        feedType: 'WEB_SCRAPER' as FeedType,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private async fetchOne(url: string): Promise<RawItem> {
    // 先尝试Cheerio（快速）
    try {
      return await this.fetchWithCheerio(url);
    } catch {
      // 降级到Playwright（支持JS渲染）
      return await this.fetchWithPlaywright(url);
    }
  }

  private async fetchWithCheerio(url: string): Promise<RawItem> {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // 提取标题
    const title = $('title').text() ||
                  $('h1').first().text() ||
                  $('meta[property="og:title"]').attr('content') ||
                  'Untitled';

    // 提取主要内容
    const content = $('article').text() ||
                    $('main').text() ||
                    $('.content').text() ||
                    $('body').text().substring(0, 500);

    return {
      title: title.trim(),
      url,
      content: content.substring(0, 500),
    };
  }

  private async fetchWithPlaywright(url: string): Promise<RawItem> {
    const browser = await chromium.launch({
      headless: true,
    });

    try {
      const page = await browser.newPage();
      await page.goto(url, {
        waitUntil: 'networkidle',
        timeout: 30000,
      });

      const title = await page.title();
      const content = await page.locator('body').textContent() || '';

      return {
        title,
        url,
        content: content.substring(0, 500),
      };
    } finally {
      await browser.close();
    }
  }
}

export function createWebScraperAdapter(config: WebScraperConfig): WebScraperAdapter {
  return new WebScraperAdapter(config);
}
