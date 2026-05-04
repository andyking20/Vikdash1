// ============================================================
// VikDash — Marko AI → Scheduler Bridge API (v2)
// Allows Marko to schedule posts on behalf of the user.
// Handles: media attachment, platform defaults (YouTube, TikTok, etc.),
// plan enforcement, and reliable cron triggering.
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
    let finalScheduledAt: string;
    if (postNow) {
      // Schedule 10 seconds from now — cron picks it up instantly
      finalScheduledAt = new Date(Date.now() + 10 * 1000).toISOString();
    } else {
      finalScheduledAt = scheduledAt;
    }

    // Build media array from uploaded files
    const media = (mediaUrls || []).map((m: any) => ({
      url: m.url,
      type: m.type || 'image',
      name: m.name || 'media',
    }));

    // Determine media type for platform-specific logic
    const hasVideo = media.some((m: any) => m.type === 'video');
    const hasImage = media.some((m: any) => m.type === 'image' || m.type === 'gif');
    const primaryMediaType = hasVideo ? 'video' : 'image';

    // ═══════════════════════════════════════════════════════
    // PLATFORM-SPECIFIC DEFAULTS
    // ═══════════════════════════════════════════════════════

    const caption = text || '';
    const hasPlatform = (pid: string) => matchedChannels.some(ch => ch.platformId === pid);

    // ── YouTube Defaults ──
    // Images → community post (currently YouTube API doesn't support community via API, 
    // so we only send videos directly; images are saved in scheduler for manual community posting)
    // Videos → public, People & Blogs (22), not-made-for-kids, title = caption
    let youtubeMetadata: any = undefined;
    if (hasPlatform('youtube')) {
      if (hasVideo) {
        youtubeMetadata = {
          title: caption.substring(0, 100) || 'Posted via VikDash',
          description: caption,
          privacy_status: 'public',
          made_for_kids: false,
          category_id: '22', // People & Blogs
          tags: (hashtags || []).map((h: string) => h.replace('#', '')).join(','),
        };
        console.log('[Marko Schedule] YouTube defaults: public video, not-for-kids, category People & Blogs');
      } else if (hasImage) {
        // Images can't be directly pushed to YouTube community via API
        // Save in scheduler with note — will appear in scheduler for reference
        console.log('[Marko Schedule] YouTube image: saved in scheduler (community posts not supported via API)');
      }
    }

    // ── TikTok Defaults ──
    // Videos only. Default: PUBLIC_TO_EVERYONE, allow comments, allow duet, allow stitch
    // Images: TikTok doesn't support image-only posts, skip
    let tiktokMetadata: any = undefined;
    if (hasPlatform('tiktok')) {
      if (hasVideo) {
        tiktokMetadata = {
          privacy_level: 'PUBLIC_TO_EVERYONE',
          allow_comment: true,
          allow_duet: true,
          allow_stitch: true,
        };
        console.log('[Marko Schedule] TikTok defaults: PUBLIC_TO_EVERYONE, all interactions enabled');
      } else if (hasImage && !hasVideo) {
        // TikTok doesn't support image uploads — remove TikTok from channels for this post
        console.log('[Marko Schedule] TikTok does not support image posts, skipping TikTok for this post');
      }
    }

    // ── Facebook & Instagram ──
    // These require Graph API (save in scheduler, cron will handle publishing)
    // Media is saved to Supabase storage and the cron will use those URLs

    // ── LinkedIn ──
    // Direct push via LinkedIn API (cron handles it)
    // No special metadata needed, uses defaults

    // Filter out TikTok if only images (no video)
    let finalChannelIds = matchedChannels.map(ch => ch.id);
    const skippedPlatforms: string[] = [];
    if (hasImage && !hasVideo) {
      const tiktokChannel = matchedChannels.find(ch => ch.platformId === 'tiktok');
      if (tiktokChannel) {
        finalChannelIds = finalChannelIds.filter(id => id !== tiktokChannel.id);
        skippedPlatforms.push('tiktok (images not supported)');
      }
    }

    // Create the post via existing scheduling infrastructure
    const postData: any = {
      userId: email,
      title: caption.substring(0, 100) || 'Marko AI Post',
      content: {
        text: caption,
        media,
        hashtags: hashtags || [],
        mentions: [],
      },
      platformOverrides: [],
      channelIds: finalChannelIds,
      status: 'scheduled' as const,
      scheduledAt: finalScheduledAt,
      tags: ['marko-ai'],
    };

    // Attach platform metadata via repeatConfig carrier (DB-safe)
    if (tiktokMetadata || youtubeMetadata) {
      postData.repeatConfig = {
        ...(tiktokMetadata ? { tiktokMetadata } : {}),
      };
      if (youtubeMetadata) {
        postData.youtubeMetadata = youtubeMetadata;
      }
    }

    // Store TikTok metadata
    if (tiktokMetadata) {
      postData.tiktokMetadata = tiktokMetadata;
    }

    const post = await createPost(postData);

    console.log(`[Marko Schedule] ✅ Post created: ${post.id}, channels: ${finalChannelIds.length}, media: ${media.length}, scheduledAt: ${finalScheduledAt}`);

    // ═══════════════════════════════════════════════════════
    // RELIABLE CRON TRIGGER (multiple strategies)
    // ═══════════════════════════════════════════════════════
    const origin = new URL(req.url).origin;
    
    if (postNow) {
      // Strategy 1: Immediate cron trigger
      console.log('[Marko Schedule] Triggering immediate cron execution...');
      triggerCron(origin);
      // Strategy 2: Delayed backup trigger (5 seconds later)
      setTimeout(() => triggerCron(origin), 5000);
      // Strategy 3: Third attempt at 15 seconds 
      setTimeout(() => triggerCron(origin), 15000);
    } else {
      // For scheduled posts, still ping cron to register the upcoming post
      triggerCron(origin);
    }

    const activePlatformNames = matchedChannels
      .filter(ch => finalChannelIds.includes(ch.id))
      .map(ch => ch.platformId)
      .join(', ');
    const scheduleTime = postNow 
      ? 'now (publishing in progress)' 
      : new Date(finalScheduledAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });

    let successMessage = postNow
      ? `✅ Your post is being published right now to ${activePlatformNames}!`
      : `✅ Your post has been scheduled for ${scheduleTime} on ${activePlatformNames}.`;

    if (skippedPlatforms.length > 0) {
      successMessage += ` (Skipped: ${skippedPlatforms.join(', ')})`;
    }
    if (media.length > 0) {
      successMessage += ` | ${media.length} media file(s) attached.`;
    }

    return NextResponse.json({
      success: true,
      postId: post.id,
      message: successMessage,
      scheduledPlatforms: matchedChannels.filter(ch => finalChannelIds.includes(ch.id)).map(ch => ch.platformId),
      unmatchedPlatforms,
      skippedPlatforms,
      scheduledAt: finalScheduledAt,
      postNow: !!postNow,
      mediaCount: media.length,
      viewInScheduler: '/schedule',
    });
  } catch (e: any) {
    console.error('[Marko Schedule POST] Error:', e);
    return NextResponse.json({ error: e.message || 'Failed to schedule post' }, { status: 500 });
  }
}

// Fire-and-forget cron trigger with error catching
function triggerCron(origin: string) {
  fetch(`${origin}/api/scheduling/cron`, { 
    method: 'GET',
    headers: { 'x-marko-trigger': 'true' }
  }).then(res => {
    console.log(`[Marko Schedule] Cron trigger response: ${res.status}`);
  }).catch(err => {
    console.error('[Marko Schedule] Cron trigger failed:', err.message);
  });
}
