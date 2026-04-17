const token = 'EAAXsWiwacREBRP53trJvUjZBd7rAQugIdGUxp98tQE5yGz5yLwZC1ZBZAU6SSu5ZARH7tB5F3G353qSqcdSUdZAh0LPkc7N0GwP9oPYsCs3YD4RmtyWLqtIs4AwQkIDybLnqbtxRJjuTFcJwV1eSp3UBwcTQtNP8MwnZAVr0ZBbg7cKmiwZAhnxbO5udOZBFbYP0hjNc1q1Dzxdelzg6KizI6nvaWQ9rikDOP4jIma';

async function main() {
    console.log("Starting Meta API Test Calls...");

    // 1. INSTAGRAM
    console.log("\\n--- 📸 INSTAGRAM BUSINESS CALLS ---");
    let igRes = await fetch(`https://graph.facebook.com/v19.0/me/accounts?fields=instagram_business_account&access_token=${token}`);
    let igData = await igRes.json();
    console.log("Pages response:", JSON.stringify(igData).substring(0, 500));
    
    let igId = null;
    if (igData.data) {
        for (const p of igData.data) {
            if (p.instagram_business_account) igId = p.instagram_business_account.id;
        }
    }

    if (igId) {
        console.log('✅ Found Instagram Business ID:', igId);
        
        // A. instagram_business_manage_insights
        console.log("Running Insights Test...");
        const insRes = await fetch(`https://graph.facebook.com/v19.0/${igId}/insights?metric=impressions,reach&period=day&access_token=${token}`);
        const insData = await insRes.json();
        console.log('Insights Response:', insData.error ? insData.error.message : 'Success!');

        // B. instagram_business_content_publish
        console.log("Running Publish Test (Creating Container)...");
        const mediaRes = await fetch(`https://graph.facebook.com/v19.0/${igId}/media`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                image_url: 'https://vikdash.com/logo.png', // Temporary payload
                caption: 'Testing API Publish for App Review.',
                access_token: token
            })
        });
        const mData = await mediaRes.json();
        if (mData.id) {
            console.log("Container created. Publishing...");
            const pubRes = await fetch(`https://graph.facebook.com/v19.0/${igId}/media_publish`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    creation_id: mData.id,
                    access_token: token
                })
            });
            const pData = await pubRes.json();
            console.log('Publish Response:', pData.error ? pData.error.message : 'Success! Post ID: ' + pData.id);
        } else {
            console.log("Failed to create publish container:", mData.error?.message || mData);
        }

    } else {
        console.log('❌ No Instagram Business Account found linked to your pages. Ensure you have a Professional IG account linked to your FB page.');
    }

    // 2. THREADS
    console.log("\\n--- 🧵 THREADS PUBLISH CALLS ---");
    try {
        const tReq = await fetch(`https://graph.threads.net/v1.0/me?access_token=${token}`);
        const tData = await tReq.json();
        if (tData.id) {
            console.log('✅ Found Threads ID:', tData.id);
            const createReq = await fetch(`https://graph.threads.net/v1.0/${tData.id}/threads`, {
                method: "POST", headers: {"Content-Type":"application/json"},
                body: JSON.stringify({text: "Test post for Meta App Review! #testing", media_type: "TEXT", access_token: token})
            });
            const cData = await createReq.json();
            if (cData.id) {
                console.log("Container created. Publishing...");
                const pubReq = await fetch(`https://graph.threads.net/v1.0/${tData.id}/threads_publish`, {
                    method: "POST", headers: {"Content-Type":"application/json"},
                    body: JSON.stringify({creation_id: cData.id, access_token: token})
                });
                const pubData = await pubReq.json();
                console.log('Publish Response:', pubData.error ? pubData.error.message : 'Success! Threads Post ID: ' + pubData.id);
            } else {
                console.log("Failed to create threads container:", cData.error?.message || cData);
            }
        } else {
            console.log('❌ Failed to get Threads ID:', tData.error?.message || tData);
        }
    } catch (e) {
        console.log("Threads test failed entirely:", e.message);
    }
}

main();
