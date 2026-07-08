import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

// Get the secret from .env, fallback for safety
const secretKey = process.env.JWT_SECRET || 'fallback-secret';
const key = new TextEncoder().encode(secretKey);

// 1. Create a JWT token
export async function encrypt(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h') // Token expires in 24 hours
    .sign(key);
}

// 2. Verify a JWT token
export async function decrypt(input: string): Promise<any> {
  try {
    const { payload } = await jwtVerify(input, key, {
      algorithms: ['HS256'],
    });
    return payload;
  } catch (error) {
    return null;
  }
}

// 3. Helper to get the currently logged-in user from cookies
export async function getSession() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session')?.value;
  if (!sessionCookie) return null;
  
  return await decrypt(sessionCookie);
}