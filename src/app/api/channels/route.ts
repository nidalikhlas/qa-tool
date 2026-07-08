import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/channels - Fetch all channels
export async function GET() {
  try {
    // Fetch channels, ordered by oldest first
    const channels = await prisma.channel.findMany({
      orderBy: { createdAt: 'asc' },
    });
    return NextResponse.json(channels);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch channels' }, { status: 500 });
  }
}

// POST /api/channels - Create a new channel
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, description } = body;

    // Basic validation
    if (!name || name.trim() === '') {
      return NextResponse.json({ error: 'Channel name is required' }, { status: 400 });
    }

    // Insert into PostgreSQL
    const newChannel = await prisma.channel.create({
      data: {
        name: name.trim(),
        description: description?.trim() || '',
        createdBy: 'system', // Hardcoded for now until we add Authentication in Week 2
      },
    });

    return NextResponse.json(newChannel, { status: 201 });
  } catch (error: any) {
    // Handle unique constraint error (channel name already exists)
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'A channel with this name already exists' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create channel' }, { status: 500 });
  }
}