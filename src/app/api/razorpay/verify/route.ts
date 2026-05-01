import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import { supabase } from '@/lib/supabase';

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json();
        const { razorpay_order_id, razorpay_payment_id, razorpay_subscription_id, razorpay_signature, planId, isAnnual } = body;

        const RAZORPAY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';

        // Verification Step 1: Crypto Hash the Signature
        let expectedPayload = '';
        if (razorpay_subscription_id) {
            expectedPayload = `${razorpay_payment_id}|${razorpay_subscription_id}`;
        } else {
            expectedPayload = `${razorpay_order_id}|${razorpay_payment_id}`;
        }

        const generatedSignature = crypto
            .createHmac('sha256', RAZORPAY_SECRET)
            .update(expectedPayload)
            .digest('hex');

        // Verification Step 2: Compare
        if (generatedSignature !== razorpay_signature) {
            return NextResponse.json({ error: 'Signature Verification Failed' }, { status: 400 });
        }

        // Verification Step 3: Success! The payment was legitimately from Razorpay.
        // Let's set the subscription time-frames in our secure backend schema
        const plan = planId === 'enterprise' ? 'max' : planId; // starter, basic, pro pass through; enterprise → max
        const now = new Date();
        const cycleDays = isAnnual === true ? 365 : 30; // Auto-renewal respects real cycle size natively
        const endCycle = new Date(now.getTime() + cycleDays * 24 * 60 * 60 * 1000);

        // Push data to Supabase specifically
        const { error } = await supabase
            .from('vikdash_users')
            .update({
                plan: plan,
                plan_started_at: now.toISOString(),
                plan_ends_at: endCycle.toISOString()
            })
            .eq('email', session.user.email);

        if (error) {
            console.error('Supabase user upgrade error:', error);
            return NextResponse.json({ error: 'Database synchronization failed' }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            message: `Successfully upgraded to ${planId.toUpperCase()} for ${cycleDays} Days (Auto-Renewing)!`
        });

    } catch (e: any) {
        console.error('Razorpay Webhook Error:', e);
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
