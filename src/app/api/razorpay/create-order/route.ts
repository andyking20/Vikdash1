import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { auth } from '@/app/api/auth/[...nextauth]/route';

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json();
        const planId = body.planId;
        // Handle both boolean and stringified boolean from frontend
        const isAnnual = body.isAnnual === true || body.isAnnual === 'true';

        console.log(`[RAZORPAY] Create Order Request: planId=${planId}, isAnnual=${isAnnual}`);

        const RAZORPAY_KEY = process.env.RAZORPAY_KEY_ID || '';
        const RAZORPAY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';

        if (!RAZORPAY_KEY || !RAZORPAY_SECRET) {
            console.error('[RAZORPAY] API keys missing');
            return NextResponse.json({ error: 'Razorpay API keys missing' }, { status: 500 });
        }

        const razorpay = new Razorpay({
            key_id: RAZORPAY_KEY,
            key_secret: RAZORPAY_SECRET,
        });

        // ═══════════════════════════════════════════════════════════════
        // PRICING: All amounts in USD (cents). Razorpay handles currency 
        // conversion for the user's local payment method automatically.
        // This fixes the ₹1 authorization issue — we charge FULL UPFRONT
        // for BOTH monthly and yearly plans using Razorpay Orders (not 
        // subscriptions) to avoid the AutoPay mandate ₹1 limit.
        // ═══════════════════════════════════════════════════════════════

        let amountUSD = 0; // Amount in USD (whole dollars)
        let pName = '';

        if (planId === 'basic') {
            if (isAnnual) {
                amountUSD = 46 * 12; // $552/year ($46/mo × 12)
                pName = 'Basic Annual';
            } else {
                amountUSD = 49; // $49/month
                pName = 'Basic Monthly';
            }
        } else if (planId === 'pro') {
            if (isAnnual) {
                amountUSD = 189 * 12; // $2268/year ($189/mo × 12)
                pName = 'Pro Annual';
            } else {
                amountUSD = 199; // $199/month
                pName = 'Pro Monthly';
            }
        }

        if (amountUSD === 0) {
            console.warn(`[RAZORPAY] Invalid plan ID: ${planId}`);
            return NextResponse.json({ error: 'Invalid plan ID' }, { status: 400 });
        }

        // Convert USD to smallest unit (cents) — Razorpay requires amount in smallest currency unit
        const amountInCents = amountUSD * 100;

        console.log(`[RAZORPAY] Plan: ${pName}, Amount: $${amountUSD} USD (${amountInCents} cents)`);

        // ═══════════════════════════════════════════════════════════════
        // ALL plans (monthly + yearly) now use Razorpay Orders API
        // with USD currency. This completely bypasses the ₹1 AutoPay 
        // mandate issue. Full amount is charged upfront.
        // Razorpay auto-converts to user's local currency at checkout.
        // ═══════════════════════════════════════════════════════════════

        console.log(`[RAZORPAY] Processing as DIRECT ORDER (Full Upfront in USD) — ${pName}`);

        const order = await razorpay.orders.create({
            amount: amountInCents,
            currency: 'USD',
            receipt: `vikdash_${planId}_${isAnnual ? 'annual' : 'monthly'}_${Date.now()}`,
            notes: {
                email: session.user.email,
                planId,
                planName: pName,
                isAnnual: isAnnual ? 'true' : 'false',
                amountUSD: amountUSD.toString(),
            },
            payment: {
                capture: 'automatic', // Auto-capture payment on success
                capture_options: {
                    automatic_expiry_period: 12, // 12 minutes to complete
                    manual_expiry_period: 7200, // 5 days fallback
                    refund_speed: 'normal',
                }
            }
        });

        console.log(`[RAZORPAY] Order Created: ${order.id}, Amount: $${amountUSD} USD`);

        return NextResponse.json({
            id: order.id,
            isSubscription: false, // ALWAYS false — we use Orders only now
            currency: 'USD',
            amount: amountInCents,
            amountDisplay: amountUSD,
            planId: planId,
            planName: pName,
            isAnnual: isAnnual,
        });

    } catch (e: any) {
        console.error('Razorpay Create Order Error:', e);
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
