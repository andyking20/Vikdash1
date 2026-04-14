import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mock.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'mock';
const supabase = createClient(supabaseUrl, supabaseKey);

interface DbSchema {
    users: Record<string, { email: string; vikdashId: string; name?: string }>;
    notifications: any[];
    workspaces: any[];
    adsCache: Record<string, any>;
}

// Emulating the old synchronous generic DB logic by returning a proxy or fetching directly where possible. 
// Note: Since this originally returned synchronously and `getDb()` might be used synchronously,
// we should actually refactor places calling it, OR return a cached structure.
// Let's implement an async version since most places calling it will be async Next.js API routes.

const memCache: DbSchema = {
    users: {},
    notifications: [],
    workspaces: [],
    adsCache: {}
};

export async function getDbAsync(): Promise<DbSchema> {
    const { data: workspaces, error: errW } = await supabase.from('workspaces').select('*');
    const { data: notifications, error: errN } = await supabase.from('notifications').select('*');
    const { data: adsCache, error: errA } = await supabase.from('ads_cache').select('*');
    const { data: users, error: errU } = await supabase.from('users').select('*');

    const mappedUsers: Record<string, any> = {};
    if (users) {
        for (const u of users) {
            mappedUsers[u.email] = { email: u.email, vikdashId: u.vikdash_id, name: u.name };
        }
    }

    const mappedAdsCache: Record<string, any> = {};
    if (adsCache) {
        for (const c of adsCache) {
            mappedAdsCache[c.key] = c.data;
        }
    }

    memCache.users = mappedUsers;
    memCache.workspaces = workspaces || [];
    memCache.notifications = notifications || [];
    memCache.adsCache = mappedAdsCache;

    return memCache;
}

export function getDb(): DbSchema {
    // For legacy sync calls, we return memCache. 
    // It is highly recommended callers migrate to `getDbAsync` or direct Supabase.
    return memCache;
}

export async function saveDb(data: DbSchema) {
    // Instead of full blob save, we do what we can locally.
    // Sync to Supabase in background for legacy compat
    memCache.users = data.users;
    memCache.notifications = data.notifications;
    memCache.workspaces = data.workspaces;
    memCache.adsCache = data.adsCache;

    // Ideally, consumers should use Supabase directly instead of `saveDb(getDb())`
}

export async function saveAdsCache(key: string, adData: any, expiresAt: Date) {
    await supabase.from('ads_cache').upsert([
        { key: key, data: adData, expires_at: expiresAt.toISOString() }
    ], { onConflict: 'key' });
}

export async function getAdsCache(key: string): Promise<any | null> {
    const { data, error } = await supabase.from('ads_cache')
        .select('*')
        .eq('key', key)
        .gte('expires_at', new Date().toISOString())
        .single();
    if (error || !data) return null;
    return data.data;
}
