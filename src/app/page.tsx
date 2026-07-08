'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation'; // <-- We use this instead of Link!

type Channel = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
};

type UserSession = {
  userId: string;
  displayName: string;
  role: string;
} | null;

export default function Home() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [currentUser, setCurrentUser] = useState<UserSession>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const router = useRouter(); // <-- Initialize the router

  const fetchData = async () => {
    // Fetch channels
    const chanRes = await fetch('/api/channels');
    if (chanRes.ok) setChannels(await chanRes.json());

    // Fetch current user session
    const userRes = await fetch('/api/auth/me');
    if (userRes.ok) {
      const data = await userRes.json();
      setCurrentUser(data.user);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const res = await fetch('/api/channels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description }),
    });

    if (res.ok) {
      setName('');
      setDescription('');
      fetchData();
    } else {
      const data = await res.json();
      setError(data.error);
    }
  };

  const handleDeleteChannel = async (channelId: string, channelName: string, e: React.MouseEvent) => {
    e.stopPropagation(); // <-- Crucial: Stops the click from triggering the card's router.push
    
    // PDF Requirement: Confirm destructive admin deletes
    if (!window.confirm(`Are you sure you want to completely delete #${channelName}? This will destroy all posts and replies inside it.`)) {
      return;
    }

    const res = await fetch(`/api/channels/${channelId}`, {
      method: 'DELETE',
    });

    if (res.ok) {
      fetchData(); // Refresh list after deletion
    } else {
      alert("Failed to delete channel.");
    }
  };

  return (
    <main className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6 text-blue-600">Programming Q&A Platform</h1>
      
      {/* Only show the Create form if logged in */}
      {currentUser ? (
        <div className="bg-white p-6 rounded-lg shadow-md mb-8 border border-gray-200">
          <h2 className="text-xl font-semibold mb-4 text-gray-800">Create a New Channel</h2>
          <form onSubmit={handleCreateChannel} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Channel Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border focus:ring-blue-500 text-black"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Description (Optional)</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border focus:ring-blue-500 text-black"
              />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition">
              Create Channel
            </button>
          </form>
        </div>
      ) : (
        <div className="bg-blue-50 p-6 rounded-lg mb-8 border border-blue-200 text-center">
          <p className="text-blue-800">Please <a href="/login" className="font-bold underline">log in</a> to create channels and join the discussion.</p>
        </div>
      )}

      <h2 className="text-2xl font-bold mb-4 text-gray-800">Browse Channels</h2>
      {channels.length === 0 ? (
        <p className="text-gray-500 italic">No channels exist yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {channels.map((channel) => (
            <div 
              key={channel.id}
              onClick={() => router.push(`/channels/${channel.id}`)}
              className="bg-white p-4 rounded-lg shadow border hover:shadow-lg transition cursor-pointer h-full"
            >
              <h3 className="text-lg font-bold text-blue-600"># {channel.name}</h3>
              {channel.description && <p className="text-gray-600 mt-1">{channel.description}</p>}
              <p className="text-xs text-gray-400 mt-4 mb-2">Created {new Date(channel.createdAt).toLocaleDateString()}</p>
              
              {/* Admin Delete Button - Guaranteed to be solid red! */}
              {currentUser?.role === 'ADMIN' && (
                <button 
                  onClick={(e) => handleDeleteChannel(channel.id, channel.name, e)}
                  className="bg-red-600 text-white px-4 py-1.5 rounded text-sm font-bold shadow hover:bg-red-700 transition"
                >
                  Delete
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}