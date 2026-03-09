const fs = require('fs');
const path = require('path');

const dir = 'C:\\Users\\anike\\.gemini\\antigravity\\scratch\\vikdash\\export_landing';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') || f.endsWith('.js'));

const loginLive = 'https://www.vikdash.com/login';

files.forEach(file => {
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    let changed = false;

    // 1. All "Start Free" text links/buttons -> Red/Glowing
    // Target the class I applied previously or similar variants
    const startFreeRegex = /class="inline-flex h-10 px-5 rounded-lg (?:bg-\[#111\]|bg-vik-red)[^"]*"/g;
    const newStartFreeClass = 'class="inline-flex h-10 px-5 rounded-lg bg-vik-red hover:bg-[#ff4444] text-white text-sm font-semibold items-center justify-center shadow-[0_0_18px_rgba(255,42,42,0.30)] transition-all"';

    if (content.match(startFreeRegex)) {
        content = content.replace(startFreeRegex, newStartFreeClass);
        changed = true;
    }

    // 2. All Login links -> Live URL
    const lnkRegex = /href="(?:login|\/login|index\.html#login)"/g;
    if (content.match(lnkRegex)) {
        content = content.replace(lnkRegex, `href="${loginLive}"`);
        changed = true;
    }

    // 3. Pricing Toggle Alignment (Vertical Centering) in pricing.html
    if (file === 'pricing.html') {
        const oldToggle = 'class="relative w-14 h-7 rounded-full bg-white/10 p-1 transition-all flex items-center"';
        const newToggle = 'class="relative w-14 h-8 rounded-full bg-white/5 border border-white/10 transition-all flex items-center px-1"';
        if (content.includes(oldToggle)) {
            content = content.replace(oldToggle, newToggle);
            changed = true;
        }

        // Ensure circle is w-6 h-6 in a h-8 container with px-1
        // (8 - 6) / 2 = 1px top/bottom if we use center. But Tailwind h-8 p-1 is 32px height, 4px padding -> 24px inner.
        // If circle is w-6 (24px) it fits perfectly vertically.
        const oldCircle = 'id="toggle-circle" class="w-5 h-5 rounded-full bg-vik-red transition-all translate-x-0"';
        const newCircle = 'id="toggle-circle" class="w-6 h-6 rounded-full bg-vik-red transition-all translate-x-0 shadow-[0_0_10px_rgba(255,42,42,0.5)]"';
        if (content.includes(oldCircle)) {
            content = content.replace(oldCircle, newCircle);
            changed = true;
        }

        // Fix JS logic for translate distance (w-14 is 56px, circle is 24px. 56 - 24 - 4padding*2? No, px-1 is 4px. 56 - 24 - 4*2 = 24. So translate-x-6)
        content = content.replace(/toggleCircle\.classList\.toggle\('translate-x-7'\)/g, "toggleCircle.classList.toggle('translate-x-6')");

        // Fix Redirect logic to use app.vikdash.com/subscription
        content = content.replace(/'\/dashboard\/subscription'/g, "'https://app.vikdash.com/subscription'");
    }

    if (changed) {
        console.log(`Finalizing UI in ${file}...`);
        fs.writeFileSync(filePath, content);
    }
});
