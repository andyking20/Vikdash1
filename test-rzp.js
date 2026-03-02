const Razorpay = require('razorpay');
require('dotenv').config({ path: '.env.local' });

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
});

async function test() {
    try {
        const plans = await razorpay.plans.all();
        console.log("Plans logic check:", plans.items.slice(0, 1));

        // Creating a test immediate subscription for yearly
        console.log("Creating subscription purely with start_at");

        const amount = 500;
        const isAnnual = true;
        const exactINR = amount * 100;

        const cycleLengthSeconds = isAnnual ? 365 * 24 * 60 * 60 : 30 * 24 * 60 * 60;
        const currentSeconds = Math.floor(Date.now() / 1000);

        const response = await razorpay.subscriptions.create({
            plan_id: plans.items[0].id,
            customer_notify: 1,
            total_count: 120, // Max billing cycles allowed by default
            start_at: currentSeconds + cycleLengthSeconds, // Push plan execution start to NEXT cycle
            addons: [
                {
                    item: {
                        name: `Upfront Payment for First Cycle`,
                        amount: exactINR,
                        currency: 'INR'
                    }
                }
            ]
        });
        console.log("Sub created successfully:", response);
    } catch (err) {
        console.error("Error heavily failed:", err);
    }
}

test();
