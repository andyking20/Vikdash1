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

      const results: { channelId: string; platform: string; success: boolean; message: string; postUrl?: string }[] = [];

      // Build the full post text (content + hashtags)
      let fullText = post.content.text || '';
      if (post.content.hashtags && post.content.hashtags.length > 0) {
        fullText += '\n\n' + post.content.hashtags.join(' ');
      }

      // Collect media URLs
      const mediaUrls = (post.content.media || []).map((m: any) => m.url).filter(Boolean);
      const mediaType = post.content.media?.[0]?.type === 'video' ? 'video' : 'image';

      for (const channelId of post.channelIds) {
        const channel = await getChannelById(channelId);
        if (!channel) {
          results.push({ channelId, platform: 'unknown', success: false, message: 'Channel not found' });
          continue;
        }

        const config = PLATFORM_CONFIGS[channel.platformId];

        // Get the access token for this platform
        const accessToken = channel.accessToken || await getAccessTokenForPlatform(email, channel.platformId);

        if (!accessToken) {
          results.push({
            channelId,
            platform: config?.name || channel.platformId,
            success: false,
            message: `No access token found for ${config?.name || channel.platformId}. Please reconnect the channel.`,
          });
          continue;
        }

        // Actually publish via Meta Graph API
        console.log(`[Publish] Posting to ${channel.platformId} (${channel.accountName})...`);
        const result = await publishToChannel(
          channel.platformId,
          accessToken,
          fullText,
          mediaUrls,
          mediaType as any
        );

        results.push({
          channelId,
          platform: config?.name || channel.platformId,
          success: result.success,
          message: result.message,
          postUrl: result.postUrl,
        });
      }

      const allSuccess = results.every(r => r.success);
      const anySuccess = results.some(r => r.success);

      await updatePost(postId, {
        status: allSuccess ? 'published' : anySuccess ? 'published' : 'failed',
        publishedAt: anySuccess ? new Date().toISOString() : undefined,
        failedReason: allSuccess ? undefined : results.filter(r => !r.success).map(r => r.message).join('; '),
      } as any);

      return NextResponse.json({ success: anySuccess, results });
    }

    if (action === 'schedule') {
      const { scheduledAt } = body;
      if (!scheduledAt) {
        return NextResponse.json({ error: 'scheduledAt is required for scheduling' }, { status: 400 });
      }
      
      // Check if scheduled time is in the past or within 1 minute — publish immediately
      const scheduledTime = new Date(scheduledAt).getTime();
      const now = Date.now();
      const ONE_MINUTE = 60 * 1000;
      
      if (scheduledTime <= now + ONE_MINUTE) {
        console.log(`[Publish] Scheduled time is in the past or within 1 min, publishing immediately...`);
        // Set status to scheduled first, then trigger immediate publish
        await updatePost(postId, { status: 'scheduled', scheduledAt });
        
        // Trigger immediate publish by recursively calling publish_now
        const publishBody = JSON.stringify({ postId, action: 'publish_now' });
        // Re-invoke the publish logic inline (not via fetch to avoid cookie issues)
        await updatePost(postId, { status: 'publishing' } as any);
        
        const results: { channelId: string; platform: string; success: boolean; message: string; postUrl?: string }[] = [];
        let fullText = post.content.text || '';
        if (post.content.hashtags && post.content.hashtags.length > 0) {
          fullText += '\n\n' + post.content.hashtags.join(' ');
        }
        const mediaUrls = (post.content.media || []).map((m: any) => m.url).filter(Boolean);
        const mediaType = post.content.media?.[0]?.type === 'video' ? 'video' : 'image';
        
        for (const channelId of post.channelIds) {
          const channel = await getChannelById(channelId);
          if (!channel) {
            results.push({ channelId, platform: 'unknown', success: false, message: 'Channel not found' });
            continue;
          }
          const config = PLATFORM_CONFIGS[channel.platformId];
          const accessToken = channel.accessToken || await getAccessTokenForPlatform(email, channel.platformId);
          if (!accessToken) {
            results.push({ channelId, platform: config?.name || channel.platformId, success: false, message: `No access token for ${config?.name}. Reconnect channel.` });
            continue;
          }
          console.log(`[Publish] Auto-publishing scheduled post to ${channel.platformId} (${channel.accountName})...`);
          const result = await publishToChannel(channel.platformId, accessToken, fullText, mediaUrls, mediaType as any);
          results.push({ channelId, platform: config?.name || channel.platformId, success: result.success, message: result.message, postUrl: result.postUrl });
        }
        
        const allSuccess = results.every(r => r.success);
        const anySuccess = results.some(r => r.success);
        await updatePost(postId, {
          status: allSuccess ? 'published' : anySuccess ? 'published' : 'failed',
          publishedAt: anySuccess ? new Date().toISOString() : undefined,
          failedReason: allSuccess ? undefined : results.filter(r => !r.success).map(r => r.message).join('; '),
        } as any);
        
        return NextResponse.json({ success: anySuccess, message: 'Post published immediately (scheduled time was past)', results });
      }
      
      await updatePost(postId, { status: 'scheduled', scheduledAt });
      return NextResponse.json({ success: true, message: 'Post scheduled successfully', scheduledAt });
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
