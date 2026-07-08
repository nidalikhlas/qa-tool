import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    
    const users = await prisma.user.findMany({
      // FIXED: Removed "createdAt" because it is not in your schema!
      select: { id: true, displayName: true, role: true },
      orderBy: { displayName: 'asc' } // Sorted alphabetically instead
    });
    
    return NextResponse.json(users);
  } catch (err) { 
    console.error("USER FETCH ERROR:", err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 }); 
  }
}