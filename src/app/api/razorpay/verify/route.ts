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

        // ═══════════════════════════════════════════════════════════════
        // Verification Step 1: Crypto Hash Signature Validation
        // Supports both Order-based and legacy Subscription-based flows
        // ═══════════════════════════════════════════════════════════════
        let expectedPayload = '';
        if (razorpay_subscription_id) {
            // Legacy subscription flow (kept for backwards compatibility)
            expectedPayload = `${razorpay_payment_id}|${razorpay_subscription_id}`;
        } else if (razorpay_order_id) {
            // New Order-based flow (primary — fixes ₹1 issue)
            expectedPayload = `${razorpay_order_id}|${razorpay_payment_id}`;
        } else {
            return NextResponse.json({ error: 'Missing order or subscription ID' }, { status: 400 });
        }

        const generatedSignature = crypto
            .createHmac('sha256', RAZORPAY_SECRET)
            .update(expectedPayload)
            .digest('hex');

        // Verification Step 2: Compare signatures
        if (generatedSignature !== razorpay_signature) {
            console.error('[RAZORPAY VERIFY] Signature mismatch!', {
                expected: generatedSignature.substring(0, 16) + '...',
                received: razorpay_signature?.substring(0, 16) + '...',
            });
            return NextResponse.json({ error: 'Signature Verification Failed' }, { status: 400 });
        }

        // ═══════════════════════════════════════════════════════════════
        // Verification Step 3: Payment is legitimate! Update user plan.
        // ═══════════════════════════════════════════════════════════════
        const plan = planId === 'enterprise' ? 'max' : planId;
        const now = new Date();
        const cycleDays = isAnnual === true || isAnnual === 'true' ? 365 : 30;
        const endCycle = new Date(now.getTime() + cycleDays * 24 * 60 * 60 * 1000);

        console.log(`[RAZORPAY VERIFY] ✅ Payment verified for ${session.user.email}:`, {
            plan,
            cycleDays,
            paymentId: razorpay_payment_id,
            orderId: razorpay_order_id || 'N/A',
            subscriptionId: razorpay_subscription_id || 'N/A',
        });

        // Push data to Supabase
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

        // Log the successful payment activity
        await supabase.from('user_activities').insert([{
            user_email: session.user.email,
            activity_type: 'payment_verified',
            description: `Payment verified and plan upgraded to ${plan.toUpperCase()} for ${cycleDays} days. Payment ID: ${razorpay_payment_id}`
        }]);

        return NextResponse.json({
            success: true,
            message: `Successfully upgraded to ${planId.toUpperCase()} for ${cycleDays} Days!`,
            plan: plan,
            expiresAt: endCycle.toISOString(),
        });

    } catch (e: any) {
        console.error('Razorpay Verify Error:', e);
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
