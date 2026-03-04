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

        // Map plan IDs directly to flat USD amounts as requested
        let amount = 0;
        let pName = '';

        if (planId === 'basic') {
            amount = isAnnual ? 46 : 49; // Now a flat fee, not multiplied by 12
            pName = `Basic ${isAnnual ? 'Annual' : 'Monthly'}`;
        } else if (planId === 'pro') {
            amount = isAnnual ? 189 : 199; // Now a flat fee, not multiplied by 12
            pName = `Pro ${isAnnual ? 'Annual' : 'Monthly'}`;
        }

        if (amount === 0) {
            return NextResponse.json({ error: 'Invalid plan ID' }, { status: 400 });
        }

        const exactCents = amount * 100; // Native USD

        // ALL PLANS USE STANDARD ORDERS TO GUARANTEE FULL UPFRONT PAYMENT
        // Because Razorpay Subscriptions trigger confusing ₹1 RBI UPI AutoPay mandates
        // which alarm users who expect to pay the full displayed price immediately.

        const order = await razorpay.orders.create({
            amount: exactCents,
            currency: 'USD',
            receipt: `vikdash_${isAnnual ? 'annual' : 'monthly'}_receipt_${Date.now()}`,
            notes: { email: session.user.email, planId: planId, isAnnual: isAnnual ? 'true' : 'false' }
        });

        return NextResponse.json({
            id: order.id,
            isSubscription: false,
            currency: 'USD',
            amount: exactCents,
        });

    } catch (e: any) {
        console.error('Razorpay Create Order Error:', e);
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
