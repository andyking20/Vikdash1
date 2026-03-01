import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/serverDb';

export const dynamic = 'force-dynamic';

// Handle Getting Spaces
export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    const db = getDb();

    let userSpaces = db.workspaces || [];
    if (userId) {
        userSpaces = userSpaces.filter(w =>
            w.createdByVikDashId === userId ||
            w.members.some((m: any) => m.vikdashId === userId)
        );
    }

    return NextResponse.json(userSpaces);
}

// Handle Creating Spaces & Updating
export async function POST(req: Request) {
    const body = await req.json();
    const db = getDb();

    if (body.action === 'create' || body.action === 'update') {
        const space = body.space;
        const existsIndex = db.workspaces.findIndex(w => w.id === space.id);

        if (existsIndex >= 0) {
            db.workspaces[existsIndex] = space;
        } else {
            db.workspaces.push(space);
        }

        saveDb(db);
        return NextResponse.json({ success: true, space });
    }

    // Quick handle for removing a space maybe?
    return NextResponse.json({ success: false, error: 'unknown action' });
}
