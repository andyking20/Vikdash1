// ============================================================
// VikDash Scheduling — Local JSON Database
// File-based storage with in-memory caching
// © VikDash. All rights reserved.
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import type {
  SchedulingDB, Channel, Post, PostingSet, Signature,
  RSSFeed, Plug, Webhook, CustomerGroup, PostStatus
} from '@/types/scheduling';

const DB_PATH = path.join(process.cwd(), '.vikdash_scheduling.json');

const DEFAULT_DB: SchedulingDB = {
  channels: [],
  posts: [],
  postingSets: [],
  signatures: [],
  rssFeeds: [],
  plugs: [],
  webhooks: [],
  customerGroups: [],
  tags: [],
};

// In-memory cache
let dbCache: SchedulingDB | null = null;

function readDb(): SchedulingDB {
  if (dbCache) return dbCache;
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      dbCache = { ...DEFAULT_DB, ...JSON.parse(raw) };
      return dbCache!;
    }
  } catch (e) {
    console.error('[SchedulingDB] Read error:', e);
  }
  dbCache = { ...DEFAULT_DB };
  return dbCache;
}

function writeDb(data: SchedulingDB): void {
  dbCache = data;
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (e) {
    console.error('[SchedulingDB] Write error:', e);
  }
}

function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

// ── Channel CRUD ──

export function getChannels(userId: string): Channel[] {
  const db = readDb();
  return db.channels.filter(c => c.userId === userId);
}

export function getChannelById(id: string): Channel | undefined {
  const db = readDb();
  return db.channels.find(c => c.id === id);
}

export function addChannel(channel: Omit<Channel, 'id' | 'connectedAt'>): Channel {
  const db = readDb();
  const newChannel: Channel = {
    ...channel,
    id: generateId(),
    connectedAt: new Date().toISOString(),
  };
  db.channels.push(newChannel);
  writeDb(db);
  return newChannel;
}

export function updateChannel(id: string, updates: Partial<Channel>): Channel | null {
  const db = readDb();
  const idx = db.channels.findIndex(c => c.id === id);
  if (idx === -1) return null;
  db.channels[idx] = { ...db.channels[idx], ...updates };
  writeDb(db);
  return db.channels[idx];
}

export function deleteChannel(id: string): boolean {
  const db = readDb();
    id: newChannel.id,
    isActive: true,
    connectedAt: newChannel.connected_at
  };
}

export async function updateChannel(id: string, updates: Partial<Channel>): Promise<Channel | undefined> {
  // Mapping camelCase to snake_case for Supabase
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
      title: post.title || post.content.text.slice(0, 50) + '...',
      start: post.scheduledAt || post.createdAt,
      end: undefined,
      channelIds: post.channelIds,
      platforms,
      status: post.status,
      preview: post.content.text.slice(0, 100),
    };
  });
}

// ── PostingSet CRUD ──

export function getPostingSets(userId: string): PostingSet[] {
  const db = readDb();
  return db.postingSets.filter(ps => ps.userId === userId);
}

export function createPostingSet(set: Omit<PostingSet, 'id' | 'createdAt'>): PostingSet {
  const db = readDb();
  const newSet: PostingSet = {
    ...set,
    id: generateId(),
    createdAt: new Date().toISOString(),
  };
  db.postingSets.push(newSet);
  writeDb(db);
  return newSet;
}

export function deletePostingSet(id: string): boolean {
  const db = readDb();
  const before = db.postingSets.length;
  db.postingSets = db.postingSets.filter(ps => ps.id !== id);
  if (db.postingSets.length < before) {
    writeDb(db);
    return true;
  }
  return false;
}

// ── Signature CRUD ──

export function getSignatures(userId: string): Signature[] {
  const db = readDb();
  return db.signatures.filter(s => s.userId === userId);
}

export function createSignature(sig: Omit<Signature, 'id' | 'createdAt'>): Signature {
  const db = readDb();
  const newSig: Signature = {
    ...sig,
    id: generateId(),
    createdAt: new Date().toISOString(),
  };
  db.signatures.push(newSig);
  writeDb(db);
  return newSig;
}

export function deleteSignature(id: string): boolean {
  const db = readDb();
  const before = db.signatures.length;
  db.signatures = db.signatures.filter(s => s.id !== id);
  if (db.signatures.length < before) {
    writeDb(db);
    return true;
  }
  return false;
}

// ── Plugs CRUD ──

export function getPlugs(userId: string): Plug[] {
  const db = readDb();
  return db.plugs.filter(p => p.userId === userId);
}

