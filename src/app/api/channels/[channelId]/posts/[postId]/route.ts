import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

// GET /api/channels/[channelId]/posts/[postId] - Fetch a single post
export async function GET(
  request: Request,
  { params }: { params: Promise<{ channelId: string; postId: string }> }
) {
  const { postId } = await params;
  try {
    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: { author: true }
    });
    
    if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

    // Fetch attachments
    const attachments = await prisma.attachment.findMany({
      where: { targetType: 'POST', targetId: postId }
    });

    // Fetch all votes for this post
    const votes = await prisma.vote.findMany({
      where: { targetType: 'POST', targetId: postId }
    });

    // Calculate Net Score
    const score = votes.reduce((sum, vote) => sum + vote.value, 0);

    // Find if current user has voted
    const session = await getSession();
    const userVote = session ? votes.find(v => v.userId === session.userId)?.value || 0 : 0;

    return NextResponse.json({ ...post, attachments, score, userVote });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch post' }, { status: 500 });
  }
}

// DELETE /api/channels/[channelId]/posts/[postId] - Admin only post deletion
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ channelId: string; postId: string }> }
) {
  const { postId } = await params;
  
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 403 });
    }

    await prisma.post.delete({
      where: { id: postId }
    });

    return NextResponse.json({ message: 'Post deleted successfully' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete post' }, { status: 500 });
  }
}