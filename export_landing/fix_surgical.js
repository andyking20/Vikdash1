const fs = require('fs');

// 1. Fix index.html hero button
const indexPath = 'C:\\Users\\anike\\.gemini\\antigravity\\scratch\\vikdash\\export_landing\\index.html';
let indexContent = fs.readFileSync(indexPath, 'utf8');
const oldHeroBtn = `                    <a href="https://www.vikdash.com/login"
                        class="h-14 px-8 rounded-xl bg-[#111] hover:bg-[#1a1a1a] text-white text-base font-semibold inline-flex items-center justify-center gap-2 border border-white/5 transition-all"
                        data-gs-id="hero_cta_primary">
                        Start Free Analysis
                        <iconify-icon icon="lucide:arrow-right"></iconify-icon>
                    </a>`;
const newHeroBtn = `                    <a href="https://www.vikdash.com/login"
                        class="h-14 px-8 rounded-xl bg-vik-red hover:bg-[#ff4444] text-white text-base font-semibold inline-flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,42,42,0.4)] border-b-4 border-[#cc0000] active:border-b-0 active:translate-y-[2px] transition-all"
                        data-gs-id="hero_cta_primary">
                        Start Free Analysis
                        <iconify-icon icon="lucide:arrow-right"></iconify-icon>
                    </a>`;

if (indexContent.includes(oldHeroBtn)) {
    indexContent = indexContent.replace(oldHeroBtn, newHeroBtn);
    console.log('Fixed index.html hero button');
} else {
    // Try a more robust search
    const partialOld = 'bg-[#111] hover:bg-[#1a1a1a] text-white text-base font-semibold inline-flex items-center justify-center gap-2 border border-white/5 transition-all"';
    if (indexContent.includes(partialOld)) {
        indexContent = indexContent.replace(partialOld, 'bg-vik-red hover:bg-[#ff4444] text-white text-base font-semibold inline-flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,42,42,0.4)] border-b-4 border-[#cc0000] active:border-b-0 active:translate-y-[2px] transition-all"');
        console.log('Fixed index.html hero button via partial match');
    }
}
fs.writeFileSync(indexPath, indexContent);

// 2. Fix style.css adaptability
const cssPath = 'C:\\Users\\anike\\.gemini\\antigravity\\scratch\\vikdash\\export_landing\\style.css';
let cssContent = fs.readFileSync(cssPath, 'utf8');
if (!cssContent.includes('ADAPTABILITY: Typography Scaling')) {
    cssContent += `
/* ADAPTABILITY: Typography Scaling */
@media (min-width: 1440px) {
    html { font-size: 18px; }
}
@media (min-width: 1920px) {
    html { font-size: 20px; }
    .max-w-7xl { max-width: 1600px; }
}
@media (min-width: 2560px) {
    html { font-size: 24px; }
    .max-w-7xl { max-width: 2000px; }
}
`;
    fs.writeFileSync(cssPath, cssContent);
    console.log('Fixed style.css adaptability');
}
