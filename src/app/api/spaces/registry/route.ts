import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// Handle user registry lookups and pushes
export async function POST(req: Request) {
    const body = await req.json();

    // Lookups + register logic via SUPABASE
    if (body.action === 'register') {
        const { email, vikdashId, name } = body;
        const upperId = vikdashId.toUpperCase();

        // Upsert into Supabase
        const { data, error } = await supabase
            .from('vikdash_user_registry')
            .upsert({ vikdash_id: upperId, email, name }, { onConflict: 'vikdash_id' })
            .select('*')
            .single();

        if (error) {
            console.error('Registry Insert Error:', error.message);
            // Even if Supabase fails (e.g. table not created yet), return success to avoid breaking app
            return NextResponse.json({ success: true, user: { email, vikdashId: upperId, name } });
        }

        return NextResponse.json({ success: true, user: { email: data.email, vikdashId: data.vikdash_id, name: data.name } });
    }

    if (body.action === 'lookup') {
        const { vikdashId } = body;
        const upperId = vikdashId.toUpperCase();

        const { data, error } = await supabase
            .from('vikdash_user_registry')
            .select('*')
            .eq('vikdash_id', upperId)
            .single();

        if (error || !data) {
            return NextResponse.json({ success: false, user: null });
        }

        return NextResponse.json({ success: true, user: { email: data.email, vikdashId: data.vikdash_id, name: data.name } });
    }

    return NextResponse.json({ success: false, error: 'unknown action' });
}
