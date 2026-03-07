const fs = require('fs');
const path = require('path');

function replaceAll(filePath, replacements) {
    if (!fs.existsSync(filePath)) return;
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;
    for (const [search, replace] of replacements) {
        if (content.includes(search)) {
            content = content.split(search).join(replace);
            modified = true;
        }
    }
    if (modified) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log('Fixed', filePath);
    }
}

const lionAnim = "<img src=\"/marko-lion.png\" width=\"24\" height=\"24\" style={{ animation: 'pulse 2s infinite' }} />";

// 1. Metrics Page
const metricsFile = path.join(__dirname, 'src', 'app', 'metrics', 'page.tsx');
replaceAll(metricsFile, [
    [`icon: ${lionAnim} }, // Impressions`, `icon: '👀' },`],
    [`description: 'How often your ad is shown', value: totals.impressions, change: '', changeType: 'neutral', category: 'performance', icon: ${lionAnim} }`, `description: 'How often your ad is shown', value: totals.impressions, change: '', changeType: 'neutral', category: 'performance', icon: '👀' }`],
    [`description: 'When someone clicks your ad', value: totals.clicks, change: '', changeType: 'neutral', category: 'performance', icon: ${lionAnim} }`, `description: 'When someone clicks your ad', value: totals.clicks, change: '', changeType: 'neutral', category: 'performance', icon: '🖱️' }`],
    [`description: 'The sum of your CPC and CPM costs', value: \`$$\{totals.cost}\`, change: '', changeType: 'neutral', category: 'performance', icon: ${lionAnim} }`, `description: 'The sum of your CPC and CPM costs', value: \`$$\{totals.cost}\`, change: '', changeType: 'neutral', category: 'performance', icon: '💰' }`],
    [`description: 'Click-Through Rate: Clicks divided by impressions', value: totals.ctr, change: '', changeType: 'neutral', category: 'performance', icon: ${lionAnim} }`, `description: 'Click-Through Rate: Clicks divided by impressions', value: totals.ctr, change: '', changeType: 'neutral', category: 'performance', icon: '👆' }`],
    [`description: 'Average amount paid for each click', value: \`$$\{totals.cpc}\`, change: '', changeType: 'neutral', category: 'performance', icon: ${lionAnim} }`, `description: 'Average amount paid for each click', value: \`$$\{totals.cpc}\`, change: '', changeType: 'neutral', category: 'performance', icon: '💲' }`],
    [`description: 'Actions people take after interacting with an ad', value: totals.conversions, change: '', changeType: 'neutral', category: 'conversion', icon: ${lionAnim} }`, `description: 'Actions people take after interacting with an ad', value: totals.conversions, change: '', changeType: 'neutral', category: 'conversion', icon: '✅' }`],
    [`description: 'Conversions divided by total interactions', value: convRate, change: '', changeType: 'neutral', category: 'conversion', icon: ${lionAnim} }`, `description: 'Conversions divided by total interactions', value: convRate, change: '', changeType: 'neutral', category: 'conversion', icon: '📈' }`],
    [`description: 'Total cost divided by conversions', value: cpa, change: '', changeType: 'neutral', category: 'conversion', icon: ${lionAnim} }`, `description: 'Total cost divided by conversions', value: cpa, change: '', changeType: 'neutral', category: 'conversion', icon: '🎯' }`],
    [`description: 'The total value of all your conversions', value: \`$$\{totals.revenue}\`, change: '', changeType: 'neutral', category: 'conversion', icon: ${lionAnim} }`, `description: 'The total value of all your conversions', value: \`$$\{totals.revenue}\`, change: '', changeType: 'neutral', category: 'conversion', icon: '💎' }`],
    [`description: 'Return on ad spend', value: totals.roas.replace('x', ''), change: '', changeType: 'neutral', category: 'conversion', icon: ${lionAnim} }`, `description: 'Return on ad spend', value: totals.roas.replace('x', ''), change: '', changeType: 'neutral', category: 'conversion', icon: '🏆' }`],
    [`description: 'Impressions received divided by eligible impressions', value: 'N/A', change: '', changeType: 'neutral', category: 'competitive', icon: ${lionAnim} }`, `description: 'Impressions received divided by eligible impressions', value: 'N/A', change: '', changeType: 'neutral', category: 'competitive', icon: '🥇' }`],
    [`description: 'Time ads weren\\'t shown due to insufficient budget', value: 'N/A', change: '', changeType: 'neutral', category: 'competitive', icon: ${lionAnim} }`, `description: 'Time ads weren\\'t shown due to insufficient budget', value: 'N/A', change: '', changeType: 'neutral', category: 'competitive', icon: '⚠️' }`],
    [`<div style={{ marginBottom: '8px' }}>${lionAnim}</div>`, `<div style={{ fontSize: '24px' }}>📊</div>`],
    [`<img src="/marko-lion.png" width="18" height="18" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px', animation: 'pulse 2s infinite' }} /> Login with Google Ads`, `🔗 Login with Google Ads`]
]);

