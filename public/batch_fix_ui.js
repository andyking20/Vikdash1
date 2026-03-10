const fs = require('fs');
const path = require('path');

const dir = 'C:\\Users\\anike\\.gemini\\antigravity\\scratch\\vikdash\\export_landing';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html'));

const oldBtnRegex = /class="inline-flex h-10 px-5 rounded-lg bg-vik-red hover:bg-[#ff4444] text-white text-sm font-semibold items-center justify-center shadow-[0_0_18px_rgba(255,42,42,0.30)] transition-all">/g;
const newBtn = 'class="inline-flex h-10 px-5 rounded-lg bg-vik-red hover:bg-[#ff4444] text-white text-sm font-semibold items-center justify-center shadow-[0_0_18px_rgba(255,42,42,0.30)] transition-all">';

const oldEmailRegex = /support@vikidash\.com/g;
const newEmail = 'support@vikdash.com';

files.forEach(file => {
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    let changed = false;

    if (content.includes('bg-vik-red') && (content.includes('Start') || content.includes('Get'))) {
        const newContent = content.replace(oldBtnRegex, newBtn);
        if (newContent !== content) {
            content = newContent;
            changed = true;
        }
    }

    if (content.includes(newEmail.replace('dash', 'idash'))) {
        content = content.replace(oldEmailRegex, newEmail);
        changed = true;
    }

    if (changed) {
        console.log(`Updating ${file}...`);
        fs.writeFileSync(filePath, content);
    }
});
