import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

// Handle Getting Notifications
export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    const db = getDb();

    if (userId) {
        return NextResponse.json(
            db.notifications
                .filter(n => n.toVikDashId === userId)
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        );
    }

    return NextResponse.json([]);
}

// Handle POST actions: send, mark-read, accept-invite
export async function POST(req: Request) {
    const body = await req.json();
    const db = getDb();

    if (body.action === 'send') {
        const notif = body.notification;
        const newNotif = {
            ...notif,
            id: `notif-${Date.now()}`,
            read: false,
            createdAt: new Date().toISOString()
        };
        db.notifications.push(newNotif);
        saveDb(db);
        return NextResponse.json({ success: true, notification: newNotif });
    }

    if (body.action === 'mark-read') {
        const userId = body.userId;
        db.notifications.forEach(n => {
            if (n.toVikDashId === userId) n.read = true;
        });
        saveDb(db);
        return NextResponse.json({ success: true });
    }

    if (body.action === 'accept-invite') {
        const notifId = body.notifId;
        const userId = body.userId;

        // Find notification
        const notifIndex = db.notifications.findIndex(n => n.id === notifId && n.toVikDashId === userId);
        if (notifIndex < 0) return NextResponse.json({ success: false, error: 'Not found' });

        const notif = db.notifications[notifIndex];
        notif.read = true; // Mark as read

        // Find the workplace and add the user
        const wpIndex = db.workspaces.findIndex(w => w.id === notif.spaceId);
        if (wpIndex >= 0) {
            const wp = db.workspaces[wpIndex];
            // Ensure not already a member exactly 
            const existing = wp.members.find((m: any) => m.vikdashId === userId);

            if (!existing && body.userMemberRecord) {
                wp.members.push(body.userMemberRecord);
                wp.activity.unshift({
                    id: `a-${Date.now()}`,
                    user: body.userMemberRecord.name,
                    action: 'joined',
                    target: 'Workplace',
                    time: 'Just now',
                    icon: '👥'
                });
            } else if (existing) {
                existing.lastActive = 'Joined';
                existing.role = 'Member';
                wp.activity.unshift({
                    id: `a-${Date.now()}`,
                    user: existing.name,
                    action: 'accepted invite',
                    target: 'Workplace',
                    time: 'Just now',
                    icon: '👥'
                });
            }
        }

        saveDb(db);
        return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' });
}
