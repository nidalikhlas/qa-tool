'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

// TypeScript Types
type Attachment = {
  id: string;
  mimeType: string;
};

type Post = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  author: { displayName: string };
  attachments: Attachment[]; // <-- Added attachments to the type
};

type Channel = {
  id: string;
  name: string;
  description: string | null;
};

type UserSession = {
  userId: string;
  displayName: string;
  role: string;
} | null;

export default function ChannelPage({ params }: { params: Promise<{ channelId: string }> }) {
  const resolvedParams = use(params);
  const channelId = resolvedParams.channelId;

  const [channel, setChannel] = useState<Channel | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [currentUser, setCurrentUser] = useState<UserSession>(null);
  
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [file, setFile] = useState<File | null>(null); // <-- State for the screenshot
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const fetchData = async () => {
    const chanRes = await fetch(`/api/channels/${channelId}`);
    if (chanRes.ok) setChannel(await chanRes.json());

    const postRes = await fetch(`/api/channels/${channelId}/posts`);
    if (postRes.ok) setPosts(await postRes.json());

    const userRes = await fetch('/api/auth/me');
    if (userRes.ok) {
      const data = await userRes.json();
      setCurrentUser(data.user);
    }
  };

  useEffect(() => {
    if (channelId) fetchData();
  }, [channelId]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsUploading(true);

    try {
      // 1. Create the text post first
      const res = await fetch(`/api/channels/${channelId}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, body }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create post');
      }

      const newPost = await res.json();

      // 2. If there is a file attached, upload it using the new Post's ID!
      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('targetId', newPost.id);
        formData.append('targetType', 'POST');

        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        if (!uploadRes.ok) {
          const uploadData = await uploadRes.json();
          throw new Error(`Post created, but image upload failed: ${uploadData.error}`);
        }
      }

      // Success! Clear the form.
      setTitle('');
      setBody('');
      setFile(null);
      fetchData(); // Refresh to see the new post + image
      
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!window.confirm('Are you sure you want to delete this post? This cannot be undone.')) {
      return;
    }

    const res = await fetch(`/api/channels/${channelId}/posts/${postId}`, {
      method: 'DELETE',
    });

    if (res.ok) {
      fetchData();
    } else {
      alert("Failed to delete post.");
    }
  };

  if (!channel) return <div className="p-6 text-gray-800">Loading channel...</div>;

  return (
    <main className="max-w-4xl mx-auto p-6">
      <div className="mb-6">
        <Link href="/" className="text-blue-600 hover:underline font-semibold">&larr; Back to Channels</Link>
      </div>

      <h1 className="text-3xl font-bold mb-2 text-gray-800"># {channel.name}</h1>
      {channel.description && <p className="text-gray-600 mb-8">{channel.description}</p>}

      {currentUser ? (
        <div className="bg-white p-6 rounded-lg shadow-md mb-8 border border-gray-200">
          <h2 className="text-xl font-semibold mb-4 text-gray-800">Create a New Post</h2>
          <form onSubmit={handleCreatePost} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border focus:ring-blue-500 text-black"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Message</label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={4}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm p-2 border focus:ring-blue-500 text-black"
                required
              />
            </div>
            
            {/* FILE UPLOAD INPUT */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Attach Screenshot (Optional, Max 5MB)</label>
              <div className="flex items-center gap-4 mt-1">
                <label 
                  htmlFor="file-upload" 
                  className="cursor-pointer bg-blue-600 text-white px-4 py-2 rounded-md font-semibold hover:bg-blue-700 transition shadow-sm inline-block"
                >
                  Choose File
                </label>
                <span className="text-sm text-gray-600 font-medium">
                  {file ? file.name : "No file chosen"}
                </span>
                <input
                  id="file-upload"
                  type="file"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                  style={{ display: 'none' }}
                />
              </div>
            </div>

            {error && <p className="text-red-500 text-sm">{error}</p>}
            
            <button 
              type="submit" 
              disabled={isUploading}
              className={`text-white px-4 py-2 rounded font-semibold transition ${isUploading ? 'bg-gray-400' : 'bg-green-600 hover:bg-green-700'}`}
            >
              {isUploading ? 'Posting...' : 'Post Question'}
            </button>
          </form>
        </div>
      ) : (
        <div className="bg-blue-50 p-6 rounded-lg mb-8 border border-blue-200 text-center">
          <p className="text-blue-800">Please <Link href="/login" className="font-bold underline">log in</Link> to post a question.</p>
        </div>
      )}

      <h2 className="text-2xl font-bold mb-4 text-gray-800">Discussion Threads</h2>
      {posts.length === 0 ? (
        <p className="text-gray-500 italic">No posts in this channel yet. Start the conversation!</p>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <div key={post.id} className="bg-white p-4 rounded-lg shadow border relative">
              <h3 className="text-lg font-bold text-blue-600 pr-20">{post.title}</h3>
              <p className="text-gray-700 mt-2 whitespace-pre-wrap">{post.body}</p>
              
              {/* DISPLAY ATTACHMENTS SECURELY */}
              {post.attachments && post.attachments.length > 0 && (
                <div className="mt-4">
                  {post.attachments.map((attachment) => (
                    <img 
                      key={attachment.id} 
                      src={`/api/attachments/${attachment.id}`} 
                      alt="Attached screenshot" 
                      className="max-h-64 rounded border shadow-sm"
                    />
                  ))}
                </div>
              )}

              <div className="text-xs text-gray-400 mt-4 flex justify-between border-t pt-2">
                <span>By <strong className="text-gray-600">{post.author?.displayName || 'Unknown'}</strong></span>
                <span>{new Date(post.createdAt).toLocaleString()}</span>
              </div>

              {/* Added: Navigation button to the Thread Page */}
              <div className="mt-4">
                <Link href={`/channels/${channelId}/posts/${post.id}`} className="text-blue-600 font-semibold text-sm hover:underline bg-blue-50 px-3 py-1.5 rounded-md inline-block">
                  View Thread & Replies &rarr;
                </Link>
              </div>

              {currentUser?.role === 'ADMIN' && (
                <button 
                  onClick={() => handleDeletePost(post.id)}
                  className="absolute top-4 right-4 bg-red-600 text-white px-3 py-1 rounded text-xs font-bold shadow hover:bg-red-700 transition"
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