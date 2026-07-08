'use client';

import Link from 'next/link';

export default function Navbar({ session }: { session: any }) {

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  };

  return (
    <nav className="bg-gray-800 text-white p-4 shadow-md">
      <div className="max-w-5xl mx-auto flex justify-between items-center">
        
        <div className="flex items-center space-x-6">
          <Link href="/" className="text-xl font-bold text-blue-400 hover:text-blue-300 transition">
            QA Tool
          </Link>
          
          <Link href="/search" className="flex items-center gap-2 text-sm font-semibold text-gray-300 hover:text-white transition bg-gray-700 hover:bg-gray-600 px-3 py-1.5 rounded-md">
            <span>&#x1F50D;</span> Search
          </Link>

          {/* NEW: ADMIN LINK */}
          {session?.role === 'ADMIN' && (
            <Link href="/admin" className="flex items-center gap-2 text-sm font-semibold text-red-300 hover:text-white transition bg-red-900/50 hover:bg-red-800 px-3 py-1.5 rounded-md border border-red-700">
              Admin Panel
            </Link>
          )}
        </div>
        
        <div className="flex items-center space-x-4">
          {session ? (
            <>
              <span className="text-sm text-gray-300">
                Logged in as <strong className="text-white">{session.displayName}</strong> 
                {session.role === 'ADMIN' && <span className="ml-2 bg-red-600 text-white text-xs px-2 py-1 rounded font-bold">ADMIN</span>}
              </span>
              <button onClick={handleLogout} className="bg-gray-600 hover:bg-gray-700 px-3 py-1 rounded text-sm font-semibold transition">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm hover:text-blue-300 transition font-semibold">Log In</Link>
              <Link href="/register" className="bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded text-sm font-semibold transition">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}