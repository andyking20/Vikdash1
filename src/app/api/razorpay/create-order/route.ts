import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { auth } from '@/app/api/auth/[...nextauth]/route';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json();
        const planId = body.planId;
        const isAnnual = body.isAnnual === true || body.isAnnual === 'true';
        const targetCurrency = body.currency || 'USD';

        console.log(`[RAZORPAY] Create Order Request: planId=${planId}, isAnnual=${isAnnual}, targetCurrency=${targetCurrency}`);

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

        // 1. Determine base USD amount
        let amountUSD = 0;
        let pName = '';

        if (planId === 'starter') {
            amountUSD = isAnnual ? 19 * 12 : 20;
            pName = `Starter ${isAnnual ? 'Annual' : 'Monthly'}`;
        } else if (planId === 'basic') {
            amountUSD = isAnnual ? 46 * 12 : 49;
            pName = `Basic ${isAnnual ? 'Annual' : 'Monthly'}`;
        } else if (planId === 'pro') {
            amountUSD = isAnnual ? 189 * 12 : 199;
            pName = `Pro ${isAnnual ? 'Annual' : 'Monthly'}`;
        }

        if (amountUSD === 0) {
            console.warn(`[RAZORPAY] Invalid plan ID: ${planId}`);
            return NextResponse.json({ error: 'Invalid plan ID' }, { status: 400 });
        }

        // 2. Determine target currency and fetch Exchange Rate
        const SUPPORTED_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'SGD', 'AED', 'JPY', 'CHF', 'NZD', 'HKD'];
        const finalCurrency = SUPPORTED_CURRENCIES.includes(targetCurrency) ? targetCurrency : 'USD';

        let exchangeRate = 1;
        if (finalCurrency !== 'USD') {
            try {
                const fxRes = await fetch('https://open.er-api.com/v6/latest/USD');
                const fxData = await fxRes.json();
                if (fxData && fxData.rates && fxData.rates[finalCurrency]) {
                    exchangeRate = fxData.rates[finalCurrency];
                } else if (finalCurrency === 'INR') {
                    exchangeRate = 84.32; // Fallback hardcode
                }
            } catch (e) {
                console.warn('[RAZORPAY] Exchange rate API failed, using fallback.');
                if (finalCurrency === 'INR') exchangeRate = 84.32;
            }
        }

        // Calculate amount in the smallest subunit (e.g. cents, paise)
        let finalAmountInSmallestUnit = 0;

        // JPY doesn't have decimals, so we don't multiply by 100 for JPY.
        if (finalCurrency === 'JPY') {
            finalAmountInSmallestUnit = Math.round(amountUSD * exchangeRate);
        } else {
            finalAmountInSmallestUnit = Math.round(amountUSD * exchangeRate * 100);
        }

        console.log(`[RAZORPAY] Base $${amountUSD} USD -> Rate: ${exchangeRate} -> Final: ${finalAmountInSmallestUnit} units in ${finalCurrency}`);

        // 3. Create Razorpay Payload
        // YEARLY plans use Native Order flow (Full Upfront) to bypass the ₹1 AutoPay Mandate explicitly
        // MONTHLY plans use standard recurring Subscription flow as requested by user
        if (isAnnual) {
            console.log(`[RAZORPAY] Processing as YEARLY ORDER in ${finalCurrency} (Full Upfront Explicitly)`);
            const order = await razorpay.orders.create({
                amount: finalAmountInSmallestUnit,
                currency: finalCurrency,
                receipt: `vikdash_${planId}_annual_${Date.now()}`,
                notes: { email: session.user.email, planId, isAnnual: 'true' }
            });

            console.log(`[RAZORPAY] Order Created: ${order.id}`);

            return NextResponse.json({
                id: order.id,
                isSubscription: false,
                currency: finalCurrency,
                amount: finalAmountInSmallestUnit,
                planId: planId,
                isAnnual: true
            });
        } else {
            console.log(`[RAZORPAY] Processing as MONTHLY SUBSCRIPTION in ${finalCurrency}`);
            const planSearchName = `VikDash ${pName} (${finalCurrency})`;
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
                        amount: finalAmountInSmallestUnit,
                        currency: finalCurrency,
                        description: `VikDash Auto-Renewing Monthly`
                    }
                });
                razorpayPlanId = newPlan.id;
            }

            const subscription = await razorpay.subscriptions.create({
                plan_id: razorpayPlanId,
                customer_notify: 1,
                total_count: 120, // Max billing cycles allowed
                notes: { email: session.user.email, planId, isAnnual: 'false' }
            });

            console.log(`[RAZORPAY] Subscription Created: ${subscription.id}`);

            return NextResponse.json({
                id: subscription.id,
                isSubscription: true,
                currency: finalCurrency,
                amount: finalAmountInSmallestUnit,
                planId: planId,
                isAnnual: false
            });
        }

    } catch (e: any) {
        console.error('Razorpay Create Order Error:', e);
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
