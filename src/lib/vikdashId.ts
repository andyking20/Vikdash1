// ─── VikDash Unique User ID System ────────────────────────────────────────────
// Each user gets a stable WD-XXXXXX ID derived from their email.
// Stored in localStorage so it persists across sessions.

export function getOrCreateVikDashId(email: string): string {
    const oldKey = `vikdash_uid_${email}`;
    const newKey = `vikdash_id_${email}`;

    // Check both localStorage keys to ensure backwards compatibility
    let existing = localStorage.getItem(oldKey) || localStorage.getItem(newKey);

    if (existing) {
        // ALWAYS register globally when loading from localStorage to ensure it hits backend
        registerUserInRegistry(email, existing);
        return existing;
    }

    // Generate deterministic-looking ID fallback
    const newId = 'WD-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).substring(2, 6).toUpperCase();
    localStorage.setItem(newKey, newId);
    localStorage.setItem(oldKey, newId);

    // Register in global user registry (for invite lookups)
    registerUserInRegistry(email, newId);
    return newId;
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
