const fs = require('fs');
const path = require('path');

const projectRoot = 'C:\\Users\\anike\\.gemini\antigravity\\scratch\\vikdash';
const dirs = [
    { path: path.join(projectRoot, 'public', 'king'), isExportLanding: false, logoSrc: '/vikdash-animated-logo.mp4' },
    { path: path.join(projectRoot, 'export_landing'), isExportLanding: true, logoSrc: 'vikdash-animated-logo.mp4' }
];

function getTemplate(isExportLanding, hrefBase, logoSrc) {
    return {
        header: `<a href="${hrefBase}" class="flex items-center gap-2 group">
                <video src="${logoSrc}" autoplay loop muted playsinline class="w-20 h-20 object-contain mix-blend-screen -ml-4" style="filter: brightness(1.2); pointer-events: none; border-radius: 0;"></video>
                <div class="leading-tight text-left">
                    <div class="text-xl font-semibold tracking-tight" data-gs-id="brand_name">VikDash</div>
                    <div class="text-[11px] text-[#9CA3AF]" data-gs-id="brand_tagline">Marketing intelligence</div>
                </div>
            </a>`,
        headerStatic: `<a href="${hrefBase}" class="flex items-center gap-2 group">
                <video src="${logoSrc}" autoplay loop muted playsinline class="w-18 h-18 object-contain mix-blend-screen -ml-3" style="filter: brightness(1.2); pointer-events: none; border-radius: 0;"></video>
                <div class="font-semibold text-xl">VikDash</div>
            </a>`,
        footerBranding: `<div class="flex items-center gap-3">
                        <video src="${logoSrc}" autoplay loop muted playsinline class="w-12 h-12 object-contain mix-blend-screen" style="filter: brightness(1.2); pointer-events: none; border-radius: 0;"></video>
                        <div>
                            <div class="font-semibold text-white">VikDash</div>
                            <div class="text-xs text-vik-sub">© 2026 VikDash. All rights reserved.</div>
                        </div>
                    </div>`
    };
}

function processFile(filePath, isExportLanding, logoSrc) {
    let content = fs.readFileSync(filePath, 'utf-8');

    const hrefBaseMatch = content.match(/<a href="(\/king|\/|index\.html)"/);
    const hrefBase = hrefBaseMatch ? hrefBaseMatch[1] : (isExportLanding ? '/' : '/king');

    const t = getTemplate(isExportLanding, hrefBase, logoSrc);

    // Header replacement
    const headerMatch = content.match(/<header[\s\S]*?<\/header>/);
    if (headerMatch) {
        let header = headerMatch[0];
        const brandingRegex = /<a href="(\/king|\/|index\.html)" class="flex items-center gap-[0-9][^>]*">[\s\S]*?<\/a>/;
        if (header.includes('data-gs-id="brand_name"')) {
            header = header.replace(brandingRegex, t.header);
        } else {
            header = header.replace(brandingRegex, t.headerStatic);
        }
        content = content.replace(headerMatch[0], header);
    }

    // Footer replacement
    const footerMatch = content.match(/<footer[\s\S]*?<\/footer>/);
    if (footerMatch) {
        let footer = footerMatch[0];
        // Target the area with copyright and logo
        const footerBrandingPattern = /<div class="flex items-center gap-3">[\s\S]*?<div>[\s\n]*<div class="font-semibold text-white">VikDash<\/div>[\s\S]*?<\/div>[\s\n]*<\/div>/;

        if (footer.match(footerBrandingPattern)) {
            footer = footer.replace(footerBrandingPattern, t.footerBranding);
        } else {
            const centeredPattern = /<div class="pt-12 border-t border-white\/10 text-xs text-\[#9CA3AF\] text-center">© 2026 VikDash\. All rights\s*reserved\.<\/div>/;
            if (footer.match(centeredPattern)) {
                footer = footer.replace(centeredPattern, `
                <div class="pt-12 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-8">
                    ${t.footerBranding}
                </div>`);
            }
        }
        content = content.replace(footerMatch[0], footer);
    }

    fs.writeFileSync(filePath, content, 'utf-8');
}

dirs.forEach(d => {
    if (!fs.existsSync(d.path)) return;
    const files = fs.readdirSync(d.path).filter(f => f.endsWith('.html'));
    files.forEach(f => processFile(path.join(d.path, f), d.isExportLanding, d.logoSrc));
});

console.log('Update complete.');
