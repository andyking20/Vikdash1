// ============================================================
// VikDash Scheduling — Cron Job: Process Scheduled Posts
// This endpoint is called by Vercel Cron to fire posts at their scheduled time
// Self-triggering: re-pings itself if more posts are due within 5 minutes
// Configuration: vercel.json → crons → /api/scheduling/cron (daily baseline)
// © VikDash. All rights reserved.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { supabase, getChannelById, updatePost, getAccessTokenForPlatform, getAllChannels, updateChannel } from '@/lib/scheduling-db';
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

async function syncChannelMetrics() {
  console.log('[Cron] 🔄 Starting channel metrics sync...');
  try {
    const channels = await getAllChannels();
    console.log(`[Cron] Found ${channels.length} channels to sync.`);
    
    for (const ch of channels) {
      try {
        const platform = ch.platformId.toLowerCase();
        let handle = ch.accountHandle || ch.accountName;
        // Clean handle (remove @, spaces)
        handle = handle.replace(/^@/, '').trim();
        
        let followers = ch.metadata?.followers || 0;
        let likes = ch.metadata?.likes || 0;
        let postsCount = ch.metadata?.postsCount || 0;
        let views = ch.metadata?.views || 0;
        let success = false;

        console.log(`[Cron] Syncing platform=${platform} handle=${handle} (channelId=${ch.id})`);

        // If platform is youtube, try to fetch via API if possible (if accessToken is present)
        if (platform === 'youtube' && ch.accessToken) {
          try {
            const ytRes = await fetch(
              'https://www.googleapis.com/youtube/v3/channels?part=statistics&mine=true',
              { headers: { Authorization: `Bearer ${ch.accessToken}` } }
            );
            if (ytRes.ok) {
              const ytData = await ytRes.json();
              if (ytData.items?.[0]) {
                const stats = ytData.items[0].statistics;
                followers = parseInt(stats.subscriberCount) || 0;
                views = parseInt(stats.viewCount) || 0;
                postsCount = parseInt(stats.videoCount) || 0;
                success = true;
                console.log(`[Cron] YT API Success for @${handle}: ${followers} subs`);
              }
            }
          } catch (e: any) {
            console.warn(`[Cron] YouTube API sync failed for ${handle}:`, e.message);
          }
        }
        
        // If meta (facebook/instagram), try to fetch via Graph API if we have access token
        if ((platform === 'instagram' || platform === 'facebook') && ch.accessToken) {
          try {
            if (platform === 'instagram') {
              const igRes = await fetch(
                `https://graph.facebook.com/v19.0/me/accounts?fields=instagram_business_account{id,name,username,followers_count,media_count}&access_token=${ch.accessToken}`
              );
              if (igRes.ok) {
                const igData = await igRes.json();
                const accounts = igData.data?.filter((p: any) => p.instagram_business_account).map((p: any) => p.instagram_business_account) || [];
                if (accounts[0]) {
                  followers = accounts[0].followers_count || 0;
                  postsCount = accounts[0].media_count || 0;
                  success = true;
                  console.log(`[Cron] IG API Success for @${handle}: ${followers} followers`);
                }
              }
            } else {
              const fbRes = await fetch(
                `https://graph.facebook.com/v19.0/me/accounts?fields=id,name,fan_count,followers_count&access_token=${ch.accessToken}`
              );
              if (fbRes.ok) {
                const fbData = await fbRes.json();
                const page = fbData.data?.[0];
                if (page) {
                  followers = page.followers_count || page.fan_count || 0;
                  likes = page.fan_count || 0;
                  success = true;
                  console.log(`[Cron] FB API Success for page ${page.name}: ${followers} followers`);
                }
              }
            }
          } catch (e: any) {
             console.warn(`[Cron] Meta API sync failed for ${handle}:`, e.message);
          }
        }

        // If threads, try to fetch via Threads Graph API if we have access token
        if (platform === 'threads' && ch.accessToken) {
          try {
            const threadsRes = await fetch(
              `https://graph.threads.net/v1.0/me?fields=id,username,followers_count&access_token=${ch.accessToken}`
            );
            if (threadsRes.ok) {
              const threadsData = await threadsRes.json();
              followers = threadsData.followers_count || 0;
              success = true;
              console.log(`[Cron] Threads API Success for @${handle}: ${followers} followers`);
            }
          } catch (e: any) {
            console.warn(`[Cron] Threads API sync failed for ${handle}:`, e.message);
          }
        }

        // If linkedin, try to fetch via LinkedIn Page / Network API if we have access token
        if (platform === 'linkedin' && ch.accessToken) {
          try {
            const providerUserId = ch.metadata?.providerUserId || ch.metadata?.linkedinSub;
            if (providerUserId) {
              const liRes = await fetch(
                `https://api.linkedin.com/v2/networkSizes/urn:li:person:${providerUserId}?edgeType=COMPANY_FOLLOWED_BY_MEMBER`,
                {
                  headers: {
                    Authorization: `Bearer ${ch.accessToken}`,
                    'X-Restli-Protocol-Version': '2.0.0'
                  }
                }
              );
              if (liRes.ok) {
                const liData = await liRes.json();
                followers = liData.firstDegreeConnectionCount || liData.connectionsCount || 0;
                success = true;
                console.log(`[Cron] LinkedIn API Success for ${handle}: ${followers} connections`);
              } else {
                const orgRes = await fetch(
                  `https://api.linkedin.com/v2/organizationalEntityFollowerStatistics?q=organizationalEntity&organizationalEntity=urn:li:organization:${providerUserId}`,
                  {
                    headers: {
                      Authorization: `Bearer ${ch.accessToken}`,
                      'X-Restli-Protocol-Version': '2.0.0'
                    }
                  }
                );
                if (orgRes.ok) {
                  const orgData = await orgRes.json();
                  const stats = orgData.elements?.[0]?.followerCountsByStaffCountRange?.[0];
                  if (stats) {
                    followers = stats.followerCount || 0;
                    success = true;
                    console.log(`[Cron] LinkedIn Org API Success for ${handle}: ${followers} followers`);
                  }
                }
              }
            }
          } catch (e: any) {
            console.warn(`[Cron] LinkedIn API sync failed for ${handle}:`, e.message);
          }
        }

        // If tiktok, try to fetch via TikTok V2 API if we have access token
        if (platform === 'tiktok' && ch.accessToken) {
          try {
            const ttRes = await fetch(
              'https://open.tiktokapis.com/v2/user/info/?fields=follower_count,following_count,likes_count,video_count',
              { headers: { Authorization: `Bearer ${ch.accessToken}` } }
            );
            if (ttRes.ok) {
              const ttData = await ttRes.json();
              const u = ttData.data?.user;
              if (u) {
                followers = u.follower_count || 0;
                likes = u.likes_count || 0;
                postsCount = u.video_count || 0;
                success = true;
                console.log(`[Cron] TikTok V2 API Success for @${handle}: ${followers} followers`);
              }
            }
          } catch (e: any) {
            console.warn(`[Cron] TikTok API sync failed for ${handle}:`, e.message);
          }
        }

        // Scraper fallback if direct API was not successful or not available
        if (!success) {
          try {
            const { scrapePlatform } = require('@/lib/scrapers');
            const result = await scrapePlatform(platform, handle);
            if (result && result.followers > 0) {
              followers = result.followers || 0;
              likes = result.stats?.likes || 0;
              postsCount = result.stats?.posts || result.stats?.videos || 0;
              success = true;
              console.log(`[Cron] Scraper Success for ${platform} @${handle}: ${followers} followers`);
            }
          } catch (e: any) {
            console.warn(`[Cron] Scraper failed for ${platform} @${handle}:`, e.message);
          }
        }

        // Save back to channel metadata (strictly real synced statistics)
        await updateChannel(ch.id, {
          metadata: {
            ...(ch.metadata || {}),
            followers: success ? followers : 0,
            likes: success ? likes : 0,
            postsCount: success ? postsCount : 0,
            views: success ? views : 0,
            syncedAt: new Date().toISOString(),
            syncMethod: success ? 'live_or_scraper' : 'none'
          }
        });
      } catch (innerErr: any) {
        console.error(`[Cron] Failed to sync channel ${ch.id} (${ch.platformId}):`, innerErr.message);
      }
    }
    console.log('[Cron] ✅ Channel metrics sync completed.');
  } catch (err: any) {
    console.error('[Cron] Critical error during metrics sync:', err.message);
  }
}

