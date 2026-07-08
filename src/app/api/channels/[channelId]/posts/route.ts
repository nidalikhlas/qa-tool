import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';

// GET /api/channels/[channelId]/posts - Get all posts in a channel
export async function GET(
  request: Request,
  { params }: { params: Promise<{ channelId: string }> }
) {
  const { channelId } = await params;
  
  try {
    const posts = await prisma.post.findMany({
      where: { channelId: channelId },
      orderBy: { createdAt: 'desc' }, // Newest first
      include: { author: true }, 
    });

    // Fetch attachments that belong to these specific posts
    const postIds = posts.map(p => p.id);
    const attachments = await prisma.attachment.findMany({
      where: {
        targetType: 'POST',
        targetId: { in: postIds }
      }
    });

    // Map the attachments to their respective posts
    const postsWithAttachments = posts.map(post => ({
      ...post,
      attachments: attachments.filter(a => a.targetId === post.id)
    }));

    return NextResponse.json(postsWithAttachments);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch posts' }, { status: 500 });
  }
}

// POST /api/channels/[channelId]/posts - Create a post
export async function POST(
  request: Request,
  { params }: { params: Promise<{ channelId: string }> }
) {
  const { channelId } = await params;
  
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'You must be logged in to post.' }, { status: 401 });
    }

    // --- RATE LIMITING: Max 3 posts per minute per user ---
    const rateLimit = checkRateLimit(`post_${session.userId}`, 3, 60000);
    if (!rateLimit.success) {
      return NextResponse.json({ error: 'You are posting too fast. Please wait a minute.' }, { status: 429 });
    }

    const { title, body } = await request.json();

    if (!title || !body) {
      return NextResponse.json({ error: 'Title and body are required' }, { status: 400 });
    }

    const post = await prisma.post.create({
      data: {
        title,
        body,
        channelId: channelId,
        authorId: session.userId,
      }
    });

    return NextResponse.json(post, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create post' }, { status: 500 });
  }
}