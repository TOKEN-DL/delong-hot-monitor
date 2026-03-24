import type { SourceAdapter, RawItem, FetchResult, FeedType } from './base';

export interface TwitterConfig {
  apiKey: string;
  query: string;
  name?: string;
}

interface TwitterResponse {
  tweets?: TwitterTweet[];
  has_next_page?: boolean;
  next_cursor?: string;
}

interface TwitterTweet {
  id: string;
  text?: string;
  created_at?: string;
  author_name?: string;
  author_username?: string;
  likes?: number;
  retweets?: number;
  replies?: number;
  views?: number;
}

export class TwitterAdapter implements SourceAdapter {
  private baseUrl = 'https://api.twitterapi.io/twitter/tweet/advanced_search';

  constructor(private config: TwitterConfig) {}

  getName(): string {
    return this.config.name || `Twitter: ${this.config.query}`;
  }

  validateConfig(config: TwitterConfig): boolean {
    return !!(config.apiKey && config.query);
  }

  async fetch(): Promise<FetchResult> {
    try {
      const params = new URLSearchParams({
        query: this.config.query,
        queryType: 'Latest',
      });

      const response = await fetch(
        `${this.baseUrl}?${params.toString()}`,
        {
          headers: {
            'x-api-key': this.config.apiKey,
          },
          signal: AbortSignal.timeout(30000),
        }
      );

      if (!response.ok) {
        throw new Error(`Twitter API error: ${response.status} ${response.statusText}`);
      }

      const data: TwitterResponse = await response.json();

      const items: RawItem[] = (data.tweets || []).map(tweet => ({
        title: tweet.text?.substring(0, 100) + (tweet.text?.length > 100 ? '...' : '') || '',
        url: `https://twitter.com/i/web/status/${tweet.id}`,
        content: tweet.text,
        publishedAt: tweet.created_at ? new Date(tweet.created_at) : undefined,
        metadata: {
          author: tweet.author_name,
          username: tweet.author_username,
          likes: tweet.likes,
          retweets: tweet.retweets,
          replies: tweet.replies,
          views: tweet.views,
        },
      }));

      return {
        items,
        source: this.getName(),
        feedType: 'TWITTER' as FeedType,
      };
    } catch (error) {
      return {
        items: [],
        source: this.getName(),
        feedType: 'TWITTER' as FeedType,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

export function createTwitterAdapter(config: TwitterConfig): TwitterAdapter {
  return new TwitterAdapter(config);
}
