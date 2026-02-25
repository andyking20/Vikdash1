import { scrapeYouTube } from './youtube';
import { scrapeTikTok } from './tiktok';
import { scrapeInstagram } from './instagram';
import { scrapeFacebook } from './facebook';

async function testAll() {
    console.log('═══════════════════════════════════════');
    console.log('  SCRAPER TEST SUITE');
    console.log('═══════════════════════════════════════\n');

    // ── YouTube ──
    console.log('━━━ TEST 1: YouTube (@MrBeast) ━━━');
    try {
        const yt = await scrapeYouTube('MrBeast');
        console.log(`  Display Name: ${yt.display_name}`);
        console.log(`  Followers: ${yt.followers}`);
        console.log(`  Videos: ${yt.stats?.videos}`);
        console.log('  ✅ YOUTUBE PASSED\n');
    } catch (e: any) {
        console.log(`  ❌ YOUTUBE FAILED: ${e.message}\n`);
    }

    // ── TikTok ──
    console.log('━━━ TEST 2: TikTok (@mrbeast) ━━━');
    try {
        const tt = await scrapeTikTok('mrbeast');
        console.log(`  Display Name: ${tt.display_name}`);
        console.log(`  Followers: ${tt.followers}`);
        console.log(`  Following: ${tt.following}`);
        console.log(`  Likes: ${tt.stats?.likes}`);
        console.log(`  Videos: ${tt.stats?.videos}`);
        console.log('  ✅ TIKTOK PASSED\n');
    } catch (e: any) {
        console.log(`  ❌ TIKTOK FAILED: ${e.message}\n`);
    }

    // ── Instagram ── 
    console.log('━━━ TEST 3: Instagram (@cristiano) ━━━');
    try {
        const ig = await scrapeInstagram('cristiano');
        console.log(`  Display Name: ${ig.display_name}`);
        console.log(`  Followers: ${ig.followers}`);
        console.log(`  Following: ${ig.following}`);
        console.log(`  Posts: ${ig.stats?.posts}`);
        console.log('  ✅ INSTAGRAM PASSED\n');
    } catch (e: any) {
        console.log(`  ❌ INSTAGRAM FAILED: ${e.message}\n`);
    }

    // ── Facebook ──
    console.log('━━━ TEST 4: Facebook (@cristiano) ━━━');
    try {
        const fb = await scrapeFacebook('cristiano');
        console.log(`  Display Name: ${fb.display_name}`);
        console.log(`  Followers: ${fb.followers}`);
        console.log('  ✅ FACEBOOK PASSED\n');
    } catch (e: any) {
        console.log(`  ❌ FACEBOOK FAILED: ${e.message}\n`);
    }

    console.log('═══════════════════════════════════════');
    console.log('  TEST SUITE COMPLETE');
    console.log('═══════════════════════════════════════');
}

testAll();
