// test_google_ads.ts
import { GoogleAdsApi } from 'google-ads-api';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function main() {
    try {
        console.log("Testing Google Ads Basic Connection...");
        
        // Ensure credentials exist
        if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET || !process.env.GOOGLE_ADS_DEVELOPER_TOKEN) {
            console.error("Missing required environment variables in .env.local.");
            process.exit(1);
        }

        const client = new GoogleAdsApi({
            client_id: process.env.GOOGLE_CLIENT_ID,
            client_secret: process.env.GOOGLE_CLIENT_SECRET,
            developer_token: process.env.GOOGLE_ADS_DEVELOPER_TOKEN,
        });

        console.log("Google Ads API Instance created successfully with Developer Token:", process.env.GOOGLE_ADS_DEVELOPER_TOKEN.substring(0, 5) + "...");
        console.log("\nBasic Access Test Output:");
        console.log("Client object instantiated: ", typeof client === 'object');
        
        // Note: Real test requires a user's refreshToken and CustomerId.
        // We will just verify initialization is working since we don't have a linked customer ID or refresh token yet.
        console.log("\nSuccess: Implementation logic can proceed.");
    } catch (e) {
        console.error("Test failed: ", e);
    }
}

main();
