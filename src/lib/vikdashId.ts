// ─── VikDash Unique User ID System ────────────────────────────────────────────
// Each user gets a stable WD-XXXXXX ID derived from their email.
// Stored in localStorage so it persists across sessions.

export function getOrCreateVikDashId(email: string): string {
    const key = `vikdash_id_${email}`;
    const existing = localStorage.getItem(key);
    if (existing) return existing;

    // Generate deterministic-looking ID from email hash + random suffix
    let hash = 0;
    for (let i = 0; i < email.length; i++) {
        hash = ((hash << 5) - hash) + email.charCodeAt(i);
        hash |= 0;
    }
    const part1 = Math.abs(hash).toString(36).toUpperCase().padStart(4, '0').slice(0, 4);
    const part2 = Math.random().toString(36).toUpperCase().slice(2, 4);
    const id = `WD-${part1}${part2}`;
    localStorage.setItem(key, id);

    // Register in global user registry (for invite lookups)
    registerUserInRegistry(email, id);
    return id;
}

export function registerUserInRegistry(email: string, vikdashId: string) {
    if (typeof window === 'undefined') return;
    fetch('/api/spaces/registry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'register', email, vikdashId, name: email.split('@')[0] })
    }).catch(() => { });
}

export async function lookupUserByVikDashId(vikdashId: string): Promise<{ email: string; vikdashId: string; name?: string } | null> {
    try {
        const res = await fetch('/api/spaces/registry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'lookup', vikdashId })
        });
        const data = await res.json();
        return data.success ? data.user : null;
    } catch { return null; }
}

// ─── Notification System ─────────────────────────────────────────────────────
export interface VikDashNotification {
    id: string;
    type: 'space_invite' | 'report_shared' | 'mention';
    title: string;
    body: string;
    spaceName?: string;
    spaceId?: string;
    fromName: string;
    fromVikDashId: string;
    toVikDashId: string;
    read: boolean;
    createdAt: string;
}

export async function getNotifications(vikdashId: string): Promise<VikDashNotification[]> {
    try {
        const r = await fetch(`/api/spaces/notifications?userId=${vikdashId}`);
        return await r.json();
    } catch { return []; }
}

export async function sendNotification(notif: Omit<VikDashNotification, 'id' | 'read' | 'createdAt'>) {
    try {
        await fetch('/api/spaces/notifications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'send', notification: notif })
        });
    } catch { }
}

export async function markNotificationsRead(vikdashId: string) {
    try {
        await fetch('/api/spaces/notifications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'mark-read', userId: vikdashId })
        });
    } catch { }
}

export async function acceptInvite(notifId: string, userId: string, memberRecord: any) {
    try {
        const r = await fetch('/api/spaces/notifications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'accept-invite', notifId, userId, userMemberRecord: memberRecord })
        });
        return await r.json();
    } catch { return { success: false }; }
}
