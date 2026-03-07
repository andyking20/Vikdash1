const fs = require('fs');
const path = require('path');

function replaceInFile(filePath, replacements) {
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

// 1. Settings Page
const settingsFile = path.join(__dirname, 'src', 'app', 'settings', 'page.tsx');
if (fs.existsSync(settingsFile)) {
    replaceInFile(settingsFile, [
        ["{ id: 'profile', label: 'Profile', icon: '??' }", "{ id: 'profile', label: 'Profile', icon: <img src=\"/marko-lion.png\" width=\"20\" height=\"20\" style={{ animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }} /> }"],
        ["{ id: 'subscription', label: 'Subscription', icon: '??' }", "{ id: 'subscription', label: 'Subscription', icon: <img src=\"/marko-lion.png\" width=\"20\" height=\"20\" style={{ animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }} /> }"],
        ["{ id: 'platform', label: 'Platform', icon: '??' }", "{ id: 'platform', label: 'Platform', icon: <img src=\"/marko-lion.png\" width=\"20\" height=\"20\" style={{ animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }} /> }"],
        ["{ id: 'notifications', label: 'Personalization', icon: '??' }", "{ id: 'notifications', label: 'Personalization', icon: <img src=\"/marko-lion.png\" width=\"20\" height=\"20\" style={{ animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }} /> }"],
        ["<div style={{ fontSize: '48px', marginBottom: '16px' }}>??</div>", "<div style={{ marginBottom: '16px' }}><img src=\"/marko-lion.png\" width=\"64\" height=\"64\" style={{ animation: 'pulse 2s infinite' }} /></div>"],
        ["? Connected via Google", "✅ Connected via Google"],
        ["? Connected via Meta", "✅ Connected via Meta"],
        ["<span style={{ fontSize: '18px' }}>??</span> Dark Mode", "<span style={{ fontSize: '18px' }}>🌙</span> Dark Mode"],
        ["<span style={{ fontSize: '18px' }}>??</span> Light Mode", "<span style={{ fontSize: '18px' }}>☀️</span> Light Mode"]
    ]);
}

// 2. Growth Plan Page
const growthFile = path.join(__dirname, 'src', 'app', 'growth-plan', 'page.tsx');
if (fs.existsSync(growthFile)) {
    replaceInFile(growthFile, [
        ["? Growth Plan", "🚀 Growth Plan"],
        ["? Most Popular", "⭐ Most Popular"],
        ["? Report Downloads", "❌ Report Downloads"],
        ["? Marko File Upload", "❌ Marko File Upload"],
        ["? Marko Extracts", "❌ Marko Extracts"],
        ["? Team Templates", "❌ Team Templates"],
        ["? Workspaces", "❌ Workspaces"],
        ["<span style={{ fontSize: '16px' }}>??</span>", "<img src=\"/marko-lion.png\" width=\"20\" height=\"20\" style={{ animation: 'pulse 2s infinite' }} />"],
        ["{isLocked ? '?' : '?'}", "{isLocked ? '✖' : '✅'}"]
    ]);
}

// 3. Metrics Page
const metricsFile = path.join(__dirname, 'src', 'app', 'metrics', 'page.tsx');
if (fs.existsSync(metricsFile)) {
    const lionAnim = "<img src=\"/marko-lion.png\" width=\"24\" height=\"24\" style={{ animation: 'pulse 2s infinite' }} />";
    replaceInFile(metricsFile, [
        ["{ id: 'impressions', name: 'Impressions', description: 'How often your ad is shown', value: totals.impressions, change: '', changeType: 'neutral', category: 'performance', icon: '??' }", `{ id: 'impressions', name: 'Impressions', description: 'How often your ad is shown', value: totals.impressions, change: '', changeType: 'neutral', category: 'performance', icon: ${lionAnim} }`],
        ["{ id: 'clicks', name: 'Clicks', description: 'When someone clicks your ad', value: totals.clicks, change: '', changeType: 'neutral', category: 'performance', icon: '???' }", `{ id: 'clicks', name: 'Clicks', description: 'When someone clicks your ad', value: totals.clicks, change: '', changeType: 'neutral', category: 'performance', icon: ${lionAnim} }`],
        ["{ id: 'cost', name: 'Cost (Spend)', description: 'The sum of your CPC and CPM costs', value: \\`$$\{totals.cost}\\`, change: '', changeType: 'neutral', category: 'performance', icon: '??' }", `{ id: 'cost', name: 'Cost (Spend)', description: 'The sum of your CPC and CPM costs', value: \`$$\{totals.cost}\`, change: '', changeType: 'neutral', category: 'performance', icon: ${lionAnim} }`],
        ["{ id: 'ctr', name: 'CTR', description: 'Click-Through Rate: Clicks divided by impressions', value: totals.ctr, change: '', changeType: 'neutral', category: 'performance', icon: '??' }", `{ id: 'ctr', name: 'CTR', description: 'Click-Through Rate: Clicks divided by impressions', value: totals.ctr, change: '', changeType: 'neutral', category: 'performance', icon: ${lionAnim} }`],
        ["{ id: 'cpc', name: 'Avg. CPC', description: 'Average amount paid for each click', value: \\`$$\{totals.cpc}\\`, change: '', changeType: 'neutral', category: 'performance', icon: '??' }", `{ id: 'cpc', name: 'Avg. CPC', description: 'Average amount paid for each click', value: \`$$\{totals.cpc}\`, change: '', changeType: 'neutral', category: 'performance', icon: ${lionAnim} }`],
        ["{ id: 'conversions', name: 'Conversions', description: 'Actions people take after interacting with an ad', value: totals.conversions, change: '', changeType: 'neutral', category: 'conversion', icon: '?' }", `{ id: 'conversions', name: 'Conversions', description: 'Actions people take after interacting with an ad', value: totals.conversions, change: '', changeType: 'neutral', category: 'conversion', icon: ${lionAnim} }`],
        ["{ id: 'conv-rate', name: 'Conversion Rate', description: 'Conversions divided by total interactions', value: convRate, change: '', changeType: 'neutral', category: 'conversion', icon: '??' }", `{ id: 'conv-rate', name: 'Conversion Rate', description: 'Conversions divided by total interactions', value: convRate, change: '', changeType: 'neutral', category: 'conversion', icon: ${lionAnim} }`],
        ["{ id: 'cost-per-conv', name: 'Cost / Conv. (CPA)', description: 'Total cost divided by conversions', value: cpa, change: '', changeType: 'neutral', category: 'conversion', icon: '??' }", `{ id: 'cost-per-conv', name: 'Cost / Conv. (CPA)', description: 'Total cost divided by conversions', value: cpa, change: '', changeType: 'neutral', category: 'conversion', icon: ${lionAnim} }`],
        ["{ id: 'conv-value', name: 'Conversion Value', description: 'The total value of all your conversions', value: \\`$$\{totals.revenue}\\`, change: '', changeType: 'neutral', category: 'conversion', icon: '??' }", `{ id: 'conv-value', name: 'Conversion Value', description: 'The total value of all your conversions', value: \`$$\{totals.revenue}\`, change: '', changeType: 'neutral', category: 'conversion', icon: ${lionAnim} }`],
        ["{ id: 'roas', name: 'Conv. Value / Cost (ROAS)', description: 'Return on ad spend', value: totals.roas.replace('x', ''), change: '', changeType: 'neutral', category: 'conversion', icon: '??' }", `{ id: 'roas', name: 'Conv. Value / Cost (ROAS)', description: 'Return on ad spend', value: totals.roas.replace('x', ''), change: '', changeType: 'neutral', category: 'conversion', icon: ${lionAnim} }`],
        ["{ id: 'search-is', name: 'Search Imp. Share', description: 'Impressions received divided by eligible impressions', value: 'N/A', change: '', changeType: 'neutral', category: 'competitive', icon: '??' }", `{ id: 'search-is', name: 'Search Imp. Share', description: 'Impressions received divided by eligible impressions', value: 'N/A', change: '', changeType: 'neutral', category: 'competitive', icon: ${lionAnim} }`],
        ["{ id: 'search-lost-budget', name: 'Search Lost IS (Budget)', description: 'Time ads weren\\'t shown due to insufficient budget', value: 'N/A', change: '', changeType: 'neutral', category: 'competitive', icon: '??' }", `{ id: 'search-lost-budget', name: 'Search Lost IS (Budget)', description: 'Time ads weren\\'t shown due to insufficient budget', value: 'N/A', change: '', changeType: 'neutral', category: 'competitive', icon: ${lionAnim} }`],
        ["<div style={{ fontSize: '24px' }}>??</div>", `<div style={{ marginBottom: '8px' }}>${lionAnim}</div>`],
        ["?? Login with Google Ads", "<img src=\"/marko-lion.png\" width=\"18\" height=\"18\" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px', animation: 'pulse 2s infinite' }} /> Login with Google Ads"]
    ]);
}

// 4. Overview Page
const overviewFile = path.join(__dirname, 'src', 'app', 'overview', 'page.tsx');
if (fs.existsSync(overviewFile)) {
    const lionAnim = "<img src=\"/marko-lion.png\" width=\"24\" height=\"24\" style={{ animation: 'pulse 2s infinite' }} />";
    const bigLionAnim = "<img src=\"/marko-lion.png\" width=\"64\" height=\"64\" style={{ animation: 'pulse 2s infinite' }} />";
    replaceInFile(overviewFile, [
        ["<div style={{ fontSize: '32px' }}>??</div>", `<div style={{ marginBottom: '16px' }}>${bigLionAnim}</div>`],
        ["<div style={{ fontSize: '24px' }}>??</div>", `<div style={{ marginBottom: '8px' }}>${lionAnim}</div>`],
        ["<div style={{ fontSize: '48px', marginBottom: '12px' }}>??</div>", `<div style={{ marginBottom: '16px' }}>${bigLionAnim}</div>`],
        ["?? Login with Google Ads", "<img src=\"/marko-lion.png\" width=\"18\" height=\"18\" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px', animation: 'pulse 2s infinite' }} /> Login with Google Ads"]
    ]);
}

// 5. Global replacement script for ??
function globalReplaceBrokenChars(dirPath) {
    const files = fs.readdirSync(dirPath);
    for (const file of files) {
        const fullPath = path.join(dirPath, file);
        if (fs.statSync(fullPath).isDirectory()) {
            globalReplaceBrokenChars(fullPath);
        } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            if (content.includes('?? 0/month Reports')) {
                content = content.replace('?? 0/month Reports', '📊 0/month Reports');
                fs.writeFileSync(fullPath, content, 'utf8');
                console.log('Fixed reports in', fullPath);
            }
        }
    }
}
globalReplaceBrokenChars(path.join(__dirname, 'src'));

