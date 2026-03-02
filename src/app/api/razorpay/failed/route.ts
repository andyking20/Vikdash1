import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import { supabase } from '@/lib/supabase';

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json();
        const { error_code, error_description, error_reason, order_id, payment_id } = body;

        const description = `Failed payment for ${session.user.email} (Order: ${order_id || 'N/A'}, Payment: ${payment_id || 'N/A'}). Reason: ${error_reason || 'Unknown Reason'} - ${error_description || 'No description provided'}`;

        // Insert failed payment into user activities
        const { error } = await supabase
            .from('user_activities')
            .insert([
                {
                    user_email: session.user.email,
                    activity_type: 'payment_failed',
                    description: description
                }
            ]);

        if (error) {
            console.error('Failed to log payment failure:', error);
            return NextResponse.json({ error: 'Database synchronization failed' }, { status: 500 });
        }

        return NextResponse.json({ success: true, message: 'Failure logged successfully' });

    } catch (e: any) {
        console.error('Razorpay Failure Logger Error:', e);
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
