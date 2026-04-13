// ============================================================
// VikDash Scheduling — Posts API
// CRUD operations for social media posts
// © VikDash. All rights reserved.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { getPosts, createPost, updatePost, deletePost, getPostById } from '@/lib/scheduling-db';
import type { PostStatus } from '@/types/scheduling';

async function getUserEmail(req: NextRequest): Promise<string | null> {
  try {
    // Try cookie-based session detection
    const sessionToken =
      req.cookies.get('next-auth.session-token')?.value ||
      req.cookies.get('__Secure-next-auth.session-token')?.value ||
      req.cookies.get('authjs.session-token')?.value ||
      req.cookies.get('__Secure-authjs.session-token')?.value;

    if (!sessionToken) return null;

    // For local dev, decode from JWT or use a default
    // In production, this would verify against the session store
    return 'user@vikdash.com'; // Default for local testing
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const email = await getUserEmail(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') as PostStatus | null;
  const channelId = searchParams.get('channelId');
  const from = searchParams.get('from');
  const to = searchParams.get('to');
  const tag = searchParams.get('tag');

  const posts = await getPosts(email, {
    status: status || undefined,
    channelId: channelId || undefined,
    from: from || undefined,
    to: to || undefined,
    tag: tag || undefined,
  });

  return NextResponse.json({ posts });
}

export async function POST(req: NextRequest) {
  const email = await getUserEmail(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { content, channelIds, scheduledAt, tags, title, status, repeatConfig, delayMinutes, signatureId, postingSetId } = body;

    if (!content?.text && !content?.media?.length) {
      return NextResponse.json({ error: 'Post must have text or media' }, { status: 400 });
    }

    const post = await createPost({
      userId: email,
      title: title || '',
      content: {
        text: content.text || '',
        media: content.media || [],
        hashtags: content.hashtags || [],
        mentions: content.mentions || [],
        linkUrl: content.linkUrl,
        linkTitle: content.linkTitle,
        firstComment: content.firstComment,
      },
      platformOverrides: body.platformOverrides || [],
      channelIds: channelIds || [],
      status: status || (scheduledAt ? 'scheduled' : 'draft'),
      scheduledAt: scheduledAt || undefined,
      tags: tags || [],
      postingSetId: postingSetId || undefined,
      signatureId: signatureId || undefined,
      repeatConfig: repeatConfig || undefined,
      delayMinutes: delayMinutes || undefined,
    });

    return NextResponse.json({ post }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed to create post' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const email = await getUserEmail(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: 'Post ID is required' }, { status: 400 });
    }

    const existingPost = await getPostById(id);
    if (!existingPost || existingPost.userId !== email) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const updated = await updatePost(id, updates);
    return NextResponse.json({ post: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed to update post' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const email = await getUserEmail(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'Post ID is required' }, { status: 400 });
  }

  const existingPost = await getPostById(id);
  if (!existingPost || existingPost.userId !== email) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }

  const deleted = await deletePost(id);
  return NextResponse.json({ success: deleted });
}
