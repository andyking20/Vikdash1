import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { Channel, Post, PlatformId, PostStatus, Plug, PostingSet } from '@/types/scheduling';

const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mock.supabase.co';
const SUPA_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'mock';
const isMock = SUPA_URL.includes('your-project') || SUPA_URL.includes('mock');

export const supabase = createClient(SUPA_URL, SUPA_KEY);

// ============================================
// VERCEL-COMPATIBLE FALLBACK (Memory + /tmp)
// ============================================
const TMP_DB = path.join(os.tmpdir(), 'vikdash-scheduler-cache.json');

declare global {
  var _vikdashSchedulerCache: any;
}

function getCache() {
  if (global._vikdashSchedulerCache) return global._vikdashSchedulerCache;
  try {
    if (fs.existsSync(TMP_DB)) {
      const raw = JSON.parse(fs.readFileSync(TMP_DB, 'utf-8'));
      global._vikdashSchedulerCache = raw;
      return raw;
    }
  } catch(e) {}
  const fresh = { channels: [] as any[], posts: [] as any[] };
  global._vikdashSchedulerCache = fresh;
  return fresh;
}

function saveCache(data: any) {
  global._vikdashSchedulerCache = data;
  try {
    fs.writeFileSync(TMP_DB, JSON.stringify(data), 'utf-8');
  } catch(e) {}
}

// ============================================
// CHANNELS
// ============================================

export async function getChannels(userId: string): Promise<Channel[]> {
  if (isMock) {
    return getCache().channels.filter((c: any) => c.userId === userId);
  }
  
  const { data, error } = await supabase
    .from('scheduling_channels')
    .select('*')
    .eq('user_id', userId);
  
  if (error) {
    console.error('Supabase getChannels Error:', error);
    return getCache().channels.filter((c: any) => c.userId === userId);
  }
  if (!data) return [];
  
  return data.map(d => ({
    id: d.id,
    userId: d.user_id,
    platformId: d.platform_id as PlatformId,
    accountName: d.account_name,
    accountHandle: d.account_handle,
    avatarUrl: d.avatar_url,
    accessToken: d.access_token,
    refreshToken: d.refresh_token,
    metadata: d.metadata,
    isActive: d.is_active,
    connectedAt: d.connected_at
  }));
}

export async function addChannel(channel: Omit<Channel, 'id' | 'connectedAt' | 'isActive'>): Promise<Channel> {
  const providerUserId = channel.metadata?.providerUserId || channel.metadata?.facebookUserId || channel.metadata?.sourceUserId;
  
  // Check if this channel already exists for the user
  const existingChannels = await getChannels(channel.userId);
  const existing = existingChannels.find(c => 
    c.platformId === channel.platformId && 
    (c.metadata?.providerUserId === providerUserId || c.accountName === channel.accountName)
  );

  if (existing) {
    console.log(`[addChannel] Found existing channel ${existing.id}, updating token...`);
    await updateChannel(existing.id, {
      accessToken: channel.accessToken,
      refreshToken: channel.refreshToken,
      avatarUrl: channel.avatarUrl,
      accountName: channel.accountName,
      accountHandle: channel.accountHandle,
      metadata: { ...existing.metadata, ...channel.metadata }
    });
    return { ...existing, isActive: true };
  }

  const chId = `ch_${Date.now()}_${Math.random().toString(36).substring(2,9)}`;
  const connectedAt = new Date().toISOString();
  
  // Always save to cache (fallback persistence)
  const cache = getCache();
  const cachedCh = { ...channel, id: chId, isActive: true, connectedAt };
  cache.channels.push(cachedCh);
  saveCache(cache);
  
  if (isMock) {
    return cachedCh as Channel;
  }

  const newChannel = {
    id: chId,
    user_id: channel.userId,
    platform_id: channel.platformId,
    account_name: channel.accountName,
    account_handle: channel.accountHandle,
    avatar_url: channel.avatarUrl,
    access_token: channel.accessToken,
    refresh_token: channel.refreshToken,
    metadata: channel.metadata || {},
    is_active: true,
    connected_at: connectedAt
  };

  const { error } = await supabase.from('scheduling_channels').insert([newChannel]);
  if (error) {
    console.error('Supabase addChannel Error:', error);
  }
  
  return cachedCh as Channel;
}

