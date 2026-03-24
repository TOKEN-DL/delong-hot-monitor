// 数据源基础类型定义

export type FeedType = 'RSS' | 'TWITTER' | 'WEB_SCRAPER' | 'API';

export interface RawItem {
  title: string;
  url: string;
  content?: string;
  publishedAt?: Date;
  metadata?: Record<string, any>;
}

export interface FetchResult {
  items: RawItem[];
  source: string;
  feedType: FeedType;
  error?: string;
}

export interface SourceAdapter {
  /**
   * 获取内容
   */
  fetch(): Promise<FetchResult>;

  /**
   * 验证配置
   */
  validateConfig(config: any): boolean;

  /**
   * 获取适配器名称
   */
  getName(): string;
}
