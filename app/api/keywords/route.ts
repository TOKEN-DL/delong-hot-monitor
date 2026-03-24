import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/keywords - 获取所有关键词
export async function GET() {
  try {
    const keywords = await prisma.keyword.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, data: keywords });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: 'FETCH_ERROR', message: '获取关键词失败' } },
      { status: 500 }
    );
  }
}

// POST /api/keywords - 添加关键词
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { word, description, group } = body;

    if (!word || typeof word !== 'string') {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_INPUT', message: '关键词不能为空' } },
        { status: 400 }
      );
    }

    const keyword = await prisma.keyword.create({
      data: {
        word: word.trim(),
        description,
        group,
        active: true,
      },
    });

    return NextResponse.json({ success: true, data: keyword }, { status: 201 });
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json(
        { success: false, error: { code: 'DUPLICATE', message: '关键词已存在' } },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { success: false, error: { code: 'CREATE_ERROR', message: '添加关键词失败' } },
      { status: 500 }
    );
  }
}
