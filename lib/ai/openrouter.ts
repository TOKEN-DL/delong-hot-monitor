import OpenAI from 'openai';

// 分析结果接口
export interface AnalysisResult {
  score: number;        // 相关性 0-1
  isReal: boolean;      // 真实性
  reason: string;       // 分析原因
  matchedKeywords: string[];
}

// 批量分析输入
export interface BatchAnalysisItem {
  title: string;
  url: string;
  content?: string;
}

export class OpenRouterService {
  private client: OpenAI;

  constructor() {
    if (!process.env.OPENROUTER_API_KEY) {
      throw new Error('OPENROUTER_API_KEY is not set');
    }

    this.client = new OpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: process.env.OPENROUTER_API_KEY,
      defaultHeaders: {
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        'X-OpenRouter-Title': 'Hot Monitor',
        'X-OpenRouter-Version': '1.0.0',
      },
    });
  }

  /**
   * 批量分析内容与关键词的相关性
   */
  async batchAnalyze(
    items: BatchAnalysisItem[],
    keywords: string[]
  ): Promise<Map<string, AnalysisResult>> {
    const results = new Map<string, AnalysisResult>();

    // 分批处理，每批10条
    const batchSize = 10;
    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      const batchResults = await this.analyzeBatch(batch, keywords);

      for (const [url, result] of Object.entries(batchResults)) {
        results.set(url, result);
      }
    }

    return results;
  }

  /**
   * 分析一批内容
   */
  private async analyzeBatch(
    items: BatchAnalysisItem[],
    keywords: string[]
  ): Promise<Record<string, AnalysisResult>> {
    const prompt = this.buildPrompt(items, keywords);

    try {
      const response = await this.client.chat.completions.create({
        model: 'qwen/qwen3.5-flash-02-23', // 千问 Flash 模型（快速且便宜）
        messages: [
          {
            role: 'system',
            content: '你是一个专业的内容分析专家，擅长判断内容的相关性和真实性。请严格按照JSON格式返回结果。',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('Empty response from AI');
      }

      const parsed = JSON.parse(content);
      return this.mapAnalysisToItems(items, parsed);
    } catch (error) {
      console.error('AI analysis error:', error);
      // 返回默认结果
      return this.getDefaultResults(items);
    }
  }

  /**
   * 构建分析提示词
   */
  private buildPrompt(items: BatchAnalysisItem[], keywords: string[]): string {
    return `你是一个热点内容分析专家。请分析以下内容与关键词的相关性，并判断内容的真实性。

关键词: ${keywords.join(', ')}

请分析以下${items.length}条内容，返回JSON格式：
${items.map((item, i) => `
${i + 1}. 标题: ${item.title}
   链接: ${item.url}
   摘要: ${item.content?.substring(0, 200) || '无'}`).join('')}

返回格式（必须是有效的JSON）：
{
  "results": [
    {
      "index": 1,
      "score": 0.85,
      "isReal": true,
      "reason": "内容与关键词高度相关，且来源可靠",
      "matchedKeywords": ["关键词1", "关键词2"]
    }
  ]
}

评分标准：
- 0.9-1.0: 高度相关，内容与关键词完全匹配
- 0.7-0.9: 相关性较强，内容涉及关键词
- 0.5-0.7: 有一定相关性
- 0.3-0.5: 弱相关
- 0-0.3: 不相关

真实性判断标准：
- ✅ 真实内容：有实质信息、来源可靠、不是明显的广告或标题党
- ❌ 虚假内容：标题党、软文广告、信息空洞、来源可疑`;
  }

  /**
   * 将AI结果映射到items
   */
  private mapAnalysisToItems(
    items: BatchAnalysisItem[],
    analysis: { results: Array<{ index: number; score: number; isReal: boolean; reason: string; matchedKeywords: string[] }> }
  ): Record<string, AnalysisResult> {
    const results: Record<string, AnalysisResult> = {};

    for (const result of analysis.results || []) {
      const item = items[result.index - 1];
      if (item) {
        results[item.url] = {
          score: result.score,
          isReal: result.isReal,
          reason: result.reason,
          matchedKeywords: result.matchedKeywords || [],
        };
      }
    }

    // 填充缺失的结果
    for (const item of items) {
      if (!results[item.url]) {
        results[item.url] = {
          score: 0,
          isReal: true,
          reason: '未能分析',
          matchedKeywords: [],
        };
      }
    }

    return results;
  }

  /**
   * 获取默认结果（降级处理）
   */
  private getDefaultResults(items: BatchAnalysisItem[]): Record<string, AnalysisResult> {
    const results: Record<string, AnalysisResult> = {};
    for (const item of items) {
      results[item.url] = {
        score: 0.5,
        isReal: true,
        reason: 'AI服务暂时不可用，使用默认评分',
        matchedKeywords: [],
      };
    }
    return results;
  }

  /**
   * 单条内容分析（用于实时验证）
   */
  async analyzeSingle(item: BatchAnalysisItem, keywords: string[]): Promise<AnalysisResult> {
    const results = await this.batchAnalyze([item], keywords);
    return results.get(item.url) || {
      score: 0,
      isReal: true,
      reason: '分析失败',
      matchedKeywords: [],
    };
  }
}

// 单例实例
let openRouterService: OpenRouterService | null = null;

export function getOpenRouterService(): OpenRouterService {
  if (!openRouterService) {
    openRouterService = new OpenRouterService();
  }
  return openRouterService;
}
