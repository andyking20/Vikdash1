// ============================================================
// VikDash Scheduling — Cron Job: Process Scheduled Posts
// This endpoint is called by Vercel Cron to fire posts at their scheduled time
// Self-triggering: re-pings itself if more posts are due within 5 minutes
// Configuration: vercel.json → crons → /api/scheduling/cron (daily baseline)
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
  
  // If no CRON_SECRET set, allow (development mode + self-trigger)
  if (!cronSecret) return true;
  
  return authHeader === `Bearer ${cronSecret}`;
}

// Self-trigger: fire-and-forget a delayed ping to this same endpoint
function scheduleSelfPing(origin: string, delayMs: number) {
  const url = `${origin}/api/scheduling/cron`;
  console.log(`[Cron] Self-ping scheduled in ${Math.round(delayMs / 1000)}s → ${url}`);
  
  // Use setTimeout + fetch-then-forget  
  setTimeout(() => {
    fetch(url, { method: 'GET' }).catch(err => {
      console.error('[Cron] Self-ping failed (non-critical):', err.message);
    });
  }, Math.min(delayMs, 55000)); // Cap at 55s to stay within serverless function timeout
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
      console.log('[Cron] ✅ 0 posts are currently due for execution.');
      // Even if no posts are due NOW, check if any are coming in the next 5 minutes
      await checkAndScheduleUpcomingPing(req);
      return NextResponse.json({ message: 'No posts due', processed: 0 });
    }

    console.log(`[Cron] 📦 Found ${duePosts.length} posts due for immediate execution.`, duePosts.map(p => p.id));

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

        // Extract tiktokMetadata from repeat_config (where it's stored as a sub-field)
        // or from a dedicated tiktok_metadata column if available
        const tiktokMetadata = (post.repeat_config as any)?.tiktokMetadata 
          || post.tiktok_metadata 
          || undefined;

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
        failedReason: JSON.stringify(channelResults),
      } as any);

      // Clean up media files to save storage space if fully published
      if (allSuccess && mediaUrls.length > 0) {
        try {
          const { createClient } = require('@supabase/supabase-js');
          const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
          const SUPA_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
          const BUCKET_NAME = 'vikdash-media';
          if (SUPA_URL && SUPA_SERVICE_KEY) {
            const supabaseAdmin = createClient(SUPA_URL, SUPA_SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false }});
            for (const url of mediaUrls) {
              if (url.includes(`/storage/v1/object/public/${BUCKET_NAME}/`)) {
                const filePath = url.split(`/storage/v1/object/public/${BUCKET_NAME}/`)[1];
                if (filePath) {
                  console.log(`[Cron] Deleting published media: ${filePath}`);
                  await supabaseAdmin.storage.from(BUCKET_NAME).remove([filePath]);
                }
              }
            }
          }
        } catch (e) {
          console.error('[Cron] Failed to clean up media files:', e);
        }
      }

      results.push({ postId, channelResults, status: allSuccess ? 'published' : 'failed' });
    }

    // After processing, check if more posts are coming soon and self-trigger
    await checkAndScheduleUpcomingPing(req);

    return NextResponse.json({ message: 'Cron completed', processed: results.length, results });
  } catch (err: any) {
    console.error('[Cron] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// Check if there are upcoming scheduled posts within the next 5 minutes
// If so, schedule a self-ping to process them when they're due
async function checkAndScheduleUpcomingPing(req: NextRequest) {
  try {
    const fiveMinutesFromNow = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    
    const { data: upcoming } = await supabase
      .from('scheduled_posts')
      .select('scheduled_at')
      .eq('status', 'scheduled')
      .gt('scheduled_at', new Date().toISOString())
      .lte('scheduled_at', fiveMinutesFromNow)
      .order('scheduled_at', { ascending: true })
      .limit(1);

    if (upcoming && upcoming.length > 0 && upcoming[0].scheduled_at) {
      const nextDueTime = new Date(upcoming[0].scheduled_at).getTime();
      const delayMs = Math.max(nextDueTime - Date.now() + 2000, 3000); // +2s buffer, min 3s
      
      const protocol = req.headers.get('x-forwarded-proto') || 'http';
      const host = req.headers.get('host') || 'localhost:3000';
      const origin = `${protocol}://${host}`;
      
      console.log(`[Cron] ⏰ Detected upcoming post at ${upcoming[0].scheduled_at}. Scheduling self-trigger in ${Math.round(delayMs/1000)}s.`);
      scheduleSelfPing(origin, delayMs);
    } else {
      console.log('[Cron] 📭 No upcoming posts found in the next 5 minutes.');
    }
  } catch (e) {
    console.error('[Cron] Upcoming check failed (non-critical):', e);
  }
}
