import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getDb, saveDb } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

// Handle Getting Notifications
export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    if (userId) {
        const { data: dbData, error } = await supabase
            .from('vikdash_notifications')
            .select('*')
            .eq('to_vikdash_id', userId)
            .order('created_at', { ascending: false });

        if (!error && dbData && dbData.length > 0) {
            // Map db columns to app fields
            return NextResponse.json(dbData.map(n => ({
                id: n.id, type: n.type, title: n.title, body: n.body,
                spaceName: n.space_name, spaceId: n.space_id, fromName: n.from_name,
                fromVikDashId: n.from_vikdash_id, toVikDashId: n.to_vikdash_id,
                read: n.read, createdAt: n.created_at
            })));
        }

        // Fallback to local
        const db = getDb();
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

    if (body.action === 'send') {
        const notif = body.notification;
        const newId = `notif-${Date.now()}`;
        const newNotif = {
            id: newId,
            type: notif.type,
            title: notif.title,
            body: notif.body,
            space_name: notif.spaceName,
            space_id: notif.spaceId,
            from_name: notif.fromName,
            from_vikdash_id: notif.fromVikDashId,
            to_vikdash_id: notif.toVikDashId,
            read: false,
        };

        const { error } = await supabase.from('vikdash_notifications').insert(newNotif);
        // Fallback
        if (error) {
            const db = getDb();
            db.notifications.push({ ...notif, id: newId, read: false, createdAt: new Date().toISOString() });
            saveDb(db);
        }

        return NextResponse.json({ success: true, notification: newNotif });
    }

    if (body.action === 'mark-read') {
        const userId = body.userId;
        const { error } = await supabase.from('vikdash_notifications').update({ read: true }).eq('to_vikdash_id', userId);

        // Fallback
        if (error) {
            const db = getDb();
            db.notifications.forEach(n => { if (n.toVikDashId === userId) n.read = true; });
            saveDb(db);
        }
        return NextResponse.json({ success: true });
    }

    if (body.action === 'accept-invite') {
        const notifId = body.notifId;
        const userId = body.userId;

        // Mark as read in supabase
        await supabase.from('vikdash_notifications').update({ read: true }).eq('id', notifId);

        // Fetch Workspace
        const { data: wpRaw, error: wpErr } = await supabase.from('vikdash_workspaces').select('*').eq('id', body.userMemberRecord?.spaceId || 'unknown').single();

        let db = getDb(); // use local as primary fallback for workspaces logic
        let wpIndex = db.workspaces.findIndex(w => w.members.some((m: any) => m.vikdashId === body.userMemberRecord?.fromUserObjId)); // We don't strictly have the space ID easily in the payload from accept-invite inside notifications since it only passes notifId, but wait, we have userMemberRecord.

        // We will just do a sweeping append on local file as fallback, or update the specific room:
        let updatedWp: any = null;

        // Let's do a basic scan if local
        for (let i = 0; i < db.workspaces.length; i++) {
            if (db.workspaces[i].id === body.userMemberRecord?.metadataSpaceId || JSON.stringify(db.workspaces[i]).includes(notifId)) {
                wpIndex = i; break;
            }
        }

        // For simplicity since notification.spaceId is not directly passed except in member record:
        // Let's query db.notifications for spaceId
        const lnIdx = db.notifications.findIndex(n => n.id === notifId);
        let targetSpaceId = body.userMemberRecord?.metadataSpaceId;
        if (lnIdx >= 0) targetSpaceId = db.notifications[lnIdx].spaceId;

        if (targetSpaceId) {
            const wIdx = db.workspaces.findIndex(w => w.id === targetSpaceId);
            if (wIdx >= 0) {
                const wp = db.workspaces[wIdx];
                const existing = wp.members.find((m: any) => m.vikdashId === userId);
                let modified = false;
                if (!existing && body.userMemberRecord) {
                    wp.members.push(body.userMemberRecord);
                    wp.activity.unshift({ id: `a-${Date.now()}`, user: body.userMemberRecord.name, action: 'joined', target: 'Workplace', time: 'Just now', icon: '👥' });
                    modified = true;
                } else if (existing) {
                    existing.lastActive = 'Joined';
                    existing.role = 'Member';
                    wp.activity.unshift({ id: `a-${Date.now()}`, user: existing.name, action: 'accepted invite', target: 'Workplace', time: 'Just now', icon: '👥' });
                    modified = true;
                }
                if (modified) { updatedWp = wp; saveDb(db); }
            }
        }

        // Sync space updates to Supabase if it exists
        if (updatedWp) {
            await supabase.from('vikdash_workspaces').upsert({
                id: updatedWp.id,
                members: updatedWp.members,
                activity: updatedWp.activity
            }, { onConflict: 'id' });
        }

        return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' });
}
