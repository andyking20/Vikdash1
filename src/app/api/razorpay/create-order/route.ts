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
        const { planId } = body; // e.g. 'basic', 'pro', 'enterprise'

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

        // Map plan IDs to standard INR amounts (in paise: 1 INR = 100 paise)
        let amount = 0;
        if (planId === 'basic') amount = 3999 * 100; // ₹3,999
        if (planId === 'pro') amount = 9999 * 100; // ₹9,999
        if (planId === 'enterprise') amount = 29999 * 100; // ₹29,999

        if (amount === 0) {
            return NextResponse.json({ error: 'Invalid plan ID' }, { status: 400 });
        }

        // Create the order on Razorpay servers
        const options = {
            amount: amount,
            currency: 'INR',
            receipt: `receipt_${Date.now()}_${session.user.email.substring(0, 5)}`,
            payment_capture: 1, // Auto-capture the payment
        };

        const order = await razorpay.orders.create(options);

        // Security: Return the order ID to the frontend so they can open the modal safely
        return NextResponse.json({
            id: order.id,
            currency: order.currency,
            amount: order.amount,
        });

    } catch (e: any) {
        console.error('Razorpay Create Order Error:', e);
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
