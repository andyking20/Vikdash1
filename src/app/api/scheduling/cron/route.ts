// ============================================================
// VikDash Scheduling — Cron Job: Process Scheduled Posts
// This endpoint is called by Vercel Cron to fire posts at their scheduled time
// Configuration: vercel.json → crons → /api/scheduling/cron
// © VikDash. All rights reserved.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { supabase, getChannelById, updatePost, getAccessTokenForPlatform } from '@/lib/scheduling-db';
import { publishToChannel } from '@/lib/social-publisher';
import { PLATFORM_CONFIGS } from '@/types/scheduling';

// Verify cron secret for security
function verifyCronAuth(req: NextRequest): boolean {
  const authHeader = req.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  
  // If no CRON_SECRET set, allow (development mode)
  if (!cronSecret) return true;
  
  return authHeader === `Bearer ${cronSecret}`;
}

export async function GET(req: NextRequest) {
  if (!verifyCronAuth(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const now = new Date().toISOString();
  console.log(`[Cron] Processing scheduled posts at ${now}`);

  try {
    // Find all posts that are 'scheduled' and their scheduled_at is in the past
    const { data: duePosts, error } = await supabase
      .from('scheduled_posts')
      .select('*')
      .eq('status', 'scheduled')
      .lte('scheduled_at', now)
      .limit(10); // Process max 10 at a time

    if (error) {
      console.error('[Cron] DB query error:', error);
      return NextResponse.json({ error: 'DB error', details: error.message }, { status: 500 });
    }

    if (!duePosts || duePosts.length === 0) {
      return NextResponse.json({ message: 'No posts due', processed: 0 });
    }

    console.log(`[Cron] Found ${duePosts.length} posts to publish`);

    const results: any[] = [];

    for (const post of duePosts) {
      const postId = post.id;
      const userId = post.user_id;
      const channelIds: string[] = post.channel_ids || [];
      const contentText = post.content_text || '';
      const hashtags = (post.content_hashtags || []).join(' ');
      const fullText = hashtags ? `${contentText}\n\n${hashtags}` : contentText;
      const mediaUrls = ((post.content_media || []) as any[]).map((m: any) => m.url).filter(Boolean);
      const mediaType = ((post.content_media || [])[0] as any)?.type === 'video' ? 'video' : 'image';

      // Mark as publishing
      await updatePost(postId, { status: 'publishing' } as any);

      const channelResults: any[] = [];
      
      for (const channelId of channelIds) {
        const channel = await getChannelById(channelId);
        if (!channel) {
          channelResults.push({ channelId, success: false, message: 'Channel not found' });
          continue;
        }

        const accessToken = channel.accessToken || await getAccessTokenForPlatform(userId, channel.platformId);
        if (!accessToken) {
          channelResults.push({ channelId, platform: channel.platformId, success: false, message: 'No access token' });
          continue;
        }

        const tiktokMetadata = (post.repeat_config as any)?.tiktokMetadata;

        const result = await publishToChannel(
          channel.platformId,
          accessToken,
          fullText,
          mediaUrls,
          mediaType as any,
          undefined,
          tiktokMetadata
        );

        channelResults.push({
          channelId,
          platform: channel.platformId,
          ...result,
        });
      }

      const allSuccess = channelResults.every((r: any) => r.success);
      const anySuccess = channelResults.some((r: any) => r.success);

      await updatePost(postId, {
        status: allSuccess ? 'published' : anySuccess ? 'published' : 'failed',
        publishedAt: anySuccess ? new Date().toISOString() : undefined,
        failedReason: allSuccess ? undefined : channelResults.filter((r: any) => !r.success).map((r: any) => r.message).join('; '),
      } as any);

      results.push({ postId, channelResults, status: allSuccess ? 'published' : 'failed' });
    }

    return NextResponse.json({ message: 'Cron completed', processed: results.length, results });
  } catch (err: any) {
    console.error('[Cron] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
