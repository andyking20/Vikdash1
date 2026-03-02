import { NextResponse } from 'next/server';
import { getUsers } from '@/lib/auth-db';
import { getUserPlan } from '@/lib/planUtils';

export async function GET(req: Request) {
    try {
        const url = new URL(req.url);
        // Basic security check (optional): only allow if they pass ?secret=admin
        if (url.searchParams.get('secret') !== 'wedashadmin123') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const dbUsers = await getUsers();

        const mappedUsers = dbUsers.map(u => ({
            name: u.name,
            email: u.email,
            plan: u.plan || getUserPlan(u.email),
            subscription_start: u.subscription_start,
            subscription_end: u.subscription_end,
            created_at: u.created_at,
            provider: u.provider
        }));

        return NextResponse.json({
            count: mappedUsers.length,
            users: mappedUsers
        });
    } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
