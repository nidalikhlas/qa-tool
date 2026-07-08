'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';

type Attachment = { id: string; mimeType: string; };
type User = { displayName: string; };

type Post = {
  id: string; title: string; body: string; createdAt: string;
  author: User; attachments: Attachment[];
  score: number; userVote: number;
};

type Reply = {
  id: string; body: string; createdAt: string;
  author: User; attachments: Attachment[];
  score: number; userVote: number;
  parentReplyId?: string | null;
};

type UserSession = { userId: string; displayName: string; role: string; } | null;

const ReplyForm = ({ channelId, postId, parentId = null, onSuccess, onCancel }: { channelId: string, postId: string, parentId?: string | null, onSuccess: () => void, onCancel?: () => void }) => {
  const [body, setBody] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const fileInputId = `file-${parentId || 'main'}`;

  const handleCreateReply = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsUploading(true);

    try {
      const res = await fetch(`/api/channels/${channelId}/posts/${postId}/replies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body, parentReplyId: parentId }),
      });

      // FIXED: Actually read the error message from the backend rate limiter!
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to post reply');
      }
      
      const newReply = await res.json();

      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('targetId', newReply.id);
        formData.append('targetType', 'REPLY');

        const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData });
        if (!uploadRes.ok) throw new Error('Reply created, but image failed to upload.');
      }

      setBody('');
      setFile(null);
      onSuccess(); 
    } catch (err: any) { setError(err.message); } finally { setIsUploading(false); }
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700 mt-4">
      <form onSubmit={handleCreateReply} className="space-y-4">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          placeholder="Type your reply here..."
          className="block w-full rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 shadow-sm p-3 focus:ring-blue-500"
          required
        />
        
        <div className="flex items-center gap-4">
          <label htmlFor={fileInputId} className="cursor-pointer bg-blue-600 text-white px-4 py-2 rounded-md font-semibold hover:bg-blue-700 transition shadow-sm inline-block text-sm">
            Attach Screenshot
          </label>
          <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">
            {file ? file.name : "Optional (Max 5MB)"}
          </span>
          <input
            id={fileInputId}
            type="file"
            accept="image/png, image/jpeg, image/webp"
            onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
            style={{ display: 'none' }}
          />
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}
        
        <div className="flex gap-2">
          <button type="submit" disabled={isUploading} className={`text-white px-6 py-2 rounded font-semibold transition ${isUploading ? 'bg-gray-400' : 'bg-green-600 hover:bg-green-700'}`}>
            {isUploading ? 'Posting...' : 'Post Reply'}
          </button>
          {onCancel && (
            <button type="button" onClick={onCancel} className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-4 py-2 rounded font-semibold hover:bg-gray-300 dark:hover:bg-gray-600 transition">
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default function ThreadPage({ params }: { params: Promise<{ channelId: string; postId: string }> }) {
  const resolvedParams = use(params);
  const { channelId, postId } = resolvedParams;

  const [post, setPost] = useState<Post | null>(null);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [currentUser, setCurrentUser] = useState<UserSession>(null);
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null); 

  const fetchData = async () => {
    const postRes = await fetch(`/api/channels/${channelId}/posts/${postId}`);
    if (postRes.ok) setPost(await postRes.json());

    const replyRes = await fetch(`/api/channels/${channelId}/posts/${postId}/replies`);
    if (replyRes.ok) setReplies(await replyRes.json());

    const userRes = await fetch('/api/auth/me');
    if (userRes.ok) {
      const data = await userRes.json();
      setCurrentUser(data.user);
    }
  };

  useEffect(() => { if (postId) fetchData(); }, [postId]);

  const handleVote = async (targetId: string, targetType: 'POST' | 'REPLY', currentVote: number, newValue: number) => {
    if (!currentUser) { alert("You must be logged in to vote!"); return; }

    const finalValue = currentVote === newValue ? 0 : newValue;
    const res = await fetch('/api/votes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetId, targetType, value: finalValue }),
    });

    if (res.ok) fetchData(); else alert("Failed to register vote.");
  };

  const handleDeletePost = async () => {
    if (!confirm("ADMIN: Are you sure you want to delete this entire post and all its replies?")) return;
    const res = await fetch(`/api/channels/${channelId}/posts/${postId}`, { method: 'DELETE' });
    if (res.ok) window.location.href = `/channels/${channelId}`;
    else alert("Failed to delete post.");
  };

  const handleDeleteReply = async (replyId: string) => {
    if (!confirm("ADMIN: Are you sure you want to delete this reply?")) return;
    const res = await fetch(`/api/channels/${channelId}/posts/${postId}/replies/${replyId}`, { method: 'DELETE' });
    if (res.ok) fetchData();
    else alert("Failed to delete reply.");
  };

  const repliesByParent = new Map<string | null, Reply[]>();
  repliesByParent.set(null, []); 
  
  replies.forEach(reply => {
    const parentId = reply.parentReplyId || null;
    if (!repliesByParent.has(parentId)) repliesByParent.set(parentId, []);
    repliesByParent.get(parentId)!.push(reply);
  });

  const renderReplies = (parentId: string | null, depth: number = 0) => {
    const children = repliesByParent.get(parentId) || [];
    
    return children.map(reply => (
      <div key={reply.id} className="mt-4" style={depth > 0 ? { marginLeft: '2.5rem', paddingLeft: '1rem', borderLeft: '4px solid #3b82f6' } : {}}>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row justify-between items-start gap-4">
          <div className="flex-1 w-full">
            <p className="text-gray-900 dark:text-gray-100 whitespace-pre-wrap mt-1">{reply.body}</p>
            
            {reply.attachments?.length > 0 && (
              <div className="mt-4">
                {reply.attachments.map(att => (
                  <img key={att.id} src={`/api/attachments/${att.id}`} alt="Reply attachment" className="max-h-64 rounded shadow border dark:border-gray-600"/>
                ))}
              </div>
            )}

            <div className="text-xs text-gray-500 dark:text-gray-400 mt-3 flex justify-between items-center">
              <span>By <strong className="text-gray-800 dark:text-gray-200">{reply.author?.displayName}</strong> • {new Date(reply.createdAt).toLocaleString()}</span>
              
              <div className="flex gap-2">
                {currentUser?.role === 'ADMIN' && (
                  <button onClick={() => handleDeleteReply(reply.id)} className="text-red-600 dark:text-red-400 font-bold hover:underline bg-red-50 dark:bg-red-900/30 px-3 py-1 rounded transition">
                    Delete
                  </button>
                )}
                {currentUser && (
                  <button 
                    onClick={() => setActiveReplyId(activeReplyId === reply.id ? null : reply.id)} 
                    className="text-blue-600 dark:text-blue-400 font-bold hover:underline bg-blue-50 dark:bg-gray-700 px-3 py-1 rounded transition"
                  >
                    {activeReplyId === reply.id ? 'Cancel' : '↳ Reply'}
                  </button>
                )}
              </div>
            </div>

            {activeReplyId === reply.id && (
              <ReplyForm channelId={channelId} postId={postId} parentId={reply.id} onSuccess={() => { setActiveReplyId(null); fetchData(); }} onCancel={() => setActiveReplyId(null)} />
            )}
          </div>

          <div className="flex flex-row items-center justify-center gap-3 h-fit shrink-0 mt-2 sm:mt-0">
            <button onClick={() => handleVote(reply.id, 'REPLY', reply.userVote, 1)} className="focus:outline-none transition-transform hover:scale-110 active:scale-90" style={{ color: reply.userVote === 1 ? '#3b82f6' : '#9ca3af' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M12 4l-8 10h16l-8-10z" /></svg>
            </button>
            <span className="font-bold text-md leading-none text-gray-900 dark:text-white">{reply.score}</span>
            <button onClick={() => handleVote(reply.id, 'REPLY', reply.userVote, -1)} className="focus:outline-none transition-transform hover:scale-110 active:scale-90" style={{ color: reply.userVote === -1 ? '#ef4444' : '#9ca3af' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M12 20l8-10H4l8 10z" /></svg>
            </button>
          </div>
        </div>
        {renderReplies(reply.id, depth + 1)}
      </div>
    ));
  };

  if (!post) return <div className="p-6 dark:text-white">Loading thread...</div>;

  return (
    <main className="max-w-4xl mx-auto p-6">
      <div className="mb-6"><Link href={`/channels/${channelId}`} className="text-blue-600 dark:text-blue-400 hover:underline font-semibold">&larr; Back to Channel</Link></div>

      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 mb-8 flex flex-col sm:flex-row justify-between items-start gap-4">
        <div className="flex-1 w-full">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{post.title}</h1>
          <p className="text-gray-900 dark:text-gray-100 whitespace-pre-wrap text-lg">{post.body}</p>
          
          {post.attachments?.length > 0 && (
            <div className="mt-4">
              {post.attachments.map(att => <img key={att.id} src={`/api/attachments/${att.id}`} alt="Post attachment" className="max-h-80 rounded shadow border border-gray-200 dark:border-gray-600"/>)}
            </div>
          )}

          <div className="text-sm text-gray-500 dark:text-gray-400 mt-4 border-t border-gray-200 dark:border-gray-600 pt-2 flex justify-between items-center">
            <span>Original Post by <strong className="text-gray-800 dark:text-gray-200">{post.author?.displayName}</strong> • {new Date(post.createdAt).toLocaleString()}</span>
            
            {currentUser?.role === 'ADMIN' && (
              <button onClick={handleDeletePost} className="text-red-600 hover:text-red-800 font-bold bg-red-50 dark:bg-red-900/30 px-3 py-1 rounded transition">
                Delete Post
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-row items-center justify-center gap-3 h-fit shrink-0 mt-4 sm:mt-0">
          <button onClick={() => handleVote(post.id, 'POST', post.userVote, 1)} className="focus:outline-none transition-transform hover:scale-110 active:scale-90" style={{ color: post.userVote === 1 ? '#3b82f6' : '#9ca3af' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M12 4l-8 10h16l-8-10z" /></svg>
          </button>
          <span className="font-bold text-lg leading-none text-gray-900 dark:text-white">{post.score}</span>
          <button onClick={() => handleVote(post.id, 'POST', post.userVote, -1)} className="focus:outline-none transition-transform hover:scale-110 active:scale-90" style={{ color: post.userVote === -1 ? '#ef4444' : '#9ca3af' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M12 20l8-10H4l8 10z" /></svg>
          </button>
        </div>
      </div>

      <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">Replies ({replies.length})</h2>

      <div className="mb-8">
        {replies.length === 0 ? <p className="text-gray-500 dark:text-gray-400 italic">No replies yet. Be the first to answer!</p> : renderReplies(null, 0)}
      </div>

      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-gray-100">Write a Reply</h3>
        {currentUser ? <ReplyForm channelId={channelId} postId={postId} parentId={null} onSuccess={fetchData} /> : <p className="text-gray-600 dark:text-gray-300 border-t dark:border-gray-700 pt-4 text-center">Please <Link href="/login" className="text-blue-600 dark:text-blue-400 hover:underline">log in</Link> to reply.</p>}
      </div>
    </main>
  );
}