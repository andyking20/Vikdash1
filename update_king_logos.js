const fs = require('fs');
const path = require('path');

const projectRoot = 'C:\\Users\\anike\\.gemini\antigravity\\scratch\\vikdash';
const kingDir = path.join(projectRoot, 'public', 'king');

const logoReplacements = [
    {
        // Header brand for index
        pattern: /<a href="\/" class="flex items-center gap-3 group">[\s\S]*?<div class="leading-tight text-left">[\s\S]*?<\/a>/g,
        replacement: `<a href="/" class="flex items-center gap-2 group">
                <video src="/vikdash-animated-logo.mp4" autoplay loop muted playsinline class="w-20 h-20 object-contain mix-blend-screen -ml-4" style="filter: brightness(1.2); pointer-events: none; border-radius: 0;"></video>
                <div class="leading-tight text-left">
                    <div class="text-xl font-semibold tracking-tight" data-gs-id="brand_name">VikDash</div>
                    <div class="text-[11px] text-[#9CA3AF]" data-gs-id="brand_tagline">Marketing intelligence</div>
                </div>
            </a>`
    },
    {
        // Header brand for subpages
        pattern: /<a href="\/king" class="flex items-center gap-3">[\s\S]*?<div class="font-semibold text-xl">VikDash<\/div>[\s\n]*<\/a>/g,
        replacement: `<a href="/king" class="flex items-center gap-2 group">
                <video src="/vikdash-animated-logo.mp4" autoplay loop muted playsinline class="w-20 h-20 object-contain mix-blend-screen -ml-4" style="filter: brightness(1.2); pointer-events: none; border-radius: 0;"></video>
                <div class="font-semibold text-xl">VikDash</div>
            </a>`
    },
    {
        // Another header brand pattern (pricing style)
        pattern: /<a href="\/king" class="flex items-center gap-3 mb-6">[\s\S]*?<span class="text-xl font-bold tracking-tight">VikDash<\/span>[\s\n]*<\/a>/g,
        replacement: `<a href="/king" class="flex items-center gap-2 group mb-6">
                <video src="/vikdash-animated-logo.mp4" autoplay loop muted playsinline class="w-20 h-20 object-contain mix-blend-screen -ml-4" style="filter: brightness(1.2); pointer-events: none; border-radius: 0;"></video>
                <div class="font-bold text-xl tracking-tight">VikDash</div>
            </a>`
    },
    {
        // Footer bottom bar replacement (centered style)
        pattern: /<div class="pt-12 border-t border-white\/10 text-xs text-\[#9CA3AF\] text-center">© 2026 VikDash\. All rights\s*reserved\.<\/div>/g,
        replacement: `<div class="pt-12 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-8">
                <div class="flex items-center gap-3">
                    <video src="/vikdash-animated-logo.mp4" autoplay loop muted playsinline class="w-12 h-12 object-contain mix-blend-screen" style="filter: brightness(1.2); pointer-events: none; border-radius: 0;"></video>
                    <div>
                        <div class="font-semibold text-white">VikDash</div>
                        <div class="text-xs text-vik-sub">© 2026 VikDash. All rights reserved.</div>
                    </div>
                </div>
            </div>`
    },
    {
        // Pricing footer bottom fix
        pattern: /<div class="text-xs text-vik-sub">© 2026 VikDash\. All rights reserved\.<\/div>/g,
        replacement: `<div class="flex items-center gap-3">
                    <video src="/vikdash-animated-logo.mp4" autoplay loop muted playsinline class="w-12 h-12 object-contain mix-blend-screen" style="filter: brightness(1.2); pointer-events: none; border-radius: 0;"></video>
                    <div>
                        <div class="font-semibold text-white">VikDash</div>
                        <div class="text-xs text-vik-sub">© 2026 VikDash. All rights reserved.</div>
                    </div>
                </div>`
    }
];

function processFile(f) {
    let content = fs.readFileSync(path.join(kingDir, f), 'utf-8');
    let original = content;
    logoReplacements.forEach(r => {
        content = content.replace(r.pattern, r.replacement);
    });
    if (content !== original) {
        fs.writeFileSync(path.join(kingDir, f), content, 'utf-8');
    }
}

const files = fs.readdirSync(kingDir).filter(f => f.endsWith('.html'));
files.forEach(processFile);

console.log('Update complete.');
