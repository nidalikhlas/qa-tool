import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
  try {
    const { displayName, password } = await request.json();

    if (!displayName || !password || password.length < 6) {
      return NextResponse.json({ error: 'Valid display name and a password (min 6 chars) are required' }, { status: 400 });
    }

    // PDF Requirement: "Store passwords as secure hashes"
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create the user in the database
    // Note: We check if they should be admin. If they are the very first user, let's make them an ADMIN!
    const userCount = await prisma.user.count();
    const role = userCount === 0 ? 'ADMIN' : 'USER';

    const user = await prisma.user.create({
      data: {
        displayName,
        passwordHash,
        role,
      },
    });

    return NextResponse.json({ message: 'User registered successfully', userId: user.id }, { status: 201 });
  } catch (error) {
    console.error("REGISTRATION ERROR:", error); // <-- Added this line to reveal the bug!
    return NextResponse.json({ error: 'Failed to register user' }, { status: 500 });
  }
}