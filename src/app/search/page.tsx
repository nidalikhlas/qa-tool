'use client';

import { useState } from 'react';
import Link from 'next/link';

// TypeScript Types for our search results
type User = { displayName: string; _count?: { posts: number } };
type Post = { id: string; title: string; body: string; createdAt: string; channelId: string; author: User; score?: number };
type Reply = { id: string; body: string; createdAt: string; postId: string; author: User; post?: Post };

export default function SearchPage() {
  const [queryType, setQueryType] = useState('text');
  const [q, setQ] = useState('');
  
  // States to hold the different types of results
  const [posts, setPosts] = useState<Post[]>([]);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [stats, setStats] = useState<{ mostPosts: User | null; leastPosts: User | null } | null>(null);
  const [ranked, setRanked] = useState<Post[]>([]);

  // Pagination and UI States
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const executeSearch = async (pageNum: number) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/search?type=${queryType}&q=${encodeURIComponent(q)}&page=${pageNum}`);
      const data = await res.json();

      let returnedItemCount = 0;

      if (queryType === 'text') {
        if (pageNum === 1) {
          setPosts(data.posts || []);
          setReplies(data.replies || []);
        } else {
          setPosts(prev => [...prev, ...(data.posts || [])]);
          setReplies(prev => [...prev, ...(data.replies || [])]);
        }
        returnedItemCount = (data.posts?.length || 0) + (data.replies?.length || 0);
      
      } else if (queryType === 'author') {
        if (pageNum === 1) setPosts(data.posts || []);
        else setPosts(prev => [...prev, ...(data.posts || [])]);
        returnedItemCount = data.posts?.length || 0;
      
      } else if (queryType === 'stats') {
        setStats({ mostPosts: data.mostPosts, leastPosts: data.leastPosts });
        returnedItemCount = 0; // Stats don't paginate
      
      } else if (queryType === 'ranked') {
        if (pageNum === 1) setRanked(data.highestRanked || []);
        else setRanked(prev => [...prev, ...(data.highestRanked || [])]);
        returnedItemCount = data.highestRanked?.length || 0;
      }

      setHasMore(returnedItemCount >= 10);
      setPage(pageNum);
      setHasSearched(true);
    } catch (error) {
      console.error("Search failed", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(1); 
  };

  const handleLoadMore = () => {
    executeSearch(page + 1);
  };

  return (
    <main className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6 text-blue-600 dark:text-blue-400">Advanced Search</h1>

      {/* SEARCH CONTROLS */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 mb-8">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-4">
          
          <select 
            value={queryType} 
            onChange={(e) => { setQueryType(e.target.value); setHasSearched(false); }}
            className="p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-blue-500"
          >
            <option value="text">Substring Search (Posts & Replies)</option>
            <option value="author">Find Content by Author</option>
            <option value="stats">Most & Least Active Users</option>
            <option value="ranked">Highest Ranked Content</option>
          </select>

          {queryType !== 'stats' && queryType !== 'ranked' && (
            <input
              type="text"
              placeholder="Search..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="flex-1 p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-blue-500"
            />
          )}

          <button 
            type="submit" 
            disabled={isLoading}
            className="bg-blue-600 text-white px-6 py-3 rounded-md font-bold hover:bg-blue-700 transition shadow-sm disabled:bg-blue-400"
          >
            {isLoading && page === 1 ? 'Searching...' : 'Search'}
          </button>
        </form>
      </div>

      {/* SEARCH RESULTS */}
      {hasSearched && (
        <div className="space-y-6">
          <h2 className="text-xl font-bold border-b pb-2 mb-4">Results</h2>

          {/* Type 1 & 2: Posts */}
          {(queryType === 'text' || queryType === 'author') && posts.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-bold text-gray-600 dark:text-gray-400 uppercase text-sm tracking-wider">Posts Found</h3>
              {posts.map(post => (
                <Link key={post.id} href={`/channels/${post.channelId}/posts/${post.id}`} className="block bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 hover:border-blue-400 transition">
                  <h4 className="font-bold text-lg text-blue-600 dark:text-blue-400">{post.title}</h4>
                  <p className="text-gray-700 dark:text-gray-300 line-clamp-2 mt-1">{post.body}</p>
                  <div className="text-xs text-gray-500 mt-2">By {post.author.displayName} • {new Date(post.createdAt).toLocaleDateString()}</div>
                </Link>
              ))}
            </div>
          )}

          {/* Type 1: Replies */}
          {queryType === 'text' && replies.length > 0 && (
            <div className="space-y-4 mt-6">
              <h3 className="font-bold text-gray-600 dark:text-gray-400 uppercase text-sm tracking-wider">Replies Found</h3>
              {replies.map(reply => (
                <Link key={reply.id} href={`/channels/${reply.post?.channelId}/posts/${reply.postId}`} className="block bg-gray-50 dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 hover:border-blue-400 transition ml-4">
                  <p className="text-gray-700 dark:text-gray-300 line-clamp-2 italic">"{reply.body}"</p>
                  <div className="text-xs text-gray-500 mt-2">Reply by {reply.author.displayName} • {new Date(reply.createdAt).toLocaleDateString()}</div>
                </Link>
              ))}
            </div>
          )}

          {/* Type 3 & 4: Stats */}
          {queryType === 'stats' && stats && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-green-50 dark:bg-green-900/20 p-6 rounded-lg border border-green-200 dark:border-green-800 text-center">
                <h3 className="text-green-800 dark:text-green-400 font-bold mb-2">Most Active User</h3>
                <p className="text-2xl font-bold">{stats.mostPosts?.displayName || 'N/A'}</p>
                <p className="text-sm text-green-700 dark:text-green-500 mt-1">{stats.mostPosts?._count?.posts || 0} Posts Created</p>
              </div>
              <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-lg border border-red-200 dark:border-red-800 text-center">
                <h3 className="text-red-800 dark:text-red-400 font-bold mb-2">Least Active User</h3>
                <p className="text-2xl font-bold">{stats.leastPosts?.displayName || 'N/A'}</p>
                <p className="text-sm text-red-700 dark:text-red-500 mt-1">{stats.leastPosts?._count?.posts || 0} Posts Created</p>
              </div>
            </div>
          )}

          {/* Type 5: Ranked Content */}
          {queryType === 'ranked' && ranked.length > 0 && (
            <div className="space-y-4">
              {ranked.map((post, index) => (
                <Link key={post.id} href={`/channels/${post.channelId}/posts/${post.id}`} className="flex items-center gap-4 bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 hover:border-blue-400 transition">
                  {/* FIXED: Removed the background pill and replaced with large, bold, high-contrast text */}
                  <div className="flex-shrink-0 w-12 flex items-center justify-center font-black text-2xl text-gray-900 dark:text-gray-100">
                    #{index + 1 + ((page - 1) * 10)}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-lg text-blue-600 dark:text-blue-400">{post.title}</h4>
                    <p className="text-sm text-gray-900 dark:text-gray-100 mt-1">
                      Score: <strong className={post.score! > 0 ? 'text-green-600' : post.score! < 0 ? 'text-red-600' : ''}>{post.score}</strong> • By {post.author.displayName}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Empty States */}
          {queryType === 'text' && posts.length === 0 && replies.length === 0 && <p className="text-gray-500 italic">No matching content found.</p>}
          {queryType === 'author' && posts.length === 0 && <p className="text-gray-500 italic">No matching authors found.</p>}
          {queryType === 'ranked' && ranked.length === 0 && <p className="text-gray-500 italic">No ranked posts available.</p>}

          {/* LOAD MORE BUTTON */}
          {hasMore && (
            <div className="text-center mt-8">
              <button 
                onClick={handleLoadMore}
                disabled={isLoading}
                className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-6 py-2 rounded-full font-bold hover:bg-gray-300 dark:hover:bg-gray-600 transition disabled:opacity-50"
              >
                {isLoading ? 'Loading...' : 'Load More Results ↓'}
              </button>
            </div>
          )}

        </div>
      )}
    </main>
  );
}