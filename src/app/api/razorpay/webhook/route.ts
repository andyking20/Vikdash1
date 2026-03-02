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
        const subscriptionEntity = payload.payload.subscription?.entity;
        const orderEntity = payload.payload.order?.entity;

        // Extract email natively from the newly embedded entity notes or strictly fallback to payment context
        const email = paymentEntity?.email || subscriptionEntity?.notes?.email || orderEntity?.notes?.email || paymentEntity?.notes?.email;

        if (!email) {
            return NextResponse.json({ success: true, message: 'No email attached directly or via notes. Logging skipped.' });
        }

        // --- SUBSCRIPTION LIFECYCLE MANAGEMENT ---
        // (created, authenticated, active, pending, halted, cancelled, completed, expired)
        if (eventType.startsWith('subscription.')) {
            let description = `Razorpay Webhook: Subscription lifecycle event -> ${eventType}`;

            // 1. Account Revocation & Downgrade (Critical Security Feature)
            if (['subscription.cancelled', 'subscription.halted', 'subscription.completed', 'subscription.expired'].includes(eventType)) {

                await supabase
                    .from('vikdash_users')
                    .update({
                        plan: 'free',
                        plan_started_at: null,
                        plan_ends_at: null
                    })
                    .eq('email', email);

                description = `Razorpay Auto-Downgrade Webhook: Subscription ended legally via status [${eventType}]. User instantly restored to Free tier globally.`;

                // 2. Automated Recurring Billing Iterations
            } else if (eventType === 'subscription.charged') {
                const planLength = subscriptionEntity?.end_at - subscriptionEntity?.start_at > 31000000 ? 365 : 30; // check length roughly
                const now = new Date();
                const endCycle = new Date(now.getTime() + planLength * 24 * 60 * 60 * 1000);

                await supabase
                    .from('vikdash_users')
                    .update({ plan_ends_at: endCycle.toISOString() })
                    .eq('email', email);

                description = `Razorpay Auto-Renewal Webhook: Automatic recurrent charge succeeded. Subscription actively extended seamlessly for ${planLength} Days.`;

                // 3. Positive Setup Transitions Logging
            } else if (['subscription.created', 'subscription.authenticated', 'subscription.activated', 'subscription.pending'].includes(eventType)) {
                description = `Razorpay Lifecycle Webhook: Subscription explicitly transitioned positively to ${eventType.replace('subscription.', '').toUpperCase()}`;
            }

            // Centralized Subscription Actvity Log Push
            await supabase.from('user_activities').insert([{
                user_email: email,
                activity_type: `payment_webhook_${eventType.replace('.', '_')}`,
                description: description
            }]);

            // --- STANDARD PAYMENT / ORDER LIFECYCLE MANAGEMENT ---
        } else if (eventType === 'payment.captured' || eventType === 'order.paid') {
            await supabase.from('user_activities').insert([{
                user_email: email,
                activity_type: 'payment_webhook_captured',
                description: `Razorpay Webhook: Payment captured successfully for Order ${paymentEntity?.order_id || orderEntity?.id || 'N/A'}`
            }]);

        } else if (eventType === 'payment.failed') {
            const errorReason = paymentEntity?.error_reason || 'Unknown';
            const errorDescription = paymentEntity?.error_description || 'No description';

            await supabase.from('user_activities').insert([{
                user_email: email,
                activity_type: 'payment_webhook_failed',
                description: `Razorpay Webhook: Failed payment (Order: ${paymentEntity?.order_id || 'N/A'}). Reason: ${errorReason} - ${errorDescription}`
            }]);
        }

        // Always return 200 OK so Razorpay knows we received the webhook and doesn't keep retrying
        return NextResponse.json({ success: true, message: 'Webhook processed securely' }, { status: 200 });

    } catch (e: any) {
        console.error('Razorpay Webhook Error:', e);
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
