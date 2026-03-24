import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/feeds - 获取所有数据源
export async function GET() {
  try {
    const feeds = await prisma.feed.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, data: feeds });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: 'FETCH_ERROR', message: '获取数据源失败' } },
      { status: 500 }
    );
  }
}

// POST /api/feeds - 添加数据源
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, url, type, config } = body;

    if (!name || !url || !type) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_INPUT', message: '缺少必填字段' } },
        { status: 400 }
      );
    }

    const validTypes = ['RSS', 'TWITTER', 'WEB_SCRAPER', 'API'];
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_TYPE', message: '无效的数据源类型' } },
        { status: 400 }
      );
    }

    const feed = await prisma.feed.create({
      data: {
        name,
        url,
        type,
        config: config ? JSON.stringify(config) : null,
        active: true,
      },
    });

    return NextResponse.json({ success: true, data: feed }, { status: 201 });
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json(
        { success: false, error: { code: 'DUPLICATE', message: '数据源URL已存在' } },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { success: false, error: { code: 'CREATE_ERROR', message: '添加数据源失败' } },
      { status: 500 }
    );
  }
}
