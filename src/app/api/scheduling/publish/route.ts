// ============================================================
// VikDash Scheduling — Publish API
// Actually publish posts to social platforms via Graph API
// © VikDash. All rights reserved.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { getPostById, updatePost, getChannelById, getAccessTokenForPlatform } from '@/lib/scheduling-db';
import { publishToChannel } from '@/lib/social-publisher';
import { PLATFORM_CONFIGS } from '@/types/scheduling';
import { getUserEmailFromRequest } from '@/lib/session-utils';
import { createClient } from '@supabase/supabase-js';

const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPA_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const BUCKET_NAME = 'vikdash-media';


export async function POST(req: NextRequest) {
  const email = await getUserEmailFromRequest(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { postId, action } = body; // action: 'publish_now' | 'schedule' | 'reschedule'

    if (!postId) {
      return NextResponse.json({ error: 'Post ID is required' }, { status: 400 });
    }

    const post = await getPostById(postId);
    if (!post || post.userId !== email) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    if (action === 'publish_now') {
      // Mark as publishing
      await updatePost(postId, { status: 'publishing' } as any);

      // Build the full post text (content + hashtags)
      let fullText = post.content.text || '';
      if (post.content.hashtags && post.content.hashtags.length > 0) {
        fullText += '\n\n' + post.content.hashtags.join(' ');
      }

      // Collect media URLs
      const mediaUrls = (post.content.media || []).map((m: any) => m.url).filter(Boolean);
      const mediaType = post.content.media?.[0]?.type === 'video' ? 'video' : 'image';

      // ── Parallel Publishing ──
      const publishPromises = post.channelIds.map(async (channelId) => {
        try {
          const channel = await getChannelById(channelId);
          if (!channel) {
            return { channelId, platform: 'unknown', success: false, message: 'Source channel not found in database.' };
          }

          const config = PLATFORM_CONFIGS[channel.platformId];
          const accessToken = channel.accessToken || await getAccessTokenForPlatform(email, channel.platformId);

          if (!accessToken) {
            return {
              channelId,
              platform: config?.name || channel.platformId,
              success: false,
              message: `Connection expired for ${config?.name || channel.platformId}. Please reconnect in Settings.`,
            };
          }

          const tiktokMetadata = post.repeatConfig?.tiktokMetadata || post.tiktokMetadata || (post as any).tiktokMetadata;
          const metadata = channel.metadata || {};
          const targetId = metadata.pageId || metadata.igId || metadata.providerUserId || undefined;

          console.log(`[Publish] Parallel fire to ${channel.platformId} (${channel.accountName})...`);
          const result = await publishToChannel(
            channel.platformId,
            accessToken,
            fullText,
            mediaUrls,
            mediaType as any,
            undefined,
            tiktokMetadata,
            targetId
          );

          return {
            channelId,
            platform: config?.name || channel.platformId,
            success: result.success,
            message: result.message,
            postUrl: result.postUrl,
          };
        } catch (err: any) {
          console.error(`[Publish] Error for channel ${channelId}:`, err);
          return {
            channelId,
            platform: 'unknown',
            success: false,
            message: `Engine error: ${err.message || 'Platform service timeout'}.`
          };
        }
      });

      const results = await Promise.all(publishPromises);
      
      const allSuccess = results.every(r => r.success);
      const anySuccess = results.some(r => r.success);
      const anyFailure = results.some(r => !r.success);

      // Status logic: 
      // If all failed -> 'failed'
      // If some failed / some succeeded -> 'published' (with detailed report)
      // If all succeeded -> 'published'
      const finalStatus = anySuccess ? 'published' : 'failed';

      await updatePost(postId, {
        status: finalStatus,
        publishedAt: anySuccess ? new Date().toISOString() : undefined,
        failedReason: JSON.stringify(results),
      } as any);

      // Clean up media files ONLY if ALL platforms successfully published.
      // If some failed, we keep media for cross-platform retry/reschedule.
      if (allSuccess && mediaUrls.length > 0 && SUPA_URL && SUPA_SERVICE_KEY) {
        try {
          const supabaseAdmin = createClient(SUPA_URL, SUPA_SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false }});
          for (const url of mediaUrls) {
            if (url.includes(`/storage/v1/object/public/${BUCKET_NAME}/`)) {
              const filePath = url.split(`/storage/v1/object/public/${BUCKET_NAME}/`)[1];
              if (filePath) {
                console.log(`[Publish] Deleting published media: ${filePath}`);
                await supabaseAdmin.storage.from(BUCKET_NAME).remove([filePath]);
              }
            }
          }
        } catch (e) {
          console.error('[Publish] Failed to clean up media files:', e);
        }
      }

      return NextResponse.json({ success: anySuccess, results, anyFailure });
    }

    if (action === 'schedule') {
      const { scheduledAt } = body;
      if (!scheduledAt) {
        return NextResponse.json({ error: 'scheduledAt is required for scheduling' }, { status: 400 });
      }
      
      console.log(`[Publish] Scheduling post for future delivery via cron system at: ${scheduledAt}`);
      
      // We rely completely on the internal Vercel cron system for reliable cross-platform scheduling.
      // Instagram and Threads do not reliably support native API time-delayed publishing across all accounts.
      
      await updatePost(postId, {
        status: 'scheduled',
        scheduledAt: scheduledAt,
      } as any);
      
      return NextResponse.json({ success: true, message: 'Post securely scheduled for automated delivery' });
    }

    if (action === 'reschedule') {
      const { scheduledAt } = body;
      if (!scheduledAt) {
        return NextResponse.json({ error: 'scheduledAt is required for rescheduling' }, { status: 400 });
      }
      await updatePost(postId, { scheduledAt });
      return NextResponse.json({ success: true, message: 'Post rescheduled', scheduledAt });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (e: any) {
    console.error('[Publish API] Error:', e);
    return NextResponse.json({ error: e.message || 'Publish failed' }, { status: 500 });
  }
}