export async function GET(req: NextRequest) {
  if (!verifyCronAuth(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Trigger metrics sync in parallel or sequentially (sequentially to make sure it runs before sending analytics)
  await syncChannelMetrics();

  const now = new Date().toISOString();
  console.log(`[Cron] Processing scheduled posts at ${now}`);

  const startTime = Date.now();
  let totalProcessed = 0;
  let allResults: any[] = [];

  try {
    // ── STICK POST RECOVERY ──
    const fiveMinsAgo = new Date(Date.now() - 300000).toISOString();
    const { data: stuckPosts } = await supabase
      .from('scheduled_posts')
      .select('id')
      .eq('status', 'publishing')
      .lte('updated_at', fiveMinsAgo);

    if (stuckPosts && stuckPosts.length > 0) {
      console.log(`[Cron] 🔧 Fixing ${stuckPosts.length} stuck posts to prevent duplicate posting loops...`);
      await supabase.from('scheduled_posts').update({ 
          status: 'failed' as any, 
          error_message: 'Publishing timed out. The system has stopped automatically retrying to prevent duplicate posts. Please check your social accounts before retrying manually.'
      }).in('id', stuckPosts.map(p => p.id));
    }

    // ── FETCH QUEUE FOR NEXT 5 MINUTES ──
    const fiveMinsFromNowQueue = new Date(Date.now() + 300000).toISOString();
    const { data: upcomingPosts } = await supabase
      .from('scheduled_posts')
      .select('*')
      .eq('status', 'scheduled')
      .lte('scheduled_at', fiveMinsFromNowQueue)
      .order('scheduled_at', { ascending: true });

    let localQueue = upcomingPosts || [];
    console.log(`[Cron] 🛒 Fetched Queue of ${localQueue.length} posts scheduled in the next 5 minutes.`);

    // ── MAIN EVERY-SECOND EVENT LOOP (50 seconds max) ──
    // "each and every second you are gonna check so what are the next post which are going live"
    while (Date.now() - startTime < 50000) {
      const startLoopTime = Date.now();

      // Find all posts in the local queue that are due NOW
      const duePosts = localQueue.filter(p => new Date(p.scheduled_at).getTime() <= startLoopTime);

      for (const post of duePosts) {
        // Remove from local queue so it's not processed again
        localQueue = localQueue.filter(p => p.id !== post.id);

        const postId = post.id;
        const userId = post.user_id;

        console.log(`[Cron] 📦 Queue Item Due: Processing ${postId} at exact time...`);

        const channelIds: string[] = post.channel_ids || [];
        const contentText = post.content_text || '';
        const hashtags = (post.content_hashtags || []).join(' ');
        const fullText = hashtags ? `${contentText}\n\n${hashtags}` : contentText;
        const mediaUrls = ((post.content_media || []) as any[]).map((m: any) => m.url).filter(Boolean);
        const mediaType = ((post.content_media || [])[0] as any)?.type === 'video' ? 'video' : 'image';

        // ── Atomic Concurrency Lock ──
        // Attempt to update status to 'publishing' only if it is currently 'scheduled'
        const { data: lockResult, error: lockError } = await supabase
          .from('scheduled_posts')
          .update({ status: 'publishing', updated_at: new Date().toISOString() })
          .eq('id', postId)
          .eq('status', 'scheduled')
          .select('status');

        if (lockError || !lockResult || lockResult.length === 0) {
           console.log(`[Cron] Concurrency Lock failed for post ${postId}. Already processing or published. Skipping.`);
           continue;
        }

        // Recover any existing channel results from a previous timeout to avoid duplicate posting
        let channelResults = channelIds.map(id => ({ channelId: id, success: false, pending: true, message: '', platform: '' }));
        const prevReportsRaw = (post as any).error_message || (post as any).errorMessage;
        if (prevReportsRaw) {
            try {
                const prevReports = JSON.parse(prevReportsRaw);
                if (Array.isArray(prevReports)) {
                   prevReports.forEach(pr => {
                       if (pr.success) {
                           const idx = channelResults.findIndex(cr => cr.channelId === pr.channelId);
                           if (idx !== -1) channelResults[idx] = pr;
                       }
                   });
                }
            } catch(e) {}
        }

        // Run the publish process EXACTLY ONCE for pending/failed channels
        const publishPromises = channelResults.filter(r => r.pending || !r.success).map(async (prevResult) => {
          const channelId = prevResult.channelId;
          let finalOutput;
          try {
            const channel = await getChannelById(channelId);
            if (!channel) {
                finalOutput = { ...prevResult, success: false, pending: false, message: 'Source channel missing.' };
            } else {
                const accessToken = channel.accessToken || await getAccessTokenForPlatform(userId, channel.platformId);
                if (!accessToken) {
                    finalOutput = { ...prevResult, platform: channel.platformId, success: false, pending: false, message: 'Expired credentials. Reconnect required.' };
                } else {
                    const metadata = channel.metadata || {};
                    const targetId = metadata.pageId || metadata.igId || metadata.providerUserId || undefined;
                    const tiktokMetadata = (post.repeat_config as any)?.tiktokMetadata || post.tiktok_metadata || undefined;
                    const youtubeMetadata = (post.repeat_config as any)?.youtubeMetadata || (post as any).youtube_metadata || undefined;
                    
                    const result = await publishToChannel(
                      channel.platformId, 
                      accessToken, 
                      fullText, 
                      mediaUrls, 
                      mediaType as any, 
                      undefined, 
                      tiktokMetadata,
                      targetId,
                      youtubeMetadata
                    );
                    finalOutput = { ...prevResult, platform: channel.platformId, pending: false, ...result };
                }
            }
          } catch (e: any) {
            console.error(`[Cron] Exception for channel ${channelId}:`, e);
            finalOutput = { ...prevResult, success: false, pending: false, message: e.message || 'System timeout during publishing' };
          }
          
          // 🔥 LIVE SAVE: Update DB immediately for this channel so we don't drop it if Vercel times out the rest of the loop!
          const idx = channelResults.findIndex(r => r.channelId === channelId);
          if (idx !== -1) channelResults[idx] = finalOutput as any;
          await updatePost(postId, { failedReason: JSON.stringify(channelResults) } as any);
          return finalOutput;
        });

        await Promise.allSettled(publishPromises);

        // Evaluate final success state after this run
        const allSuccess = channelIds.length > 0 && channelResults.every(r => r.success);

        // Check if there are any failures, and if they are temporary or permanent
        const failedChannels = channelResults.filter(r => !r.success);
        
        let hasTemporaryFailure = false;
        for (const fc of failedChannels) {
           const msg = (fc.message || '').toLowerCase();
           // Determine if failure is temporary or permanent
           // Permanent: expired tokens, unauthorized, invalid file constraints, missing setup
           const isPermanent = 
             msg.includes('expired') || 
             msg.includes('reconnect') || 
             msg.includes('unauthorized') || 
             msg.includes('invalid') || 
             msg.includes('missing') || 
             msg.includes('only supports') || 
             msg.includes('requires');
           
           if (!isPermanent) {
             hasTemporaryFailure = true;
           }
        }

        if (allSuccess) {
          // Success: mark as published
          await updatePost(postId, {
            status: 'published',
            publishedAt: new Date().toISOString(),
            failedReason: JSON.stringify(channelResults),
          } as any);

          // Clean up media files
          if (mediaUrls.length > 0) {
            try {
              const { createClient } = require('@supabase/supabase-js');
              const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
              const SUPA_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
              const BUCKET_NAME = 'vikdash-media';
              if (SUPA_URL && SUPA_SERVICE_KEY) {
                const supabaseAdmin = createClient(SUPA_URL, SUPA_SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false }});
                const filePaths = mediaUrls.map(url => url.split(`/storage/v1/object/public/${BUCKET_NAME}/`)[1]).filter(Boolean);
                if (filePaths.length > 0) await supabaseAdmin.storage.from(BUCKET_NAME).remove(filePaths);
              }
            } catch {}
          }
          allResults.push({ postId, status: 'published' });
        } else if (hasTemporaryFailure) {
          // If we have temporary failure, check retry count (max 3 retries total)
          const currentConfig = (post.repeat_config || {}) as any;
          const retryCount = (currentConfig.retry_count || 0) + 1;

          if (retryCount < 3) {
            // Reschedule for 15 minutes in the future
            const newScheduledAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
            console.log(`[Cron] Post ${postId} has temporary failures. Rescheduling for ${newScheduledAt} (Retry #${retryCount}).`);
            
            await updatePost(postId, {
              status: 'scheduled',
              scheduledAt: newScheduledAt,
              failedReason: JSON.stringify(channelResults),
              repeatConfig: {
                ...currentConfig,
                retry_count: retryCount
              }
            } as any);
            allResults.push({ postId, status: 'rescheduled', retryCount });
          } else {
            // Out of retries, mark as failed
            console.log(`[Cron] Post ${postId} has exhausted all 3 retries. Marking as failed.`);
            await updatePost(postId, {
              status: 'failed',
              failedReason: JSON.stringify(channelResults),
            } as any);
            allResults.push({ postId, status: 'failed', reason: 'Retries exhausted' });
          }
        } else {
          // Permanent failure, do not retry
          console.log(`[Cron] Post ${postId} has permanent failures. Marking as failed.`);
          await updatePost(postId, {
            status: 'failed',
            failedReason: JSON.stringify(channelResults),
          } as any);
          allResults.push({ postId, status: 'failed', reason: 'Permanent failure' });
        }

        totalProcessed++;
      }

      // ── SLEEP CALCULATION FOR EXACT 1 SECOND TICKS ──
      const elapsedLoopTime = Date.now() - startLoopTime;
      const sleepTime = Math.max(1000 - elapsedLoopTime, 200); // Wait up to 1 second but minimum 200ms
      await new Promise(r => setTimeout(r, sleepTime));
    }

    // ALWAYS ensure we check for upcoming pings and schedule a self-ping
    await checkAndScheduleUpcomingPing(req);

    return NextResponse.json({ 
      message: totalProcessed > 0 ? 'Cron batch completed' : 'No posts due', 
      processed: totalProcessed, 
      results: allResults 
    });
  } catch (err: any) {
    console.error('[Cron Critical Error]:', err);
    // Even on crash, try to schedule next ping to keep the loop alive
    await checkAndScheduleUpcomingPing(req).catch(() => {});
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
