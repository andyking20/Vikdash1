/**
 * Meta App Review - API Test Calls
 * Uses provided User Access Token to make test calls.
 */

const USER_TOKEN = 'EAAXsWiwacREBRs0wLkg2X5I7h0ggA4sQgXetx8TEU8RbmHqoUUWy6DQiVhCTvfB3YbphBebufOni7jI6mchQ7Yzz4UMCOXogR0f68i9UPZCGKAxAwyeNtrgH9qMjYGIl1RSwXCBnnSAzJFCpaEp99xbVaRo8edRfZADyf8mFMBH03AuUjUnzIRXjpDGfrlJuqQUrqK9QR65fX1JqILbCWuBnQsRVZCZCtx8w';

async function fetchJSON(url, method = 'GET') {
  try {
    const res = await fetch(url, { method });
    const data = await res.json();
    return data;
  } catch (err) {
    return { error: err.message };
  }
}

async function main() {
  console.log('=== Meta API Test Calls with User Token ===\n');

  // Test 1: Instagram Business Basic & Content Publish (via Facebook Pages)
  console.log('1. Pinging Facebook/Instagram Accounts endpoint...');
  const igRes1 = await fetchJSON(`https://graph.facebook.com/v25.0/me/accounts?access_token=${USER_TOKEN}`);
  console.log('✅ IG Test 1:', igRes1?.data ? 'Success' : igRes1);

  console.log('\n2. Pinging Instagram Business Account specifically...');
  const igRes2 = await fetchJSON(`https://graph.facebook.com/v25.0/me?fields=accounts{instagram_business_account}&access_token=${USER_TOKEN}`);
  console.log('✅ IG Test 2:', igRes2?.id ? 'Success' : igRes2);

  // Test 3: Threads Basic
  console.log('\n3. Pinging Threads Basic endpoint...');
  const threadsBasic = await fetchJSON(`https://graph.threads.net/v1.0/me?fields=id,name&access_token=${USER_TOKEN}`);
  console.log('✅ Threads Basic Test:', threadsBasic?.id ? 'Success' : threadsBasic);

  // Test 4: Threads Content Publish
  console.log('\n4. Pinging Threads Publish endpoint...');
  const threadsPublish = await fetchJSON(`https://graph.threads.net/v1.0/me/threads?access_token=${USER_TOKEN}`);
  console.log('✅ Threads Publish Test:', threadsPublish?.data ? 'Success' : threadsPublish);

  console.log('\n=== All API Test Calls Executed ===');
}

main().catch(console.error);
