import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getDb, saveDb } from '@/lib/serverDb';
import { auth } from "@/app/api/auth/[...nextauth]/route";
import { getUserPlan } from "@/lib/planUtils";

export const dynamic = 'force-dynamic';

// Handle Getting Spaces
export async function GET(req: Request) {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const userPlan = getUserPlan(session?.user?.email, (session?.user as any)?.plan, (session?.user as any)?.planEndsAt);
    if (userPlan === 'free') {
        return NextResponse.json({ error: "Upgrade to Basic, Pro, or Enterprise to access Workplaces" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    let userSpaces: any[] = [];

    // Attempt Supabase fetch
    const { data: dbData, error } = await supabase.from('vikdash_workspaces').select('*');

    if (!error && dbData && dbData.length > 0) {
        // Map snake_case to camelCase
        userSpaces = dbData.map(w => ({
            id: w.id, name: w.name, description: w.description, icon: w.icon, color: w.color,
            createdAt: w.created_at, createdBy: w.created_by, createdByVikDashId: w.created_by_vikdash_id,
            members: w.members, reports: w.reports, activity: w.activity
        }));
    } else {
        // Fallback
        const db = getDb();
        userSpaces = db.workspaces || [];
    }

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
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const userPlan = getUserPlan(session?.user?.email, (session?.user as any)?.plan, (session?.user as any)?.planEndsAt);
    if (userPlan === 'free') {
        return NextResponse.json({ error: "Upgrade to Basic, Pro, or Enterprise to access Workplaces" }, { status: 403 });
    }

    const body = await req.json();

    if (body.action === 'create' || body.action === 'update') {
        const space = body.space;

        // Save to Supabase
        const { error } = await supabase.from('vikdash_workspaces').upsert({
            id: space.id,
            name: space.name,
            description: space.description,
            icon: space.icon,
            color: space.color,
            created_at: space.createdAt || new Date().toISOString(),
            created_by: space.createdBy,
            created_by_vikdash_id: space.createdByVikDashId,
            members: space.members || [],
            reports: space.reports || [],
            activity: space.activity || []
        }, { onConflict: 'id' });

        // Save Fallback
        const db = getDb();
        const existsIndex = db.workspaces.findIndex(w => w.id === space.id);
        if (existsIndex >= 0) db.workspaces[existsIndex] = space;
        else db.workspaces.push(space);
        saveDb(db);

        return NextResponse.json({ success: true, space });
    }

    if (body.action === 'delete') {
        const spaceId = body.spaceId;
        const { error } = await supabase.from('vikdash_workspaces').delete().eq('id', spaceId);

        const db = getDb();
        db.workspaces = db.workspaces.filter(w => w.id !== spaceId);
        saveDb(db);

        return NextResponse.json({ success: true, spaceId });
    }

    return NextResponse.json({ success: false, error: 'unknown action' });
}
