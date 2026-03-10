const fs = require('fs');
const path = require('path');

const dir = 'C:/Users/anike/.gemini/antigravity/scratch/vikdash/export_landing';

const mapping = {
    'features.html': 'https://vikdash.com/features',
    'marko-ai.html': 'https://vikdash.com/marko-ai',
    'pricing.html': 'https://vikdash.com/pricing',
    'about.html': 'https://vikdash.com/about',
    'blog.html': 'https://vikdash.com/blog',
    'public-analyzer.html': 'https://vikdash.com/public-analyzer',
    'reports.html': 'https://vikdash.com/reports',
    'workspaces.html': 'https://vikdash.com/workspaces',
    'pricing.html': 'https://vikdash.com/pricing',
    'documentation.html': 'https://vikdash.com/documentation',
    'api-docs.html': 'https://vikdash.com/api-docs',
    'help-center.html': 'https://vikdash.com/help-center',
    'compliance.html': 'https://vikdash.com/compliance',
    'privacy-policy.html': 'https://vikdash.com/privacy-policy',
    'cookie-policy.html': 'https://vikdash.com/cookie-policy',
    'terms.html': 'https://vikdash.com/terms'
};

if (fs.existsSync(dir)) {
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.html'));

    files.forEach(file => {
        const filePath = path.join(dir, file);
        let content = fs.readFileSync(filePath, 'utf8');
        let originalContent = content;

        for (const [localPage, liveUrl] of Object.entries(mapping)) {
            // Replace <a href="page.html"> or <a href="./page.html">
            const regex1 = new RegExp(`href="\\/?${localPage}"`, 'g');
            content = content.replace(regex1, `href="${liveUrl}"`);

            // Also replace cases where we had king/
            const regex2 = new RegExp(`href="\\/?king\\/${localPage}"`, 'g');
            content = content.replace(regex2, `href="${liveUrl}"`);
        }

        if (content !== originalContent) {
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`Updated links in ${file}`);
        }
    });
    console.log('Finished updating internal links to point to live domains.');
}
