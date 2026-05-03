// ============================================================
// VikDash Scheduling — Posts API
// CRUD operations for social media posts
// © VikDash. All rights reserved.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { getPosts, createPost, updatePost, deletePost, getPostById } from '@/lib/scheduling-db';
import type { PostStatus } from '@/types/scheduling';
import { getUserEmailFromRequest } from '@/lib/session-utils';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import { getUserPlan, canUseScheduler } from '@/lib/planUtils';

export async function GET(req: NextRequest) {
  const email = await getUserEmailFromRequest(req);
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
  const email = await getUserEmailFromRequest(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const session = await auth();
    const userPlan = getUserPlan(email, (session?.user as any)?.plan, (session?.user as any)?.planEndsAt);
    if (!canUseScheduler(userPlan)) {
      return NextResponse.json({ error: 'Subscription required' }, { status: 403 });
    }

    const body = await req.json();
    const { content, channelIds, scheduledAt, tags, title, status, repeatConfig, delayMinutes, signatureId, postingSetId, tiktokMetadata, youtubeMetadata } = body;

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
      tiktokMetadata: tiktokMetadata || undefined,
      youtubeMetadata: youtubeMetadata || undefined,
    });

    // If scheduled for "now" or past time, trigger an instant cron execution
    if (post.status === 'scheduled' && post.scheduledAt) {
      const scheduledTime = new Date(post.scheduledAt).getTime();
      // If scheduled time is within the next 2 minutes or in the past
      if (scheduledTime <= Date.now() + 2 * 60 * 1000) {
        // Fire and forget an instant ping so they don't have to wait 5 minutes
        fetch(`${req.nextUrl.origin}/api/scheduling/cron`, { method: 'GET' }).catch(console.error);
      }
    }

    return NextResponse.json({ post }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed to create post' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const email = await getUserEmailFromRequest(req);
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
  const email = await getUserEmailFromRequest(req);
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
