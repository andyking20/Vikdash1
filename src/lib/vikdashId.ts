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
    try {
        const reg: Record<string, { email: string; vikdashId: string; name?: string }> =
            JSON.parse(localStorage.getItem('vikdash_user_registry') || '{}');
        reg[vikdashId] = { email, vikdashId };
        localStorage.setItem('vikdash_user_registry', JSON.stringify(reg));
    } catch { }
}

export function lookupUserByVikDashId(vikdashId: string): { email: string; vikdashId: string; name?: string } | null {
    try {
        const reg = JSON.parse(localStorage.getItem('vikdash_user_registry') || '{}');
        return reg[vikdashId.toUpperCase()] || null;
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

export function getNotifications(vikdashId: string): VikDashNotification[] {
    try {
        const all: VikDashNotification[] = JSON.parse(localStorage.getItem('vikdash_notifications') || '[]');
        return all.filter(n => n.toVikDashId === vikdashId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch { return []; }
}

export function sendNotification(notif: Omit<VikDashNotification, 'id' | 'read' | 'createdAt'>) {
    try {
        const all: VikDashNotification[] = JSON.parse(localStorage.getItem('vikdash_notifications') || '[]');
        all.push({ ...notif, id: `notif-${Date.now()}`, read: false, createdAt: new Date().toISOString() });
        localStorage.setItem('vikdash_notifications', JSON.stringify(all));
    } catch { }
}

export function markNotificationsRead(vikdashId: string) {
    try {
        const all: VikDashNotification[] = JSON.parse(localStorage.getItem('vikdash_notifications') || '[]');
        const updated = all.map(n => n.toVikDashId === vikdashId ? { ...n, read: true } : n);
        localStorage.setItem('vikdash_notifications', JSON.stringify(updated));
    } catch { }
}
