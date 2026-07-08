import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ channelId: string; postId: string; replyId: string }> }
) {
  const { replyId } = await params;
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

    // Manual cascade: Delete child replies before deleting this reply
    await prisma.reply.deleteMany({ where: { parentReplyId: replyId } });
    await prisma.reply.delete({ where: { id: replyId } });

    return NextResponse.json({ message: 'Deleted' });
  } catch (error) { return NextResponse.json({ error: 'Failed' }, { status: 500 }); }
}