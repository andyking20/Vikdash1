const fs = require('fs');
const path = require('path');

const dir = 'C:\\Users\\anike\\.gemini\\antigravity\\scratch\\vikdash\\export_landing';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') || f.endsWith('.js') || f.endsWith('.csv'));

const oldName = /Marko/g;
const newName = 'Marko';

const oldLoginUrl = /href="\/?login"/g;
const newLoginUrl = 'href="https://www.vikdash.com/login"';

const oldStartFreeBtn = /class="inline-flex h-10 px-5 rounded-lg bg-\[#111\] hover:bg-\[#1a1a1a\] text-white text-sm font-semibold items-center justify-center border border-white\/5 transition-all"/g;
const newStartFreeBtn = 'class="inline-flex h-10 px-5 rounded-lg bg-vik-red hover:bg-[#ff4444] text-white text-sm font-semibold items-center justify-center shadow-[0_0_18px_rgba(255,42,42,0.30)] transition-all"';

files.forEach(file => {
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    let changed = false;

    // 1. Rename Marko to Marko
    if (oldName.test(content)) {
        content = content.replace(oldName, newName);
        changed = true;
    }

    // 2. Update Login Redirects to Live URLs
    if (oldLoginUrl.test(content)) {
        content = content.replace(oldLoginUrl, newLoginUrl);
        changed = true;
    }

    // 3. Restyle Start Free buttons to Red/Glowing
    // This targets the specific class I applied in the previous step
    if (oldStartFreeBtn.test(content)) {
        content = content.replace(oldStartFreeBtn, newStartFreeBtn);
        changed = true;
    }

    if (changed) {
        console.log(`Updating ${file}...`);
        fs.writeFileSync(filePath, content);
    }
});
