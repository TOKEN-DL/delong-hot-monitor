import { NextRequest, NextResponse } from 'next/server';
import { getMonitorEngine } from '@/lib/monitor/engine';

// POST /api/monitor - 手动触发监控
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const engine = getMonitorEngine();

    const result = await engine.runCycle(body);

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'MONITOR_ERROR', message: error instanceof Error ? error.message : '监控执行失败' },
      },
      { status: 500 }
    );
  }
}

// GET /api/monitor/status - 获取监控状态
export async function GET() {
  try {
    const { prisma } = await import('@/lib/prisma');

    const [keywordCount, feedCount, itemCount, lastItem] = await Promise.all([
      prisma.keyword.count({ where: { active: true } }),
      prisma.feed.count({ where: { active: true } }),
      prisma.hotItem.count(),
      prisma.hotItem.findFirst({
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        activeKeywords: keywordCount,
        activeFeeds: feedCount,
        totalItems: itemCount,
        lastRunAt: lastItem?.createdAt || null,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: 'STATUS_ERROR', message: '获取状态失败' } },
      { status: 500 }
    );
  }
}
