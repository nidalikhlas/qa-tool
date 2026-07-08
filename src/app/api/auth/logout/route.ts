import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST() {
  const cookieStore = await cookies();
  
  // To log out, we simply delete the session cookie
  cookieStore.delete('session');
  
  return NextResponse.json({ message: 'Logged out successfully' });
}