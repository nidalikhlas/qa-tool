import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    // 1. SECURE THE ROUTE: Must be logged in to vote
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'You must be logged in to vote.' }, { status: 401 });
    }

    const { targetId, targetType, value } = await request.json();

    // 2. Validate Inputs
    if (!targetId || !targetType || typeof value !== 'number') {
      return NextResponse.json({ error: 'Missing voting parameters' }, { status: 400 });
    }

    if (!['POST', 'REPLY'].includes(targetType)) {
      return NextResponse.json({ error: 'Invalid target type' }, { status: 400 });
    }

    if (![1, -1, 0].includes(value)) {
      return NextResponse.json({ error: 'Invalid vote value. Must be 1, -1, or 0.' }, { status: 400 });
    }

    // 3. Handle the Vote State
    if (value === 0) {
      // NEUTRAL STATE: Remove the user's vote completely
      await prisma.vote.deleteMany({
        where: {
          userId: session.userId,
          targetId: targetId,
          targetType: targetType
        }
      });
      return NextResponse.json({ message: 'Vote removed' }, { status: 200 });
    } else {
      // UP/DOWN STATE: We use a transaction to safely delete any existing vote and create the new one.
      // This guarantees the "One vote per user per target" rule.
      await prisma.$transaction([
        prisma.vote.deleteMany({
          where: { 
            userId: session.userId, 
            targetId: targetId, 
            targetType: targetType 
          }
        }),
        prisma.vote.create({
          data: {
            userId: session.userId,
            targetId: targetId,
            targetType: targetType,
            value: value
          }
        })
      ]);

      return NextResponse.json({ message: 'Vote recorded' }, { status: 200 });
    }
  } catch (error) {
    console.error("VOTE ERROR:", error);
    return NextResponse.json({ error: 'Failed to process vote' }, { status: 500 });
  }
}