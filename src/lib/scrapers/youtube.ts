import { stealthFetch, safeJsonFetch, parseKMB, delay, ScrapeResult } from './engine';

export async function scrapeYouTube(handle: string): Promise<ScrapeResult> {
    let result: ScrapeResult = { platform: 'YouTube', handle, followers: 0, profile_url: `https://youtube.com/@${handle}`, scraped_at: new Date().toISOString() };

    try {
        console.log(`[YT] Fetching YouTube data for @${handle}...`);
        const html = await stealthFetch(result.profile_url);

        // Exact 100% reliable extraction via YouTube Initial Data payload without ES2018 's' flag
        const dataMatch = html.match(/var ytInitialData = ([\s\S]*?);<\/script>/);
        if (dataMatch) {
            try {
                const data = JSON.parse(dataMatch[1]);
                const header = data.header?.c4TabbedHeaderRenderer || data.header?.pageHeaderRenderer;

                result.display_name = header?.title || header?.pageTitle || handle;
                result.avatar_url = header?.avatar?.thumbnails?.[0]?.url || header?.content?.pageHeaderViewModel?.image?.decoratedAvatarViewModel?.avatar?.avatarViewModel?.image?.sources?.[0]?.url || '';

                const subStr1 = header?.subscriberCountText?.simpleText;
                const subStr2 = header?.content?.pageHeaderViewModel?.metadata?.contentMetadataViewModel?.metadataRows?.[1]?.metadataParts?.[0]?.text?.content;
                const matchSub = (subStr1 || subStr2 || '').match(/([\d.,KMB]+)/);
                if (matchSub) result.followers = parseKMB(matchSub[1]);

                const vidStr1 = header?.videoCountText?.simpleText;
                const vidStr2 = header?.content?.pageHeaderViewModel?.metadata?.contentMetadataViewModel?.metadataRows?.[1]?.metadataParts?.[1]?.text?.content;
                const matchVid = (vidStr1 || vidStr2 || '').match(/([\d.,KMB]+)/);
                if (matchVid) result.stats = { videos: parseKMB(matchVid[1]) };

                result.bio = data.metadata?.channelMetadataRenderer?.description || '';
                result.verified = !!header?.badges?.some((b: any) => b?.metadataBadgeRenderer?.style === 'BADGE_STYLE_TYPE_VERIFIED');
            } catch (e) { }
        } else {
            // Primitive Regex fallback
            const subMatch = html.match(/"subscriberCountText":\{.*?text":"([^"]+)"\}/);
            if (subMatch && !subMatch[1].includes('Subscribe')) result.followers = parseKMB(subMatch[1].split(' ')[0]);
        }

        if (result.followers > 0) {
            console.log(`[YT] ✅ SUCCESS: @${handle} → ${result.followers} subscribers`);
            return result;
        }
    } catch (e: any) {
        console.error('[YT] Scrape error:', e.message);
    }

    // If we got here, the scrape didn't find data
    if (result.followers === 0) {
        throw new Error(`Could not fetch YouTube data for @${handle}. The channel may not exist or YouTube is temporarily blocking requests.`);
    }

    return result;
}
