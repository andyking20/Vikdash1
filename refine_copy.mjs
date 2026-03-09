import fs from 'fs';

const filePath = 'fetched-design-utf8.txt';
let content = fs.readFileSync(filePath, 'utf8');

const replacements = [
    // Remove the other privacy text since user didn't want the encryption/data training sentences
    ['Personalized agent • Not trained on your data • Encrypted workspace context', 'Intelligent AI Agent • Context-Aware Insights • Secure & Private'],

    // Refine Meta Description
    ['content="The marketing intelligence platform for the AI era. Analyze social performance, generate reports, and collaborate with your team — powered by Marco AI."', 'content="The ultimate AI marketing intelligence platform. Unify your analytics, track real-time social performance, and generate automated reports with VikDash."'],

    // Refine Hero Title
    ['The Marketing<br>\n              <span class="text-gradient"', 'The Ultimate AI Marketing<br>\n              <span class="text-gradient"'],
    ['for the AI Era', 'Platform'],

    // Refine Hero Subtitle
    ['Analyze campaigns, track social performance, generate reports, and collaborate with your team — powered by Marco AI. Bring every platform into one live dashboard.', 'Analyze marketing campaigns, track real-time social performance, and generate automated intelligence reports. Unify your entire digital footprint into one powerful, interactive dashboard.'],

    // Experience Section
    ['Experience VikDash in Action', 'Experience Next-Generation Marketing Analytics'],
    ['Four powerful tools, one unified platform — built as interactive UI, not screenshots.', 'Discover the power of our interactive platform. No static mockups—experience real-time insights instantly.'],

    // Analyzer Tool Section
    ['Analyze Any Social Profile', 'Deep-Dive Social Analytics'],
    ['Enter any username to get instant public metrics, engagement analysis, and growth trends.', 'Instantly analyze public metrics, uncover audience engagement trends, and track competitor growth with precision.'],

    // Chat Section
    ['Ask Marco AI Anything', 'Unlock Insights with Marco AI'],
    ['Get marketing insights instantly. Try 5 free questions in this demo.', 'Supercharge your strategy with on-demand marketing insights. Start exploring instantly.'],

    // Reports
    ['Generate Investor-Ready Reports', 'Automated Executive Reports'],
    ['Automatically create beautiful analytics reports powered by Marco AI.', 'Instantly generate beautiful, investor-ready analytics and campaign performance reports.'],

    // Collaboration
    ['Collaborate With Your Team', 'Seamless Team Collaboration'],
    ['Create secure workspaces for real-time team collaboration with Marco AI.', 'Empower your marketing team with secure, real-time shared workspaces and continuous AI-driven insights.']
];

for (const [oldText, newText] of replacements) {
    content = content.replace(oldText, newText);
}

// Ensure the local dev output is updated for preview
fs.writeFileSync('superdesign-local/index.html', content, 'utf8');

console.log('Successfully polished grammar and SEO copy.');
