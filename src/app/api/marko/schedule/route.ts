// ============================================================
// VikDash — Marko AI → Scheduler Bridge API
// Allows Marko to schedule posts on behalf of the user
// by interfacing with the existing scheduling system.
// © VikDash. All rights reserved.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import { getUserPlan, canUseScheduler, SCHEDULER_LIMITS, type PlanTier } from '@/lib/planUtils';
import { getChannels, createPost, getPosts } from '@/lib/scheduling-db';
import { getUserEmailFromRequest } from '@/lib/session-utils';

// Platform name ↔ platformId mapping
const PLATFORM_MAP: Record<string, string> = {
  instagram: 'instagram',
  youtube: 'youtube',
  tiktok: 'tiktok',
  facebook: 'facebook',
  threads: 'threads',
  linkedin: 'linkedin',
  twitter: 'twitter',
  x: 'twitter',
};

// GET — Fetch user's connected channels for Marko to reference
export async function GET(req: NextRequest) {
  const email = await getUserEmailFromRequest(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const session = await auth();
    const userPlan = getUserPlan(email, (session?.user as any)?.plan, (session?.user as any)?.planEndsAt);

    if (!canUseScheduler(userPlan)) {
      return NextResponse.json({
        error: 'plan_limit',
        message: 'Social media scheduling requires a Starter plan or above. Please upgrade your plan to use this feature.',
        currentPlan: userPlan,
      }, { status: 403 });
    }

    const channels = await getChannels(email);
    const limits = SCHEDULER_LIMITS[userPlan];

    // Count posts this month for limit enforcement
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();
    const monthPosts = await getPosts(email, { from: monthStart, to: monthEnd });

    return NextResponse.json({
      channels: channels.map(ch => ({
        id: ch.id,
        platformId: ch.platformId,
        accountName: ch.accountName,
        accountHandle: ch.accountHandle,
        avatarUrl: ch.avatarUrl,
        isActive: ch.isActive,
      })),
      plan: userPlan,
      limits: {
        platforms: limits.platforms,
        postsPerMonth: limits.postsPerMonth,
        postsUsedThisMonth: monthPosts.length,
      },
    });
  } catch (e: any) {
    console.error('[Marko Schedule GET] Error:', e);
    return NextResponse.json({ error: e.message || 'Failed to fetch channels' }, { status: 500 });
  }
}

