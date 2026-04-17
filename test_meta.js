const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://esjnlxrycrncasrvklht.supabase.co',
  'sb_secret_K7eY4uQX7LyBxlk-7pI6Og_MNws2tOj'
);

async function main() {
    const { data: tokens, error } = await supabase
        .from('vikdash_provider_tokens')
        .select('*')
        .eq('provider', 'facebook')
        .order('updated_at', { ascending: false })
        .limit(1);

    if (error || !tokens || tokens.length === 0) {
        console.error('No Meta tokens found');
        return;
    }

    const { access_token: accessToken } = tokens[0];
    console.log('Using token from:', tokens[0].user_email);

    // Instagram Insights Test Call
    let igRes = await fetch(`https://graph.facebook.com/v19.0/me/accounts?fields=instagram_business_account&access_token=${accessToken}`);
    let igData = await igRes.json();
    let igId = null;
    if (igData.data) {
        for (const p of igData.data) {
            if (p.instagram_business_account) igId = p.instagram_business_account.id;
        }
    }
    
    if (igId) {
        console.log('Found IG ID:', igId);
        const insRes = await fetch(`https://graph.facebook.com/v19.0/${igId}/insights?metric=impressions,reach&period=day&access_token=${accessToken}`);
        console.log('IG Insights response:', await insRes.json());
    } else {
        console.log('No IG Business Account found to test insights.');
    }

    // Threads Publishing Test Call (Test Mode)
    // Wait, the threads_userId might be different. 
    try {
        const meRes = await fetch(`https://graph.threads.net/v1.0/me?access_token=${accessToken}`);
        const meData = await meRes.json();
        console.log('Threads ME response:', meData);
        if (meData.id) {
            const containerRes = await fetch(`https://graph.threads.net/v1.0/${meData.id}/threads`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: 'Testing Meta API Connection for App Review! #Test',
                    media_type: 'TEXT',
                    access_token: accessToken,
                })
            });
            const cData = await containerRes.json();
            console.log('Threads Container:', cData);
            if (cData.id) {
                const pubRes = await fetch(`https://graph.threads.net/v1.0/${meData.id}/threads_publish`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        creation_id: cData.id,
                        access_token: accessToken,
                    })
                });
                console.log('Threads Publish:', await pubRes.json());
            }
        }
    } catch (e) {
        console.log('Threads test failed:', e.message);
    }
}

main();
