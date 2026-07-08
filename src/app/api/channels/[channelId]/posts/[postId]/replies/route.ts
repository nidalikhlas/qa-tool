import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit'; // <-- NEW: Import rate limiter

export async function GET(
  request: Request,
  { params }: { params: Promise<{ channelId: string; postId: string }> }
) {
  const { postId } = await params;
  try {
    const replies = await prisma.reply.findMany({
      where: { postId: postId },
      orderBy: { createdAt: 'asc' },
      include: { author: true },
    });

    const replyIds = replies.map(r => r.id);
    const attachments = await prisma.attachment.findMany({ where: { targetType: 'REPLY', targetId: { in: replyIds } } });
    const votes = await prisma.vote.findMany({ where: { targetType: 'REPLY', targetId: { in: replyIds } } });
    const session = await getSession();

    const repliesWithEverything = replies.map(reply => {
      const replyVotes = votes.filter(v => v.targetId === reply.id);
      const score = replyVotes.reduce((sum, vote) => sum + vote.value, 0);
      const userVote = session ? replyVotes.find(v => v.userId === session.userId)?.value || 0 : 0;
      return { ...reply, attachments: attachments.filter(a => a.targetId === reply.id), score, userVote };
    });

    return NextResponse.json(repliesWithEverything);
  } catch (error) { return NextResponse.json({ error: 'Failed to fetch replies' }, { status: 500 }); }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ channelId: string; postId: string }> }
) {
  const { postId } = await params;
  
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'You must be logged in to reply.' }, { status: 401 });

    // --- RATE LIMITING: Max 5 replies per minute per user ---
    const rateLimit = checkRateLimit(`reply_${session.userId}`, 5, 60000);
    if (!rateLimit.success) {
      return NextResponse.json({ error: 'You are replying too fast. Please wait a minute.' }, { status: 429 });
    }

    const { body, parentReplyId } = await request.json();
    if (!body) return NextResponse.json({ error: 'Reply body is required' }, { status: 400 });

    const reply = await prisma.reply.create({
      data: {
        body,
        postId: postId,
        authorId: session.userId,
        parentReplyId: parentReplyId || null,
      }
    });

    return NextResponse.json(reply, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create reply' }, { status: 500 });
  }
}