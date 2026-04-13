// ============================================================
// VikDash Scheduling — Publish API
// Simulate publishing posts to social platforms
// © VikDash. All rights reserved.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { getPostById, updatePost, getChannelById } from '@/lib/scheduling-db';
import { PLATFORM_CONFIGS } from '@/types/scheduling';

async function getUserEmail(req: NextRequest): Promise<string | null> {
  const sessionToken =
    req.cookies.get('next-auth.session-token')?.value ||
    req.cookies.get('__Secure-next-auth.session-token')?.value ||
    req.cookies.get('authjs.session-token')?.value ||
    req.cookies.get('__Secure-authjs.session-token')?.value;
  if (!sessionToken) return null;
  return 'user@vikdash.com';
}

export async function POST(req: NextRequest) {
  const email = await getUserEmail(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { postId, action } = body; // action: 'publish_now' | 'schedule' | 'reschedule'

    if (!postId) {
      return NextResponse.json({ error: 'Post ID is required' }, { status: 400 });
    }

    const post = getPostById(postId);
    if (!post || post.userId !== email) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    if (action === 'publish_now') {
      // Simulate publishing to each channel
      const results: { channelId: string; platform: string; success: boolean; message: string }[] = [];

      for (const channelId of post.channelIds) {
        const channel = getChannelById(channelId);
        if (!channel) {
          results.push({ channelId, platform: 'unknown', success: false, message: 'Channel not found' });
          continue;
        }

        const config = PLATFORM_CONFIGS[channel.platformId];

        // Simulate publishing — in future, this calls the actual API
        // For now, all publishes "succeed" after a simulated delay
        results.push({
          channelId,
          platform: config.name,
          success: true,
          message: `Successfully published to ${config.name} (${channel.accountName})`,
        });
      }

      const allSuccess = results.every(r => r.success);
      updatePost(postId, {
        status: allSuccess ? 'published' : 'failed',
        publishedAt: allSuccess ? new Date().toISOString() : undefined,
        failedReason: allSuccess ? undefined : results.filter(r => !r.success).map(r => r.message).join('; '),
        analytics: {
          postId,
          impressions: Math.floor(Math.random() * 1000) + 100,
          reach: Math.floor(Math.random() * 800) + 50,
          likes: Math.floor(Math.random() * 100),
          comments: Math.floor(Math.random() * 20),
          shares: Math.floor(Math.random() * 30),
          saves: Math.floor(Math.random() * 15),
          clicks: Math.floor(Math.random() * 50),
          engagementRate: parseFloat((Math.random() * 5 + 1).toFixed(2)),
          lastUpdated: new Date().toISOString(),
        },
      });

      return NextResponse.json({ success: allSuccess, results });
    }

    if (action === 'schedule') {
      const { scheduledAt } = body;
      if (!scheduledAt) {
        return NextResponse.json({ error: 'scheduledAt is required for scheduling' }, { status: 400 });
      }
      updatePost(postId, { status: 'scheduled', scheduledAt });
      return NextResponse.json({ success: true, message: 'Post scheduled' });
    }

    if (action === 'reschedule') {
      const { scheduledAt } = body;
      if (!scheduledAt) {
        return NextResponse.json({ error: 'scheduledAt is required for rescheduling' }, { status: 400 });
      }
      updatePost(postId, { scheduledAt });
      return NextResponse.json({ success: true, message: 'Post rescheduled' });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Publish failed' }, { status: 500 });
  }
}