export async function updateChannel(id: string, updates: Partial<Channel>): Promise<Channel | undefined> {
  // Update cache
  const cache = getCache();
  const idx = cache.channels.findIndex((c: any) => c.id === id);
  if (idx >= 0) {
    cache.channels[idx] = { ...cache.channels[idx], ...updates };
    saveCache(cache);
  }

  if (!isMock) {
    const snaked: any = {};
    if (updates.isActive !== undefined) snaked.is_active = updates.isActive;
    if (updates.accessToken !== undefined) snaked.access_token = updates.accessToken;
    if (updates.refreshToken !== undefined) snaked.refresh_token = updates.refreshToken;
    if (updates.metadata !== undefined) snaked.metadata = updates.metadata;
    if (updates.avatarUrl !== undefined) snaked.avatar_url = updates.avatarUrl;
    if (updates.accountName !== undefined) snaked.account_name = updates.accountName;
    if (updates.accountHandle !== undefined) snaked.account_handle = updates.accountHandle;
    
    await supabase.from('scheduling_channels').update(snaked).eq('id', id);
  }

  return getChannelById(id);
}

export async function deleteChannel(id: string): Promise<boolean> {
  // Remove from cache
  const cache = getCache();
  cache.channels = cache.channels.filter((c: any) => c.id !== id);
  saveCache(cache);

  if (!isMock) {
    const { error } = await supabase.from('scheduling_channels').delete().eq('id', id);
    return !error;
  }
  return true;
}

export async function getChannelById(id: string): Promise<Channel | undefined> {
  // Check cache first
  const cache = getCache();
  const cached = cache.channels.find((c: any) => c.id === id);
  if (cached) return cached as Channel;

  if (isMock) return undefined;

  const { data } = await supabase.from('scheduling_channels').select('*').eq('id', id).single();
  if (!data) return undefined;
  return {
    id: data.id,
    userId: data.user_id,
    platformId: data.platform_id,
    accountName: data.account_name,
    accountHandle: data.account_handle,
    avatarUrl: data.avatar_url,
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    metadata: data.metadata || {},
    isActive: data.is_active,
    connectedAt: data.connected_at
  };
}

// ============================================
// POSTS
// ============================================

export async function getPosts(userId: string, filters?: {
  status?: PostStatus; channelId?: string; from?: string; to?: string; tag?: string;
}): Promise<Post[]> {
  if (isMock) {
    let posts = getCache().posts.filter((p: any) => p.userId === userId);
    if (filters?.status) posts = posts.filter((p: any) => p.status === filters.status);
    if (filters?.channelId) posts = posts.filter((p: any) => p.channelIds?.includes(filters.channelId));
    if (filters?.from) posts = posts.filter((p: any) => (p.scheduledAt||p.createdAt) >= filters.from!);
    if (filters?.to) posts = posts.filter((p: any) => (p.scheduledAt||p.createdAt) <= filters.to!);
    if (filters?.tag) posts = posts.filter((p: any) => p.tags?.includes(filters.tag));
    return posts;
  }

  // Query Supabase — fetch ALL posts for this user in the date range
  // We also include posts with no scheduled_at (drafts) if no date filter
  let query = supabase.from('scheduled_posts').select('*').eq('user_id', userId);
  
  if (filters?.status) query = query.eq('status', filters.status);
  if (filters?.from) query = query.gte('scheduled_at', filters.from);
  if (filters?.to) query = query.lte('scheduled_at', filters.to);

  const { data, error } = await query;
  if (error) {
    console.error('[getPosts] Supabase Error:', error.message, error.details);
    // Fallback to cache
    let posts = getCache().posts.filter((p: any) => p.userId === userId);
    if (filters?.status) posts = posts.filter((p: any) => p.status === filters.status);
    return posts;
  }
  if (!data || data.length === 0) {
    console.log(`[getPosts] Supabase returned 0 posts for user=${userId}, from=${filters?.from}, to=${filters?.to}`);
    return [];
  }
  
  let validData = data;
  if (filters?.channelId) {
    validData = validData.filter(p => (p.channel_ids || []).includes(filters.channelId));
  }
  if (filters?.tag) {
    validData = validData.filter(p => (p.tags || []).includes(filters.tag));
  }

  console.log(`[getPosts] Found ${validData.length} posts from Supabase`);

  return validData.map(d => ({
    id: d.id,
    userId: d.user_id,
    title: d.title,
    content: {
      text: d.content_text,
      media: d.content_media || [],
      hashtags: d.content_hashtags || [],
      mentions: d.content_mentions || [],
      firstComment: d.content_first_comment
    },
    channelIds: d.channel_ids || [],
    status: d.status,
    scheduledAt: d.scheduled_at,
    tags: d.tags || [],
    repeatConfig: d.repeat_config,
    delayMinutes: d.delay_minutes,
    errorMessage: d.error_message,
    publishedUrls: d.published_urls,
    createdAt: d.created_at,
    updatedAt: d.updated_at
  }));
}

