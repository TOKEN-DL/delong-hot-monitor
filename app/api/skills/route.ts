import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOpenRouterService } from '@/lib/ai/openrouter';
import type { BatchAnalysisItem } from '@/lib/ai/openrouter';

// Agent Skills API - 供其他AI系统调用

// GET /api/skills - 获取技能列表
export async function GET() {
  return NextResponse.json({
    name: 'hot_monitor',
    version: '1.0.0',
    description: 'AI驱动的热点监控工具',
    skills: [
      {
        name: 'search_hot',
        description: '搜索当前热点',
        parameters: {
          keyword: { type: 'string', description: '搜索关键词' },
          limit: { type: 'number', default: 10, description: '返回数量' },
        },
      },
      {
        name: 'add_keyword',
        description: '添加监控关键词',
        parameters: {
          word: { type: 'string', description: '关键词' },
          description: { type: 'string', description: '描述（可选）' },
        },
      },
      {
        name: 'get_trending',
        description: '获取趋势热点',
        parameters: {
          hours: { type: 'number', default: 24, description: '最近N小时' },
          limit: { type: 'number', default: 10, description: '返回数量' },
        },
      },
      {
        name: 'run_monitor',
        description: '手动执行一次监控',
        parameters: {},
      },
    ],
  });
}

// POST /api/skills - 执行技能
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, params } = body;

    switch (action) {
      case 'search_hot':
        return await searchHot(params);
      case 'add_keyword':
        return await addKeyword(params);
      case 'get_trending':
        return await getTrending(params);
      case 'run_monitor':
        return await runMonitor();
      default:
        return NextResponse.json(
          { success: false, error: { code: 'UNKNOWN_ACTION', message: `Unknown action: ${action}` } },
          { status: 400 }
        );
    }
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: 'EXECUTION_ERROR', message: String(error) } },
      { status: 500 }
    );
  }
}

// 搜索热点
async function searchHot(params: { keyword?: string; limit?: number }) {
  const { keyword, limit = 10 } = params;

  const where: any = {};
  if (keyword) {
    where.OR = [
      { title: { contains: keyword } },
      { content: { contains: keyword } },
    ];
  }

  const items = await prisma.hotItem.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  return NextResponse.json({
    success: true,
    data: items.map(item => ({
      title: item.title,
      url: item.url,
      source: item.source,
      relevance: item.aiScore,
      createdAt: item.createdAt,
    })),
  });
}

// 添加关键词
async function addKeyword(params: { word: string; description?: string }) {
  const { word, description } = params;

  if (!word) {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_INPUT', message: '关键词不能为空' } },
      { status: 400 }
    );
  }

  try {
    const keyword = await prisma.keyword.create({
      data: {
        word: word.trim(),
        description,
        active: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: { id: keyword.id, word: keyword.word },
    });
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json(
        { success: false, error: { code: 'DUPLICATE', message: '关键词已存在' } },
        { status: 409 }
      );
    }
    throw error;
  }
}

// 获取趋势热点
async function getTrending(params: { hours?: number; limit?: number }) {
  const { hours = 24, limit = 10 } = params;
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);

  const items = await prisma.hotItem.findMany({
    where: {
      createdAt: { gte: since },
      aiScore: { gte: 0.6 },
    },
    orderBy: [{ aiScore: 'desc' }, { createdAt: 'desc' }],
    take: limit,
  });

  return NextResponse.json({
    success: true,
    data: items.map(item => ({
      title: item.title,
      url: item.url,
      source: item.source,
      relevance: item.aiScore,
      createdAt: item.createdAt,
    })),
  });
}

// 运行监控
async function runMonitor() {
  const { getMonitorEngine } = await import('@/lib/monitor/engine');
  const engine = getMonitorEngine();

  const result = await engine.runCycle();

  return NextResponse.json({
    success: true,
    data: {
      itemsProcessed: result.itemsProcessed,
      itemsStored: result.itemsStored,
      notificationsSent: result.notificationsSent,
      errors: result.errors,
    },
  });
}
