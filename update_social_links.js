const fs = require('fs');
const path = require('path');

const directories = [
    'C:/Users/anike/.gemini/antigravity/scratch/vikdash/export_landing',
    'C:/Users/anike/.gemini/antigravity/scratch/vikdash/public'
];

const replacements = {
    'simple-icons:x': 'https://x.com/AndycryptoCEO',
    'lucide:linkedin': 'https://www.linkedin.com/company/105771462',
    'lucide:instagram': 'https://www.instagram.com/vikdash_/#/',
    'lucide:youtube': 'https://www.youtube.com/channel/UCdADhbsLvqitqO7UEnM4QIQ',
    'lucide:facebook': 'https://www.facebook.com/VikDash'
};

directories.forEach(dir => {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.html'));

    files.forEach(file => {
        const filePath = path.join(dir, file);
        let content = fs.readFileSync(filePath, 'utf8');
        let originalContent = content;

        for (const [icon, url] of Object.entries(replacements)) {
            // Regex match <a ... href="..." ...> ... <iconify-icon icon="ICON"
            const regex = new RegExp(`(<a\\s+[^>]*?href=")([^"]*)("[^>]*?>\\s*<iconify-icon\\s+icon="${icon}")`, 'gi');

            content = content.replace(regex, (match, p1, p2, p3) => {
                let newTag = p1 + url + p3;
                if (!newTag.includes('target="_blank"')) {
                    newTag = newTag.replace(url + '"', url + '" target="_blank" rel="noopener noreferrer"');
                }
                return newTag;
            });
        }

        if (content !== originalContent) {
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`Updated social links in ${filePath}`);
        }
    });
});
console.log('Done mapping social links.');
