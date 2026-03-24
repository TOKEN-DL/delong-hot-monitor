import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/hot-items - 获取热点列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const minScore = parseFloat(searchParams.get('minScore') || '0');
    const source = searchParams.get('source');

    const skip = (page - 1) * limit;

    const where: any = {
      aiScore: { gte: minScore },
    };

    if (source) {
      where.source = source;
    }

    const [items, total] = await Promise.all([
      prisma.hotItem.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.hotItem.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: items,
      pagination: {
        page,
        pageSize: limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: 'FETCH_ERROR', message: '获取热点列表失败' } },
      { status: 500 }
    );
  }
}
