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
  const before = db.channels.length;
  db.channels = db.channels.filter(c => c.id !== id);
  if (db.channels.length < before) {
    writeDb(db);
    return true;
  }
  return false;
}

// ── Post CRUD ──

export function getPosts(userId: string, filters?: {
  status?: PostStatus;
  channelId?: string;
  from?: string;
  to?: string;
  tag?: string;
}): Post[] {
  const db = readDb();
  let posts = db.posts.filter(p => p.userId === userId);

  if (filters?.status) {
    posts = posts.filter(p => p.status === filters.status);
  }
  if (filters?.channelId) {
    posts = posts.filter(p => p.channelIds.includes(filters.channelId!));
  }
  if (filters?.from) {
    posts = posts.filter(p => (p.scheduledAt || p.createdAt) >= filters.from!);
  }
  if (filters?.to) {
    posts = posts.filter(p => (p.scheduledAt || p.createdAt) <= filters.to!);
  }
  if (filters?.tag) {
    posts = posts.filter(p => p.tags.includes(filters.tag!));
  }

  return posts.sort((a, b) => {
    const dateA = a.scheduledAt || a.createdAt;
    const dateB = b.scheduledAt || b.createdAt;
    return dateA.localeCompare(dateB);
  });
}

export function getPostById(id: string): Post | undefined {
  const db = readDb();
  return db.posts.find(p => p.id === id);
}

export function createPost(post: Omit<Post, 'id' | 'createdAt' | 'updatedAt'>): Post {
  const db = readDb();
  const now = new Date().toISOString();
  const newPost: Post = {
    ...post,
    id: generateId(),
    createdAt: now,
    updatedAt: now,
  };
  db.posts.push(newPost);
  writeDb(db);
  return newPost;
}

export function updatePost(id: string, updates: Partial<Post>): Post | null {
  const db = readDb();
  const idx = db.posts.findIndex(p => p.id === id);
  if (idx === -1) return null;
  db.posts[idx] = {
    ...db.posts[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
  return db.posts[idx];
}

export function deletePost(id: string): boolean {
  const db = readDb();
  const before = db.posts.length;
  db.posts = db.posts.filter(p => p.id !== id);
  if (db.posts.length < before) {
    writeDb(db);
    return true;
  }
  return false;
}

// ── Calendar Helpers ──

export function getCalendarEvents(userId: string, from: string, to: string) {
  const posts = getPosts(userId, { from, to });
  return posts.map(post => {
    const channels = post.channelIds.map(cid => getChannelById(cid)).filter(Boolean);
    const platforms = [...new Set(channels.map(c => c!.platformId))];
    return {
      id: `event_${post.id}`,
      postId: post.id,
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
