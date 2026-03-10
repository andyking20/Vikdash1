const fs = require('fs');
const path = require('path');

const dir = 'C:\\Users\\anike\\.gemini\antigravity\\scratch\\vikdash\\export_landing';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html'));

const loginLive = 'https://www.vikdash.com/login';
const loginRegex = /href="\/login"/g;

files.forEach(file => {
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    let changed = false;

    // Ensure all login links are live
    if (content.includes('href="https://www.vikdash.com/login"')) {
        content = content.replace(loginRegex, `href="${loginLive}"`);
        changed = true;
    }

    if (changed) {
        console.log(`Updating links in ${file}...`);
        fs.writeFileSync(filePath, content);
    }
});