export async function createPost(post: Omit<Post, 'id' | 'createdAt' | 'updatedAt'>): Promise<Post> {
  const pId = `post_${Date.now()}_${Math.random().toString(36).substring(2,9)}`;
  const now = new Date().toISOString();

  // Always save to cache first (immediate local persistence)
  const cache = getCache();
  const newP = { ...post, id: pId, createdAt: now, updatedAt: now };
  cache.posts.push(newP);
  saveCache(cache);

  if (isMock) {
    return newP as Post;
  }

  // Build the Supabase insert object using ONLY columns that exist in the schema.
  // The table schema from 003_scheduling_system.sql defines these columns:
  // id, user_id, title, content_text, content_media, content_hashtags, content_mentions,
  // content_first_comment, channel_ids, status, scheduled_at, tags, repeat_config,
  // delay_minutes, error_message, published_urls, created_at, updated_at
  const newPost: Record<string, any> = {
    id: pId,
    user_id: post.userId,
    title: post.title || '',
    content_text: post.content.text,
    content_media: post.content.media || [],
    content_hashtags: post.content.hashtags || [],
    content_mentions: post.content.mentions || [],
    content_first_comment: post.content.firstComment || null,
    channel_ids: post.channelIds || [],
    status: post.status,
    scheduled_at: post.scheduledAt || null,
    tags: post.tags || [],
    repeat_config: post.repeatConfig || null,
    delay_minutes: post.delayMinutes || null,
    created_at: now,
    updated_at: now
  };

  // Store tiktokMetadata and youtubeMetadata inside the repeat_config JSONB as a safe carrier
  // since we don't have dedicated columns for them yet.
  if ((post as any).tiktokMetadata || (post as any).youtubeMetadata) {
    newPost.repeat_config = {
      ...(post.repeatConfig || {}),
      ...((post as any).tiktokMetadata ? { tiktokMetadata: (post as any).tiktokMetadata } : {}),
      ...((post as any).youtubeMetadata ? { youtubeMetadata: (post as any).youtubeMetadata } : {}),
    };
  }

  console.log(`[createPost] Inserting post ${pId} for user ${post.userId}, status=${post.status}, scheduled_at=${post.scheduledAt}`);

  const { error } = await supabase.from('scheduled_posts').insert([newPost]);
  if (error) {
    console.error('[createPost] Supabase INSERT Error:', error.message, error.details, error.hint);
    // Post is still in cache, so it won't be completely lost for this container
    // But we need to surface the error so future queries work
  } else {
    console.log(`[createPost] Successfully saved post ${pId} to Supabase`);
  }
  
  return newP as Post;
}

