const fs = require('fs');
const path = require('path');

const kingDir = path.join('C:', 'Users', 'anike', '.gemini', 'antigravity', 'scratch', 'vikdash', 'public', 'king');

const files = fs.readdirSync(kingDir).filter(f => f.endsWith('.html'));
const internalFiles = new Set(files);

function fixLinks(content) {
    // 1. Fix relative links to .html files (including those with fragments like features.html#section)
    content = content.replace(/href="([^"]+\.html)(#[^"]*)?"/g, (match, href, hash) => {
        const fragment = hash || '';
        if (!href.startsWith('http') && !href.startsWith('/') && internalFiles.has(href)) {
            return `href="/king/${href}${fragment}"`;
        }
        return match;
    });

    // 2. Also handle cases where index.html was omitted or just #fragment was used
    // If it's features.html without href prefix
    // (The previous regex should catch most, but let's be thorough)

    // 3. Fix style.css and script.js if relative
    content = content.replace(/href="style\.css"/g, 'href="/king/style.css"');
    content = content.replace(/src="script\.js"/g, 'src="/king/script.js"');

    // 4. Fix absolute links to main site routes
    content = content.replace(/href="https:\/\/www\.vikdash\.com\/privacy-policy"/g, 'href="/privacy-policy"');
    content = content.replace(/href="https:\/\/www\.vikdash\.com\/terms-of-service"/g, 'href="/terms-of-service"');
    content = content.replace(/href="https:\/\/www\.vikdash\.com\/refund-policy"/g, 'href="/refund-policy"');
    content = content.replace(/href="https:\/\/www\.vikdash\.com\/cancellation-policy"/g, 'href="/cancellation-policy"');
    content = content.replace(/href="https:\/\/www\.vikdash\.com\/contact-us"/g, 'href="/contact-us"');
    content = content.replace(/href="https:\/\/www\.vikdash\.com\/login"/g, 'href="/login"');

    return content;
}

files.forEach(filename => {
    const filePath = path.join(kingDir, filename);
    const content = fs.readFileSync(filePath, 'utf-8');
    const newContent = fixLinks(content);

    if (newContent !== content) {
        console.log(`Updating ${filename}...`);
        fs.writeFileSync(filePath, newContent, 'utf-8');
    }
});

console.log('Done.');
