import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

// Handle user registry lookups and pushes
export async function POST(req: Request) {
    const body = await req.json();
    const db = getDb();

    // Simple lookup + register logic via file DB
    if (body.action === 'register') {
        const { email, vikdashId, name } = body;
        db.users[vikdashId.toUpperCase()] = { email, vikdashId: vikdashId.toUpperCase(), name };
        saveDb(db);
        return NextResponse.json({ success: true, user: db.users[vikdashId.toUpperCase()] });
    }

    if (body.action === 'lookup') {
        const { vikdashId } = body;
        const found = db.users[vikdashId.toUpperCase()];
        return NextResponse.json({ success: !!found, user: found || null });
    }

    return NextResponse.json({ success: false, error: 'unknown action' });
}
