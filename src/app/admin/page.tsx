'use client';

import { useState, useEffect } from 'react';

type User = { id: string; displayName: string; role: string; };

export default function AdminPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState('');

  const fetchUsers = async () => {
    // Cache-busting to ensure we always see the true database state
    const res = await fetch(`/api/users?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      setUsers(await res.json());
      setError('');
    } else {
      setError('Failed to load users. Are you logged in as an Admin?');
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleDeleteUser = async (id: string) => {
    if (!confirm("ADMIN: Are you absolutely sure you want to permanently delete this user and ALL their posts/replies?")) return;
    
    // Optimistic UI update for instant feedback
    setUsers(prev => prev.filter(u => u.id !== id));
    
    try {
      const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
      
      if (res.ok) {
        fetchUsers(); // Refresh silently in background to stay in sync
      } else {
        // Revert the UI update because the backend failed
        fetchUsers();
        
        // Foolproof error catching
        try {
          const data = await res.json();
          alert(`Failed to delete user: ${data.error}`);
        } catch (parseError) {
          alert(`Failed to delete user. Server returned status: ${res.status}`);
        }
      }
    } catch (networkError) {
       fetchUsers();
       alert("A network error occurred while trying to delete the user.");
    }
  };

  return (
    <main className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6 text-red-600 dark:text-red-400">Admin Control Panel</h1>
      {error ? <p className="text-red-500">{error}</p> : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-100 dark:bg-gray-700">
                <th className="p-4 border-b dark:border-gray-600 text-gray-900 dark:text-gray-100">Display Name</th>
                <th className="p-4 border-b dark:border-gray-600 text-gray-900 dark:text-gray-100">Role</th>
                <th className="p-4 border-b dark:border-gray-600 text-right text-gray-900 dark:text-gray-100">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="p-4 text-gray-900 dark:text-gray-100">{u.displayName}</td>
                  <td className={`p-4 font-bold ${u.role === 'ADMIN' ? 'text-red-500' : 'text-gray-500'}`}>{u.role}</td>
                  <td className="p-4 text-right">
                    {u.role !== 'ADMIN' && (
                      <button 
                        onClick={() => handleDeleteUser(u.id)}
                        className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm font-bold transition shadow-sm"
                      >
                        Delete User
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}