export function createPlug(plug: Omit<Plug, 'id' | 'createdAt' | 'executionCount'>): Plug {
  const db = readDb();
  const newPlug: Plug = {
    ...plug,
    id: generateId(),
    executionCount: 0,
    createdAt: new Date().toISOString(),
  };
  db.plugs.push(newPlug);
  writeDb(db);
  return newPlug;
}

export function updatePlug(id: string, updates: Partial<Plug>): Plug | null {
  const db = readDb();
  const idx = db.plugs.findIndex(p => p.id === id);
  if (idx === -1) return null;
  db.plugs[idx] = { ...db.plugs[idx], ...updates };
  writeDb(db);
  return db.plugs[idx];
}

export function deletePlug(id: string): boolean {
  const db = readDb();
  const before = db.plugs.length;
  db.plugs = db.plugs.filter(p => p.id !== id);
  if (db.plugs.length < before) {
    writeDb(db);
    return true;
  }
  return false;
}

// ── RSS CRUD ──

export function getRSSFeeds(userId: string): RSSFeed[] {
  const db = readDb();
  return db.rssFeeds.filter(r => r.userId === userId);
}

export function createRSSFeed(feed: Omit<RSSFeed, 'id' | 'createdAt'>): RSSFeed {
  const db = readDb();
  const newFeed: RSSFeed = {
    ...feed,
    id: generateId(),
    createdAt: new Date().toISOString(),
  };
  db.rssFeeds.push(newFeed);
  writeDb(db);
  return newFeed;
}

export function deleteRSSFeed(id: string): boolean {
  const db = readDb();
  const before = db.rssFeeds.length;
  db.rssFeeds = db.rssFeeds.filter(r => r.id !== id);
  if (db.rssFeeds.length < before) {
    writeDb(db);
    return true;
  }
  return false;
}

// ── Webhooks CRUD ──

export function getWebhooks(userId: string): Webhook[] {
  const db = readDb();
  return db.webhooks.filter(w => w.userId === userId);
}

export function createWebhook(webhook: Omit<Webhook, 'id' | 'createdAt' | 'failureCount'>): Webhook {
  const db = readDb();
  const newWebhook: Webhook = {
    ...webhook,
    id: generateId(),
    failureCount: 0,
    createdAt: new Date().toISOString(),
  };
  db.webhooks.push(newWebhook);
  writeDb(db);
  return newWebhook;
}

export function deleteWebhook(id: string): boolean {
  const db = readDb();
  const before = db.webhooks.length;
  db.webhooks = db.webhooks.filter(w => w.id !== id);
  if (db.webhooks.length < before) {
    writeDb(db);
    return true;
  }
  return false;
}

// ── Customer Groups CRUD ──

export function getCustomerGroups(userId: string): CustomerGroup[] {
  const db = readDb();
  return db.customerGroups.filter(g => g.userId === userId);
}

export function createCustomerGroup(group: Omit<CustomerGroup, 'id' | 'createdAt'>): CustomerGroup {
  const db = readDb();
  const newGroup: CustomerGroup = {
    ...group,
    id: generateId(),
    createdAt: new Date().toISOString(),
  };
  db.customerGroups.push(newGroup);
  writeDb(db);
  return newGroup;
}

export function deleteCustomerGroup(id: string): boolean {
  const db = readDb();
  const before = db.customerGroups.length;
  db.customerGroups = db.customerGroups.filter(g => g.id !== id);
  if (db.customerGroups.length < before) {
    writeDb(db);
    return true;
  }
  return false;
}

// ── Tags ──

export function getTags(userId: string): string[] {
  const db = readDb();
  // Collect unique tags from user's posts
  const postTags = db.posts
    .filter(p => p.userId === userId)
    .flatMap(p => p.tags);
  return [...new Set([...db.tags, ...postTags])];
}

// ── Stats ──

export function getSchedulingStats(userId: string) {
  const db = readDb();
  const userPosts = db.posts.filter(p => p.userId === userId);
  const userChannels = db.channels.filter(c => c.userId === userId);

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const postsThisMonth = userPosts.filter(p => p.createdAt >= startOfMonth).length;
  const scheduledPosts = userPosts.filter(p => p.status === 'scheduled').length;
  const publishedPosts = userPosts.filter(p => p.status === 'published').length;
  const draftPosts = userPosts.filter(p => p.status === 'draft').length;

  return {
    totalChannels: userChannels.length,
    activeChannels: userChannels.filter(c => c.isActive).length,
    totalPosts: userPosts.length,
    postsThisMonth,
    scheduledPosts,
    publishedPosts,
    draftPosts,
    failedPosts: userPosts.filter(p => p.status === 'failed').length,
  };
}

// ── DB Reset (for testing) ──
export function resetSchedulingDb(): void {
  dbCache = null;
  writeDb({ ...DEFAULT_DB });
}
