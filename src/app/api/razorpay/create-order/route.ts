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
        const { planId, isAnnual } = body; // e.g. 'basic', 'pro', 'enterprise'

        // You should configure these from environment variables in production
        const RAZORPAY_KEY = process.env.RAZORPAY_KEY_ID || '';
        const RAZORPAY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';

        if (!RAZORPAY_KEY || !RAZORPAY_SECRET) {
            return NextResponse.json({ error: 'Razorpay API keys missing' }, { status: 500 });
        }

        const razorpay = new Razorpay({
            key_id: RAZORPAY_KEY,
            key_secret: RAZORPAY_SECRET,
        });

        // Map plan IDs precisely to UI amounts (in USD -> exactly converted to INR to bypass 1 rupee authorization)
        let amount = 0;
        let pName = '';
        const EXCHANGE_RATE = 84.32; // Standard internal peg to match ChatGPT exactly

        if (planId === 'basic') {
            amount = isAnnual ? 46 * 12 : 49;
            pName = `Basic ${isAnnual ? 'Annual' : 'Monthly'}`;
        } else if (planId === 'pro') {
            amount = isAnnual ? 189 * 12 : 199;
            pName = `Pro ${isAnnual ? 'Annual' : 'Monthly'}`;
        }

        if (amount === 0) {
            return NextResponse.json({ error: 'Invalid plan ID' }, { status: 400 });
        }

        const exactINR = Math.round(amount * EXCHANGE_RATE * 100);

        if (isAnnual) {
            // YEARLY PLAN LOGIC (Bypass 1 Rupee Verification explicitly for massive amounts)
            // Because Yearly plans exceed the ₹15,000 RBI UPI AutoPay limit massively, creating a subscription
            // forces Razorpay to silently downgrade the QR code to ₹1 for verification.
            // By building it as a standard Order instead, the user explicitly sees the full ₹46,000 correctly
            // and pays it frictionlessly in 1 step without AFA failure.
            const order = await razorpay.orders.create({
                amount: exactINR,
                currency: 'INR',
                receipt: `yearly_receipt_${Date.now()}`,
                notes: { email: session.user.email }
            });

            return NextResponse.json({
                id: order.id,
                isSubscription: false,
                currency: 'INR',
                amount: exactINR,
            });
        } else {
            // MONTHLY PLAN LOGIC (Standard Subscriptions)
            // Because monthly is deeply under ₹15,000, we proceed normally with Subscriptions without the 1 rupee limit.
            const planSearchName = `VikDash ${pName} (INR)`;
            let razorpayPlanId = null;

            const allPlans = await razorpay.plans.all();
            const existingPlan = allPlans.items?.find((p: any) => p.item.name === planSearchName);

            if (existingPlan) {
                razorpayPlanId = existingPlan.id;
            } else {
                const newPlan = await razorpay.plans.create({
                    period: 'monthly',
                    interval: 1,
                    item: {
                        name: planSearchName,
                        amount: exactINR,
                        currency: 'INR',
                        description: `VikDash Auto-Renewing Subscription`
                    }
                });
                razorpayPlanId = newPlan.id;
            }

            const subscription = await razorpay.subscriptions.create({
                plan_id: razorpayPlanId,
                customer_notify: 1,
                total_count: 120, // Max billing cycles allowed by default
                notes: { email: session.user.email }
            });

            return NextResponse.json({
                id: subscription.id,
                isSubscription: true,
                currency: 'INR',
                amount: exactINR,
            });
        }

    } catch (e: any) {
        console.error('Razorpay Create Order Error:', e);
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
