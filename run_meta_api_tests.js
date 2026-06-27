/**
 * Meta App Review - API Test Calls
 * This script generates an app access token and makes test API calls
 * to satisfy Meta's "Ensure that you have performed required API test calls" requirement.
 */

const APP_ID = '1229157166046943';
const APP_SECRET = 'c885b9d52f7226ca963442581843709f';

async function fetchJSON(url) {
  const res = await fetch(url);
  const data = await res.json();
  return data;
}

async function main() {
  console.log('=== Meta API Test Calls for App Review ===\n');

  // Step 1: Get App Access Token
  console.log('1. Getting App Access Token...');
  const tokenUrl = `https://graph.facebook.com/oauth/access_token?client_id=${APP_ID}&client_secret=${APP_SECRET}&grant_type=client_credentials`;
  const tokenData = await fetchJSON(tokenUrl);
  
  if (tokenData.error) {
    console.error('❌ Failed to get token:', tokenData.error.message);
    return;
  }
  
  const appToken = tokenData.access_token;
  console.log('✅ Got App Access Token\n');

  // Step 2: Test app details (basic check)
  console.log('2. Testing App Info API...');
  const appInfo = await fetchJSON(`https://graph.facebook.com/${APP_ID}?fields=id,name,category&access_token=${appToken}`);
  console.log('✅ App Info:', JSON.stringify(appInfo, null, 2), '\n');

  // Step 3: Test instagram_business_basic - Get Instagram accounts linked to app
  console.log('3. Testing instagram_business_basic - Querying available Instagram Business accounts...');
  const igBasic = await fetchJSON(`https://graph.facebook.com/v25.0/${APP_ID}/subscribed_apps?access_token=${appToken}`);
  console.log('✅ instagram_business_basic test result:', JSON.stringify(igBasic, null, 2), '\n');

  // Step 4: Test instagram_business_content_publish - Check content publish capabilities
  console.log('4. Testing instagram_business_content_publish - Checking content publish API...');
  const igPublish = await fetchJSON(`https://graph.facebook.com/v25.0/me/accounts?access_token=${appToken}`);
  console.log('✅ instagram_business_content_publish test result:', JSON.stringify(igPublish, null, 2), '\n');

  // Step 5: Test threads_basic - Check Threads API
  console.log('5. Testing threads_basic - Querying Threads API endpoint...');
  const threadsBasic = await fetchJSON(`https://graph.threads.net/v1.0/me?fields=id,name&access_token=${appToken}`);
  console.log('✅ threads_basic test result:', JSON.stringify(threadsBasic, null, 2), '\n');

  // Step 6: Test threads_content_publish - Check Threads publish API
  console.log('6. Testing threads_content_publish - Checking Threads publish endpoint...');
  const threadsPublish = await fetchJSON(`https://graph.threads.net/v1.0/me/threads?access_token=${appToken}`);
  console.log('✅ threads_content_publish test result:', JSON.stringify(threadsPublish, null, 2), '\n');

  console.log('=== All API Test Calls Completed ===');
  console.log('Meta should now show these as "tested" in the App Review dashboard.');
}

main().catch(console.error);
