import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import { supabase } from '@/lib/supabase';

export async function GET() {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const email = session.user.email;

        // Fetch user data
        const { data: user } = await supabase
            .from('vikdash_users')
            .select('referral_code, referral_credits')
            .eq('email', email)
            .single();

        if (!user) {
            return NextResponse.json({ total: 0, credits: 0, link: '' });
        }

        let refCode = user.referral_code;

        // Generate one if it somehow doesn't exist yet
        if (!refCode) {
            refCode = Math.random().toString(36).substring(2, 10).toLowerCase();
            await supabase.from('vikdash_users').update({ referral_code: refCode }).eq('email', email);
        }

        // Count total successful referrals
        const { count: totalReferrals } = await supabase
            .from('user_referrals')
            .select('*', { count: 'exact', head: true })
            .eq('referrer_email', email)
            .eq('status', 'completed');

        return NextResponse.json({
            total: totalReferrals || 0,
            credits: user.referral_credits || 0,
            link: `https://vikdash.com/ref/${refCode}`
        });
    } catch (e: any) {
        console.error('Referral Stats Error:', e.message);
        return NextResponse.json({ error: 'server_error' }, { status: 500 });
    }
}