export async function updatePost(id: string, updates: Partial<Post>): Promise<Post | undefined> {
  // Update cache
  const cache = getCache();
  const idx = cache.posts.findIndex((p: any) => p.id === id);
  if (idx >= 0) {
    cache.posts[idx] = { ...cache.posts[idx], ...updates, updatedAt: new Date().toISOString() };
    saveCache(cache);
  }

  if (!isMock) {
    const snaked: any = { updated_at: new Date().toISOString() };
    if (updates.status !== undefined) snaked.status = updates.status;
    if (updates.scheduledAt !== undefined) snaked.scheduled_at = updates.scheduledAt;
    if (updates.errorMessage !== undefined) snaked.error_message = updates.errorMessage;
    if ((updates as any).publishedAt !== undefined) snaked.published_at = (updates as any).publishedAt;
    if ((updates as any).failedReason !== undefined) snaked.error_message = (updates as any).failedReason;
    if (updates.channelIds !== undefined) snaked.channel_ids = updates.channelIds;
    if (updates.title !== undefined) snaked.title = updates.title;
    if (updates.tags !== undefined) snaked.tags = updates.tags;
    if (updates.content) {
      if (updates.content.text !== undefined) snaked.content_text = updates.content.text;
      if (updates.content.media !== undefined) snaked.content_media = updates.content.media;
      if (updates.content.hashtags !== undefined) snaked.content_hashtags = updates.content.hashtags;
      if (updates.content.mentions !== undefined) snaked.content_mentions = updates.content.mentions;
      if (updates.content.firstComment !== undefined) snaked.content_first_comment = updates.content.firstComment;
    }
    // Platform metadata stored in repeat_config JSONB
    if ((updates as any).tiktokMetadata || (updates as any).youtubeMetadata) {
      const existingConfig = (updates as any).repeatConfig || {};
      snaked.repeat_config = {
        ...existingConfig,
        ...((updates as any).tiktokMetadata ? { tiktokMetadata: (updates as any).tiktokMetadata } : {}),
        ...((updates as any).youtubeMetadata ? { youtubeMetadata: (updates as any).youtubeMetadata } : {}),
      };
    } else if (updates.repeatConfig !== undefined) {
      snaked.repeat_config = updates.repeatConfig;
    }
    
    const { error } = await supabase.from('scheduled_posts').update(snaked).eq('id', id);
    if (error) {
      console.error(`[updatePost] Supabase UPDATE Error for ${id}:`, error.message);
    }
  }

  return getPostById(id);
}

export async function deletePost(id: string): Promise<boolean> {
  const cache = getCache();
  cache.posts = cache.posts.filter((p: any) => p.id !== id);
  saveCache(cache);

  if (!isMock) {
    const { error } = await supabase.from('scheduled_posts').delete().eq('id', id);
    return !error;
  }
  return true;
}

export async function getPostById(id: string): Promise<Post | undefined> {
  // Check cache first
  const cache = getCache();
  const cached = cache.posts.find((p: any) => p.id === id);
  if (cached) return cached as Post;

  if (isMock) return undefined;

  const { data } = await supabase.from('scheduled_posts').select('*').eq('id', id).single();
  if (!data) return undefined;
  return {
    id: data.id,
    userId: data.user_id,
    title: data.title,
    content: {
      text: data.content_text,
      media: data.content_media || [],
      hashtags: data.content_hashtags || [],
      mentions: data.content_mentions || [],
      firstComment: data.content_first_comment
    },
    channelIds: data.channel_ids || [],
    status: data.status,
    scheduledAt: data.scheduled_at,
    tags: data.tags || [],
    errorMessage: data.error_message,
    publishedUrls: data.published_urls,
    createdAt: data.created_at,
    updatedAt: data.updated_at
  };
}

// ============================================
// CALENDAR & STATS
// ============================================