// 2. Settings Page
const settingsFile = path.join(__dirname, 'src', 'app', 'settings', 'page.tsx');
const lionPulseSettings = "<img src=\"/marko-lion.png\" width=\"20\" height=\"20\" style={{ animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }} />";
const bigLionSettings = "<img src=\"/marko-lion.png\" width=\"64\" height=\"64\" style={{ animation: 'pulse 2s infinite' }} />";
replaceAll(settingsFile, [
    [`icon: ${lionPulseSettings}`, `icon: '👤'`], // Profile replace fallback
    [`{ id: 'profile', label: 'Profile', icon: '👤' }`, `{ id: 'profile', label: 'Profile', icon: '👤' }`], // Safety
    [`{ id: 'profile', label: 'Profile', icon: ${lionPulseSettings} }`, `{ id: 'profile', label: 'Profile', icon: '👤' }`],
    [`{ id: 'subscription', label: 'Subscription', icon: ${lionPulseSettings} }`, `{ id: 'subscription', label: 'Subscription', icon: '💳' }`],
    [`{ id: 'platform', label: 'Platform', icon: ${lionPulseSettings} }`, `{ id: 'platform', label: 'Platform', icon: '🔌' }`],
    [`{ id: 'notifications', label: 'Personalization', icon: ${lionPulseSettings} }`, `{ id: 'notifications', label: 'Personalization', icon: '🎨' }`],
    [`<div style={{ marginBottom: '16px' }}>${bigLionSettings}</div>`, `<div style={{ fontSize: '48px', marginBottom: '16px' }}>⚙️</div>`]
]);

// 3. Growth Plan Page
const growthPlanFile = path.join(__dirname, 'src', 'app', 'growth-plan', 'page.tsx');
const reportsIconReplace = "<img src=\"/marko-lion.png\" width=\"20\" height=\"20\" style={{ animation: 'pulse 2s infinite' }} />";
replaceAll(growthPlanFile, [
    [`🚀 Growth Plan`, `⚡ Growth Plan`],
    [`<span style={{ fontSize: '16px' }}>📊</span> 0/month Reports`, `<img src="/report-icon-1.png" width="20" height="20" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px' }} /> 0/month Reports`],
    [`<span style={{ fontSize: '16px' }}>📊</span> 30/month Reports`, `<img src="/report-icon-2.png" width="20" height="20" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px' }} /> 30/month Reports`],
    [`<span style={{ fontSize: '16px' }}>📊</span> 100/month Reports`, `<img src="/report-icon-3.png" width="20" height="20" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px' }} /> 100/month Reports`],
    [`<span style={{ fontSize: '16px' }}>📊</span> Unlimited Reports`, `<img src="/report-icon-4.png" width="20" height="20" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px' }} /> Unlimited Reports`],
    [`{isLocked ? '✖' : '✅'}`, `{isLocked ? '✕' : '✓'}`]
]);

// 4. Overview Page
const overviewFile = path.join(__dirname, 'src', 'app', 'overview', 'page.tsx');
const bigLionOverview = "<img src=\"/marko-lion.png\" width=\"64\" height=\"64\" style={{ animation: 'pulse 2s infinite' }} />";
replaceAll(overviewFile, [
    [`<div style={{ marginBottom: '16px' }}>${bigLionOverview}</div>`, `<div style={{ fontSize: '48px', marginBottom: '16px' }}>📊</div>`],
    [`<div style={{ marginBottom: '8px' }}>${lionAnim}</div>`, `<div style={{ fontSize: '24px' }}>📊</div>`],
    [`<img src="/marko-lion.png" width="18" height="18" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px', animation: 'pulse 2s infinite' }} /> Login with Google Ads`, `🔗 Login with Google Ads`]
]);

// 5. Pricing Page
const pricingFile = path.join(__dirname, 'src', 'app', 'pricing', 'page.tsx');
replaceAll(pricingFile, [
    [`{isLocked ? (
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FF5252" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginRight: '8px' }}>
                                                    <path d="M18 6L6 18M6 6l12 12" />
                                                </svg>
                                            ) : (
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--chart-positive)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginRight: '8px' }}>
                                                    <path d="M20 6L9 17l-5-5" />
                                                </svg>
                                            )}`, `{isLocked ? (
                                                <span style={{ color: '#FF5252', fontSize: '16px', flexShrink: 0, marginRight: '8px', fontWeight: 'bold' }}>✕</span>
                                            ) : (
                                                <span style={{ color: '#00E676', fontSize: '16px', flexShrink: 0, marginRight: '8px', fontWeight: 'bold' }}>✓</span>
                                            )}`]
]);
