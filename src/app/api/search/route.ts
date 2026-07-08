import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  
  // Extract parameters
  const queryType = searchParams.get('type') || 'text'; 
  const q = searchParams.get('q') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = 10;
  const skip = (page - 1) * limit;

  try {
    // ------------------------------------------------------------------
    // QUERY TYPE 1: Substring search across Posts + Replies
    // ------------------------------------------------------------------
    if (queryType === 'text') {
      const posts = await prisma.post.findMany({
        where: { 
          OR: [
            { title: { contains: q, mode: 'insensitive' } }, 
            { body: { contains: q, mode: 'insensitive' } }
          ] 
        },
        include: { author: true },
        skip, take: limit,
        orderBy: { createdAt: 'desc' }
      });

      const replies = await prisma.reply.findMany({
        where: { body: { contains: q, mode: 'insensitive' } },
        include: { author: true, post: true },
        skip, take: limit,
        orderBy: { createdAt: 'desc' }
      });

      return NextResponse.json({ posts, replies });
    }

    // ------------------------------------------------------------------
    // QUERY TYPE 2: Content by a specific author
    // ------------------------------------------------------------------
    if (queryType === 'author') {
      const posts = await prisma.post.findMany({
        where: { author: { displayName: { contains: q, mode: 'insensitive' } } },
        include: { author: true },
        skip, take: limit,
        orderBy: { createdAt: 'desc' }
      });

      return NextResponse.json({ posts });
    }

    // ------------------------------------------------------------------
    // QUERY TYPE 3 & 4: User with most posts AND User with least posts
    // ------------------------------------------------------------------
    if (queryType === 'stats') {
      // Fetch all users and count their posts
      const users = await prisma.user.findMany({
        include: { _count: { select: { posts: true } } },
        orderBy: { posts: { _count: 'desc' } }
      });

      if (users.length === 0) return NextResponse.json({ mostPosts: null, leastPosts: null });

      const mostPosts = users[0];
      const leastPosts = users[users.length - 1];

      return NextResponse.json({ mostPosts, leastPosts });
    }

    // ------------------------------------------------------------------
    // QUERY TYPE 5: Highest-ranked content (FIXED)
    // ------------------------------------------------------------------
    if (queryType === 'ranked') {
      // 1. Fetch all posts
      const posts = await prisma.post.findMany({
        include: { author: true }
      });

      // 2. Fetch all votes that belong to posts
      const postVotes = await prisma.vote.findMany({
        where: { targetType: 'POST' }
      });

      // 3. Match them up and calculate the net score for each post
      const rankedPosts = posts.map(post => {
        // Find all votes for this specific post
        const myVotes = postVotes.filter(v => v.targetId === post.id);
        // Calculate sum (+1, -1)
        const score = myVotes.reduce((sum, v) => sum + v.value, 0);
        return { ...post, score };
      });

      // Sort by highest score descending
      rankedPosts.sort((a, b) => b.score - a.score);

      // Return the top 10 highest-ranked posts (handling pagination)
      const highest = rankedPosts.slice(skip, skip + limit);

      return NextResponse.json({ highestRanked: highest });
    }

    // Fallback error
    return NextResponse.json({ error: 'Invalid query type' }, { status: 400 });

  } catch (error) {
    console.error("SEARCH API ERROR:", error);
    return NextResponse.json({ error: 'Failed to execute search' }, { status: 500 });
  }
}