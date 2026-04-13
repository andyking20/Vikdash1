import { createClient } from '@supabase/supabase-js';
import type { Channel, Post, PlatformId, PostStatus, Plug, PostingSet } from '@/types/scheduling';

if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  console.warn('Supabase env vars missing.');
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mock.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'mock';
export const supabase = createClient(supabaseUrl, supabaseKey);

// ============================================
// CHANNELS
// ============================================

export async function getChannels(userId: string): Promise<Channel[]> {
  const { data, error } = await supabase
    .from('scheduling_channels')
    .select('*')
    .eq('user_id', userId);
  
  if (error || !data) return [];
  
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
  const newChannel = {
    id: `ch_${Date.now()}_${Math.random().toString(36).substring(2,9)}`,
    user_id: channel.userId,
    platform_id: channel.platformId,
    account_name: channel.accountName,
    account_handle: channel.accountHandle,
    avatar_url: channel.avatarUrl,
    access_token: channel.accessToken,
    refresh_token: channel.refreshToken,
    metadata: channel.metadata || {},
    is_active: true,
    connected_at: new Date().toISOString()
  };

  await supabase.from('scheduling_channels').insert([newChannel]);
  
  return {
    ...channel,
    id: newChannel.id,
    isActive: true,
    connectedAt: newChannel.connected_at
  };
}

export async function updateChannel(id: string, updates: Partial<Channel>): Promise<Channel | undefined> {
  const snaked: any = {};
  if (updates.isActive !== undefined) snaked.is_active = updates.isActive;
  if (updates.accessToken !== undefined) snaked.access_token = updates.accessToken;
  if (updates.refreshToken !== undefined) snaked.refresh_token = updates.refreshToken;
  
  await supabase.from('scheduling_channels').update(snaked).eq('id', id);
  return getChannelById(id);
}

export async function deleteChannel(id: string): Promise<boolean> {
  const { error } = await supabase.from('scheduling_channels').delete().eq('id', id);
  return !error;
}

export async function getChannelById(id: string): Promise<Channel | undefined> {
  const { data } = await supabase.from('scheduling_channels').select('*').eq('id', id).single();
  if (!data) return undefined;
  return {
    id: data.id,
    userId: data.user_id,
    platformId: data.platform_id,
    accountName: data.account_name,
    accountHandle: data.account_handle,
    avatarUrl: data.avatar_url,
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
  let query = supabase.from('scheduled_posts').select('*').eq('user_id', userId);
  
  if (filters?.status) query = query.eq('status', filters.status);
  if (filters?.from) query = query.gte('scheduled_at', filters.from);
  if (filters?.to) query = query.lte('scheduled_at', filters.to);

  const { data, error } = await query;
  if (error || !data) return [];
  
  let validData = data;
  if (filters?.channelId) {
    validData = validData.filter(p => (p.channel_ids || []).includes(filters.channelId));
  }
  if (filters?.tag) {
    validData = validData.filter(p => (p.tags || []).includes(filters.tag));
  }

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
  const newPost = {
    id: `post_${Date.now()}_${Math.random().toString(36).substring(2,9)}`,
    user_id: post.userId,
    title: post.title,
    content_text: post.content.text,
    content_media: post.content.media || [],
    content_hashtags: post.content.hashtags || [],
    content_mentions: post.content.mentions || [],
    content_first_comment: post.content.firstComment,
    channel_ids: post.channelIds || [],
    status: post.status,
    scheduled_at: post.scheduledAt,
    tags: post.tags || [],
    repeat_config: post.repeatConfig,
    delay_minutes: post.delayMinutes,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  await supabase.from('scheduled_posts').insert([newPost]);
  
  return {
    ...post,
    id: newPost.id,
    createdAt: newPost.created_at,
    updatedAt: newPost.updated_at
  };
}

export async function updatePost(id: string, updates: Partial<Post>): Promise<Post | undefined> {
  const snaked: any = {};
  if (updates.status !== undefined) snaked.status = updates.status;
  if (updates.scheduledAt !== undefined) snaked.scheduled_at = updates.scheduledAt;
  if (updates.errorMessage !== undefined) snaked.error_message = updates.errorMessage;
  if (updates.content) {
    if (updates.content.text !== undefined) snaked.content_text = updates.content.text;
    if (updates.content.media !== undefined) snaked.content_media = updates.content.media;
  }
  
  await supabase.from('scheduled_posts').update(snaked).eq('id', id);
  return getPostById(id);
}

export async function deletePost(id: string): Promise<boolean> {
  const { error } = await supabase.from('scheduled_posts').delete().eq('id', id);
  return !error;
}

export async function getPostById(id: string): Promise<Post | undefined> {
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
  return posts.map(p => ({
    id: `event_${p.id}`,
    postId: p.id,
    title: p.title || (p.content && p.content.text ? p.content.text.substring(0, 30) + '...' : 'Media Post'),
    start: p.scheduledAt || p.createdAt,
    status: p.status,
    channelIds: p.channelIds,
  }));
}

export async function getSchedulingStats(userId: string) {
  const { count: totalPosts } = await supabase.from('scheduled_posts').select('*', { count: 'exact', head: true }).eq('user_id', userId);
  const { count: publishedCount } = await supabase.from('scheduled_posts').select('*', { count: 'exact', head: true }).eq('user_id', userId).eq('status', 'published');
  const { count: scheduledCount } = await supabase.from('scheduled_posts').select('*', { count: 'exact', head: true }).eq('user_id', userId).eq('status', 'scheduled');
  
  return {
    totalPostsCount: totalPosts || 0,
    publishedCount: publishedCount || 0,
    scheduledCount: scheduledCount || 0,
    failedCount: 0,
    activePlugs: 0
  };
}

// Stub exports needed by previous UI that haven't been migrated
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
