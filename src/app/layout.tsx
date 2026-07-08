import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import { getSession } from '@/lib/auth';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'QA Tool',
  description: 'Channel-based programming Q&A',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Check the secure cookie on the server side before rendering!
  const session = await getSession();

  return (
    <html lang="en">
      <body className={`${inter.className} bg-gray-50 text-gray-900 min-h-screen`}>
        {/* The Navbar will automatically receive the session status */}
        <Navbar session={session} />
        {children}
      </body>
    </html>
  );
}