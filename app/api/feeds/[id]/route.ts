import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// PATCH /api/feeds/[id] - 更新数据源
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, url, type, config, active } = body;

    const feed = await prisma.feed.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(url !== undefined && { url }),
        ...(type !== undefined && { type }),
        ...(config !== undefined && { config: JSON.stringify(config) }),
        ...(active !== undefined && { active }),
      },
    });

    return NextResponse.json({ success: true, data: feed });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: 'UPDATE_ERROR', message: '更新数据源失败' } },
      { status: 500 }
    );
  }
}

// DELETE /api/feeds/[id] - 删除数据源
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await prisma.feed.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: 'DELETE_ERROR', message: '删除数据源失败' } },
      { status: 500 }
    );
  }
}
