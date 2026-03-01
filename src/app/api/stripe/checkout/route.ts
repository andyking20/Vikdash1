import { NextResponse } from 'next/server';

// POST /api/stripe/checkout
// Create a Stripe Checkout session
export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { plan, billing_period } = body;

        // TODO: Check authentication
        // TODO: Validate plan exists

        const allowedPlans = ['basic', 'pro', 'max', 'enterprise'];
        if (!plan || !allowedPlans.includes(plan)) {
            return NextResponse.json(
                { error: 'validation_error', message: `plan must be one of: ${allowedPlans.join(', ')}` },
                { status: 400 }
            );
        }

        if (billing_period && !['monthly', 'annual'].includes(billing_period)) {
            return NextResponse.json(
                { error: 'validation_error', message: 'billing_period must be monthly or annual' },
                { status: 400 }
            );
        }

        // TODO: Create Stripe Checkout Session using STRIPE_SECRET_KEY
        // TODO: Store pending subscription in DB
        // const session = await stripe.checkout.sessions.create({...})

        // Mock response for MVP
        const mockCheckoutUrl = `https://checkout.stripe.com/pay/cs_test_${Date.now()}`;

        return NextResponse.json({
            checkout_url: mockCheckoutUrl,
            session_id: `cs_test_${Date.now()}`,
            plan,
            billing_period: billing_period || 'monthly',
        });
    } catch {
        return NextResponse.json(
            { error: 'server_error', message: 'Internal server error' },
            { status: 500 }
        );
    }
}
