const fs = require('fs');
const path = require('path');

const kingDir = path.join('C:', 'Users', 'anike', '.gemini', 'antigravity', 'scratch', 'vikdash', 'public', 'king');

const files = fs.readdirSync(kingDir).filter(f => f.endsWith('.html'));
const internalFiles = new Set(files);

function fixLinks(content) {
    // 1. Fix both absolute-ish (/king/...) and relative links to .html files, stripping the extension
    content = content.replace(/href="(\/king\/|)([^"]+\.html)(#[^"]*)?"/g, (match, prefix, href, hash) => {
        const fragment = hash || '';
        const filename = href.split('/').pop();

        if (internalFiles.has(filename)) {
            if (filename === 'index.html') {
                return `href="/king${fragment}"`;
            }
            const cleanName = filename.replace(/\.html$/, '');
            return `href="/king/${cleanName}${fragment}"`;
        }
        return match;
    });

    // 2. Fix style.css and script.js (ensure absolute path)
    content = content.replace(/href="(\/king\/|)style\.css"/g, 'href="/king/style.css"');
    content = content.replace(/src="(\/king\/|)script\.js"/g, 'src="/king/script.js"');

    // 3. Main site redirects
    const redirects = {
        'privacy-policy': '/privacy-policy',
        'terms-of-service': '/terms-of-service',
        'refund-policy': '/refund-policy',
        'cancellation-policy': '/cancellation-policy',
        'contact-us': '/contact-us',
        'login': '/login'
    };

    Object.keys(redirects).forEach(key => {
        const regex = new RegExp(`href="https://www\\.vikdash\\.com/${key}"`, 'g');
        content = content.replace(regex, `href="${redirects[key]}"`);
    });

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