// POST — Create a scheduled post via Marko
export async function POST(req: NextRequest) {
  const email = await getUserEmailFromRequest(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const session = await auth();
    const userPlan = getUserPlan(email, (session?.user as any)?.plan, (session?.user as any)?.planEndsAt);

    if (!canUseScheduler(userPlan)) {
      return NextResponse.json({
        error: 'plan_limit',
        message: 'Social media scheduling requires a Starter plan or above. Please upgrade your plan.',
        currentPlan: userPlan,
      }, { status: 403 });
    }

    const body = await req.json();
    const {
      text,           // Post caption/text
      mediaUrls,      // Array of { url, type: 'image'|'video', name }
      platforms,       // Array of platform names: ['instagram', 'twitter', ...]
      scheduledAt,     // ISO string or null (null = post now)
      hashtags,        // Array of hashtags
      postNow,         // boolean — skip scheduling, post immediately
    } = body;

    // Validate required fields
    if (!text && (!mediaUrls || mediaUrls.length === 0)) {
      return NextResponse.json({
        error: 'missing_content',
        message: 'A post must have text content or at least one image/video.',
      }, { status: 400 });
    }

    if (!platforms || platforms.length === 0) {
      return NextResponse.json({
        error: 'missing_platforms',
        message: 'Please specify at least one platform to post to.',
      }, { status: 400 });
    }

    if (!postNow && !scheduledAt) {
      return NextResponse.json({
        error: 'missing_schedule',
        message: 'Please provide a scheduled date/time, or specify that you want to post now.',
      }, { status: 400 });
    }

    // Get user's connected channels
    const allChannels = await getChannels(email);
    const limits = SCHEDULER_LIMITS[userPlan];

    // Map requested platforms to channel IDs
    const requestedPlatforms = platforms.map((p: string) => PLATFORM_MAP[p.toLowerCase()] || p.toLowerCase());
    const matchedChannels: { id: string; platformId: string; accountName: string }[] = [];
    const unmatchedPlatforms: string[] = [];

    for (const platId of requestedPlatforms) {
      const channel = allChannels.find(ch => ch.platformId === platId && ch.isActive);
      if (channel) {
        matchedChannels.push({ id: channel.id, platformId: channel.platformId, accountName: channel.accountName });
      } else {
        unmatchedPlatforms.push(platId);
      }
    }

    if (matchedChannels.length === 0) {
      return NextResponse.json({
        error: 'no_channels',
        message: `You don't have any connected channels for the requested platforms (${requestedPlatforms.join(', ')}). Please connect your accounts in the Scheduler → Settings section first.`,
        requestedPlatforms,
        availableChannels: allChannels.map(ch => ({ platformId: ch.platformId, name: ch.accountName })),
      }, { status: 400 });
    }

    // Check platform limits for plan
    if (typeof limits.platforms === 'number' && matchedChannels.length > limits.platforms) {
      return NextResponse.json({
        error: 'platform_limit',
        message: `Your ${userPlan} plan allows posting to ${limits.platforms} platforms at a time. You requested ${matchedChannels.length} platforms. Please select fewer platforms or upgrade your plan.`,
        currentPlan: userPlan,
        limit: limits.platforms,
        requested: matchedChannels.length,
      }, { status: 403 });
    }

    // Check monthly post limit
    if (limits.postsPerMonth !== 'unlimited') {
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();
      const monthPosts = await getPosts(email, { from: monthStart, to: monthEnd });

      if (monthPosts.length >= limits.postsPerMonth) {
        return NextResponse.json({
          error: 'post_limit',
          message: `You've reached your monthly post limit (${limits.postsPerMonth} posts) on the ${userPlan} plan. Please upgrade for unlimited posts.`,
          currentPlan: userPlan,
          limit: limits.postsPerMonth,
          used: monthPosts.length,
        }, { status: 403 });
      }
    }

    // Determine scheduling time
    let finalScheduledAt: string | undefined;
    if (postNow) {
      // Schedule for right now (within 30 seconds — cron picks it up or instant publish triggers)
      finalScheduledAt = new Date(Date.now() + 30 * 1000).toISOString();
    } else {
      finalScheduledAt = scheduledAt;
    }

    // Build media array
    const media = (mediaUrls || []).map((m: any) => ({
      url: m.url,
      type: m.type || 'image',
      name: m.name || 'media',
    }));

    // Create the post via existing scheduling infrastructure
    const post = await createPost({
      userId: email,
      title: `Marko AI: ${text?.slice(0, 50) || 'Scheduled Post'}`,
      content: {
        text: text || '',
        media,
        hashtags: hashtags || [],
        mentions: [],
      },
      platformOverrides: [],
      channelIds: matchedChannels.map(ch => ch.id),
      status: postNow ? 'scheduled' : 'scheduled',
      scheduledAt: finalScheduledAt,
      tags: ['marko-ai'],
    });

    // If posting now, trigger instant cron execution
    if (postNow && post.scheduledAt) {
      try {
        const origin = new URL(req.url).origin;
        fetch(`${origin}/api/scheduling/cron`, { method: 'GET' }).catch(console.error);
      } catch {}
    }

    const platformNames = matchedChannels.map(ch => ch.platformId).join(', ');
    const scheduleTime = postNow ? 'now (being published)' : new Date(finalScheduledAt!).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });

    return NextResponse.json({
      success: true,
      postId: post.id,
      message: postNow
        ? `✅ Your post is being published right now to ${platformNames}!`
        : `✅ Your post has been scheduled for ${scheduleTime} on ${platformNames}.`,
      scheduledPlatforms: matchedChannels.map(ch => ch.platformId),
      unmatchedPlatforms,
      scheduledAt: finalScheduledAt,
      postNow: !!postNow,
      viewInScheduler: '/schedule',
    });
  } catch (e: any) {
    console.error('[Marko Schedule POST] Error:', e);
    return NextResponse.json({ error: e.message || 'Failed to schedule post' }, { status: 500 });
  }
}
