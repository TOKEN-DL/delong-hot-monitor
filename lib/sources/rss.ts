import Parser from 'rss-parser';
import type { SourceAdapter, RawItem, FetchResult, FeedType } from './base';

export interface RSSConfig {
  url: string;
  name?: string;
}

export class RSSAdapter implements SourceAdapter {
  private parser: Parser;

  constructor(private config: RSSConfig) {
    this.parser = new Parser({
      timeout: 10000,
      customFields: {
        item: ['pubDate', 'content:encoded', 'description', 'author'],
      },
    });
  }

  getName(): string {
    return this.config.name || 'RSS Source';
  }

  validateConfig(config: RSSConfig): boolean {
    try {
      if (!config.url) return false;
      new URL(config.url);
      return config.url.includes('http');
    } catch {
      return false;
    }
  }

  async fetch(): Promise<FetchResult> {
    try {
      const feed = await this.parser.parseURL(this.config.url);

      const items: RawItem[] = (feed.items || []).map(item => ({
        title: item.title || 'Untitled',
        url: item.link || '',
        content: item['content:encoded'] || item.description || '',
        publishedAt: item.pubDate ? new Date(item.pubDate) : undefined,
        metadata: {
          author: item.author || feed.title,
          sourceName: feed.title,
        },
      }));

      return {
        items,
        source: this.getName(),
        feedType: 'RSS' as FeedType,
      };
    } catch (error) {
      return {
        items: [],
        source: this.getName(),
        feedType: 'RSS' as FeedType,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

export function createRSSAdapter(config: RSSConfig): RSSAdapter {
  return new RSSAdapter(config);
}
