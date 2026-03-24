import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// PATCH /api/keywords/[id] - 更新关键词
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { word, description, group, active } = body;

    const keyword = await prisma.keyword.update({
      where: { id },
      data: {
        ...(word !== undefined && { word: word.trim() }),
        ...(description !== undefined && { description }),
        ...(group !== undefined && { group }),
        ...(active !== undefined && { active }),
      },
    });

    return NextResponse.json({ success: true, data: keyword });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: 'UPDATE_ERROR', message: '更新关键词失败' } },
      { status: 500 }
    );
  }
}

// DELETE /api/keywords/[id] - 删除关键词
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    await prisma.keyword.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: 'DELETE_ERROR', message: '删除关键词失败' } },
      { status: 500 }
    );
  }
}
