import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

// GET /api/channels/[channelId] - Fetch a single channel's info
export async function GET(
  request: Request,
  { params }: { params: Promise<{ channelId: string }> }
) {
  const { channelId } = await params;
  
  try {
    const channel = await prisma.channel.findUnique({
      where: { id: channelId }
    });
    
    if (!channel) return NextResponse.json({ error: 'Channel not found' }, { status: 404 });
    return NextResponse.json(channel);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch channel' }, { status: 500 });
  }
}

// DELETE /api/channels/[channelId] - Admin only channel deletion
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ channelId: string }> }
) {
  const { channelId } = await params;
  
  try {
    // 1. SECURE THE ROUTE: Only Admins can delete
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 403 });
    }

    // 2. Delete the channel (Cascade will automatically delete all posts/replies inside it!)
    await prisma.channel.delete({
      where: { id: channelId }
    });

    return NextResponse.json({ message: 'Channel deleted successfully' }, { status: 200 });
  } catch (error) {
    console.error("DELETE ERROR:", error);
    return NextResponse.json({ error: 'Failed to delete channel' }, { status: 500 });
  }
}