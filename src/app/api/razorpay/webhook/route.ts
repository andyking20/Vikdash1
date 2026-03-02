import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabase } from '@/lib/supabase';

// Razorpay requires raw request body for signature verification
export async function POST(req: Request) {
    try {
        const rawBody = await req.text(); // We need the raw body as a string to verify the webhook signature
        const headersList = req.headers;
        const razorpaySignature = headersList.get('x-razorpay-signature');

        const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || ''; // You must set this in Vercel separately from API keys

        if (!RAZORPAY_WEBHOOK_SECRET) {
            console.error('Webhook secret not configured');
            return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 });
        }

        if (!razorpaySignature) {
            return NextResponse.json({ error: 'Missing Razorpay signature' }, { status: 400 });
        }

        // Verify the webhook signature securely
        const expectedSignature = crypto
            .createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
            .update(rawBody)
            .digest('hex');

        if (expectedSignature !== razorpaySignature) {
            return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
        }

        // Parse the payload now that we know it's legally from Razorpay
        const payload = JSON.parse(rawBody);
        const eventType = payload.event;
        const paymentEntity = payload.payload.payment?.entity;

        if (!paymentEntity) {
            return NextResponse.json({ success: true, message: 'Un-handled or empty payload entity ignored.' });
        }

        // Try to get the user email directly from the payment object
        const email = paymentEntity.email;
        if (!email) {
            return NextResponse.json({ success: true, message: 'No email attached to payment. Logging skipped.' });
        }

        const order_id = paymentEntity.order_id;
        const payment_id = paymentEntity.id;

        // Note: Razorpay doesn't inherently pass our internal `planId` back in standard payment.captured
        // unless you attach it via `notes`. In a real robust system, you'd add `notes: { planId: 'pro' }` 
        // when creating the order, and read it back here. For now, we update logs.

        if (eventType === 'payment.captured' || eventType === 'order.paid') {

            // Log successful completely detached server-to-server webhook received
            await supabase.from('user_activities').insert([
                {
                    user_email: email,
                    activity_type: 'payment_webhook_captured',
                    description: `Razorpay Webhook: Payment captured successfully for Order ${order_id || 'N/A'}`
                }
            ]);

            // We let the frontend /api/razorpay/verify handle the actual PLAN UPGRADE because it has the 
            // plan context, while this strictly exists as a fallback activity logger to prove the webhook works.

        } else if (eventType === 'subscription.charged') {

            // AUTOMATED RECURRING BILLING EVENT
            // Extend the exact user's plan cycle by another iteration natively in DB.
            const subscriptionInfo = payload.payload.subscription?.entity;
            const planLength = subscriptionInfo?.end_at - subscriptionInfo?.start_at > 31000000 ? 365 : 30; // check length roughly
            const now = new Date();
            const endCycle = new Date(now.getTime() + planLength * 24 * 60 * 60 * 1000);

            await supabase
                .from('vikdash_users')
                .update({ plan_ends_at: endCycle.toISOString() })
                .eq('email', email);

            await supabase.from('user_activities').insert([{
                user_email: email,
                activity_type: 'payment_webhook_renewed',
                description: `Razorpay Auto-Renewal Webhook: Automatic recurrent charge succeeded. Subscription extended seamlessly for ${planLength} Days.`
            }]);

        } else if (eventType === 'payment.failed') {

            // Server-to-Server failure logging
            const errorReason = paymentEntity.error_reason || 'Unknown';
            const errorDescription = paymentEntity.error_description || 'No description';

            await supabase.from('user_activities').insert([
                {
                    user_email: email,
                    activity_type: 'payment_webhook_failed',
                    description: `Razorpay Webhook: Failed payment (Order: ${order_id || 'N/A'}). Reason: ${errorReason} - ${errorDescription}`
                }
            ]);
        }

        // Always return 200 OK so Razorpay knows we received the webhook and doesn't keep retrying
        return NextResponse.json({ success: true, message: 'Webhook processed securely' }, { status: 200 });

    } catch (e: any) {
        console.error('Razorpay Webhook Error:', e);
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