export async function getCalendarEvents(userId: string, from: string, to: string) {
  const posts = await getPosts(userId, { from, to });
  const channels = await getChannels(userId);
  const chMap = Object.fromEntries(channels.map(c => [c.id, c.platformId]));

  console.log(`[getCalendarEvents] Building ${posts.length} events from posts for user=${userId}`);
  return posts.map(p => {
    const pChannelIds = p.channelIds || [];
    let platforms = Array.from(new Set(pChannelIds.map((cid: string) => chMap[cid]).filter(Boolean))) as PlatformId[];
    
    // Fallback: If no platforms resolved but text mentions platform or title suggests one
    if (platforms.length === 0) {
       const text = (p.content?.text || '').toLowerCase() + (p.title || '').toLowerCase();
       if (text.includes('tiktok')) platforms = ['tiktok'];
       else if (text.includes('youtube')) platforms = ['youtube'];
       else if (text.includes('threads')) platforms = ['threads'];
       else if (text.includes('facebook')) platforms = ['facebook'];
       else if (text.includes('instagram')) platforms = ['instagram'];
    }

    return {
      id: `event_${p.id}`,
      postId: p.id,
      title: p.title || p.content?.text?.substring(0, 40) || 'Media Post',
      preview: p.content?.text?.substring(0, 100),
      start: p.scheduledAt || p.createdAt,
      status: p.status,
      channelIds: pChannelIds,
      platforms: platforms.length > 0 ? platforms : ['instagram'],
    };
  });
}

export async function getSchedulingStats(userId: string) {
  if (isMock) {
    const posts = getCache().posts.filter((p: any) => p.userId === userId);
    return {
      totalPosts: posts.length,
      publishedPosts: posts.filter((p: any) => p.status === 'published').length,
      scheduledPosts: posts.filter((p: any) => p.status === 'scheduled').length,
      failedCount: 0,
      activePlugs: 0
    };
  }

  const { count: totalPosts } = await supabase.from('scheduled_posts').select('*', { count: 'exact', head: true }).eq('user_id', userId);
  const { count: publishedPosts } = await supabase.from('scheduled_posts').select('*', { count: 'exact', head: true }).eq('user_id', userId).eq('status', 'published');
  const { count: scheduledPosts } = await supabase.from('scheduled_posts').select('*', { count: 'exact', head: true }).eq('user_id', userId).eq('status', 'scheduled');
  
  return {
    totalPosts: totalPosts || 0,
    publishedPosts: publishedPosts || 0,
    scheduledPosts: scheduledPosts || 0,
    failedCount: 0,
    activePlugs: 0
  };
}

// ============================================
// Get user's access token for a platform
// ============================================
export async function getAccessTokenForPlatform(userId: string, platformId: string): Promise<string | null> {
  // Check channels for stored token
  const channels = await getChannels(userId);
  const ch = channels.find(c => c.platformId === platformId && c.accessToken);
  if (ch?.accessToken) return ch.accessToken;

  // Check vikdash_provider_tokens table
  if (!isMock) {
    const providerName = platformId === 'instagram' || platformId === 'facebook' || platformId === 'threads' ? 'facebook' : (platformId === 'linkedin' ? 'linkedin' : platformId);
    const { data } = await supabase
      .from('vikdash_provider_tokens')
      .select('access_token')
      .eq('user_email', userId)
      .eq('provider', providerName)
      .single();
    if (data?.access_token) return data.access_token;
  }

  return null;
}

export async function getAllChannels(): Promise<Channel[]> {
  if (isMock) {
    return getCache().channels;
  }
  
  const { data, error } = await supabase
    .from('scheduling_channels')
    .select('*');
  
  if (error) {
    console.error('Supabase getAllChannels Error:', error);
    return getCache().channels;
  }
  if (!data) return [];
  
  return data.map(d => ({
    id: d.id,
    userId: d.user_id,
    platformId: d.platform_id as PlatformId,
    accountName: d.account_name,
    accountHandle: d.account_handle,
    avatarUrl: d.avatar_url,
    accessToken: d.access_token,
    refreshToken: d.refresh_token,
    metadata: d.metadata || {},
    isActive: d.is_active,
    connectedAt: d.connected_at
  }));
}


// Stub exports needed by previous UI
export function getPlugs(userId: string): Plug[] {
  return [];
}
export function getPostingSets(userId: string): PostingSet[] {
  return [];
}
export function createPlug(plug: any): any {
  return plug;
}
export function createPostingSet(set: any): any {
  return set;
}
