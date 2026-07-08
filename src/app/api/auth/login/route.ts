import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { encrypt } from '@/lib/auth';
import { cookies } from 'next/headers';
import { checkRateLimit } from '@/lib/rate-limit';

export async function POST(request: Request) {
  try {
    const { displayName, password } = await request.json();

    // --- RATE LIMITING: Max 5 attempts per 5 minutes per display name ---
    const rateLimit = checkRateLimit(`login_${displayName}`, 5, 5 * 60 * 1000);
    if (!rateLimit.success) {
      return NextResponse.json({ error: 'Too many login attempts. Please try again in 5 minutes.' }, { status: 429 });
    }

    // 1. Find user by Display Name
    const user = await prisma.user.findFirst({
      where: { displayName }
    });

    if (!user) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    // 2. Verify Password Hash
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    // 3. Create JWT Session payload
    const sessionData = {
      userId: user.id,
      displayName: user.displayName,
      role: user.role,
    };

    // 4. Encrypt JWT and Set HTTP-Only Cookie
    const encryptedSessionData = await encrypt(sessionData);
    const cookieStore = await cookies();
    
    cookieStore.set('session', encryptedSessionData, {
      httpOnly: true,     // Prevents JavaScript from reading the cookie (protects against XSS)
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',    // Protects against CSRF
      maxAge: 60 * 60 * 24, // 1 day in seconds
      path: '/',
    });

    return NextResponse.json({ message: 'Logged in successfully', user: sessionData });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to log in' }, { status: 500 });
  }
}