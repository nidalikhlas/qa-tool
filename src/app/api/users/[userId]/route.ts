import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function DELETE(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    if (session.userId === userId) {
      return NextResponse.json({ error: 'Cannot delete yourself' }, { status: 400 });
    }

    // --- TIME-SORTED CASCADE DELETION ---

    // 1. Delete all Votes cast by this user
    await prisma.vote.deleteMany({ where: { userId: userId } });

    // 2. Find Channels created by this user
    const userChannels = await prisma.channel.findMany({ where: { createdBy: userId } });
    const channelIds = userChannels.map(c => c.id);

    // 3. Find Posts authored by this user OR inside the channels we are about to delete
    const postsToDelete = await prisma.post.findMany({
      where: {
        OR: [
          { authorId: userId },
          ...(channelIds.length > 0 ? [{ channelId: { in: channelIds } }] : [])
        ]
      }
    });
    const postIds = postsToDelete.map(p => p.id);

    // 4. Find all Replies to delete
    const allReplies = await prisma.reply.findMany();
    const replyIdsToDelete = new Set<string>();

    allReplies.forEach(r => {
      if (r.authorId === userId || postIds.includes(r.postId)) {
        replyIdsToDelete.add(r.id);
      }
    });

    let added = true;
    while (added) {
      added = false;
      allReplies.forEach(r => {
        if (r.parentReplyId && replyIdsToDelete.has(r.parentReplyId) && !replyIdsToDelete.has(r.id)) {
          replyIdsToDelete.add(r.id);
          added = true;
        }
      });
    }
    
    const finalReplyIds = Array.from(replyIdsToDelete);

    // 5. Delete all Votes and Attachments linked to these specific Posts and Replies
    const targetIds = [...postIds, ...finalReplyIds];
    if (targetIds.length > 0) {
      await prisma.vote.deleteMany({ where: { targetId: { in: targetIds } } });
      await prisma.attachment.deleteMany({ where: { targetId: { in: targetIds } } });
    }

    // 6. Delete Replies (Sorted newest first so children are cleanly deleted before parents!)
    const repliesToDelete = allReplies
      .filter(r => finalReplyIds.includes(r.id))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    for (const reply of repliesToDelete) {
      await prisma.reply.delete({ where: { id: reply.id } });
    }

    // 7. Delete Posts
    if (postIds.length > 0) {
      await prisma.post.deleteMany({ where: { id: { in: postIds } } });
    }

    // 8. Delete Channels
    if (channelIds.length > 0) {
      await prisma.channel.deleteMany({ where: { id: { in: channelIds } } });
    }

    // 9. Finally, delete the User!
    await prisma.user.delete({ where: { id: userId } });

    return NextResponse.json({ message: 'User completely deleted' }, { status: 200 });

  } catch (error: any) {
    console.error("BULLETPROOF DELETE ERROR:", error);
    return NextResponse.json({ error: error.message || 'Failed to delete user due to a database constraint.' }, { status: 500 });
  }
}