const fs = require('fs');
const path = require('path');

const NEW_FOOTER_BOTTOM = `<div class="pt-12 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-8">
                <div class="flex items-center gap-3">
                    <div class="w-12 h-12 flex items-center justify-center">
                        <video autoplay loop muted playsinline class="w-full h-full object-contain"
                            style="filter: brightness(1.5); pointer-events: none;">
                            <source src="vikdash-animated-logo.mp4" type="video/mp4">
                        </video>
                    </div>
                    <div>
                        <img src="vikdash-text.png" alt="VIKDASH" style="height: 20px; object-fit: contain;">
                        <div class="text-xs text-vik-sub">© 2026 VikDash. All rights reserved.</div>
                    </div>
                </div>
                <div class="flex items-center gap-4">
                    <a href="https://x.com/vikdash" target="_blank" rel="noopener noreferrer"
                        class="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-all group">
                        <iconify-icon icon="simple-icons:x"
                            class="text-[#9CA3AF] group-hover:text-white transition-colors"></iconify-icon>
                    </a>
                    <a href="https://www.linkedin.com/company/105771462" target="_blank" rel="noopener noreferrer"
                        class="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-[#0A66C2]/20 hover:border-[#0A66C2]/40 transition-all group">
                        <iconify-icon icon="lucide:linkedin"
                            class="text-[#9CA3AF] group-hover:text-[#0A66C2] transition-colors"></iconify-icon>
                    </a>
                    <a href="https://www.instagram.com/vikdash_/#/" target="_blank" rel="noopener noreferrer"
                        class="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-pink-500/10 hover:border-pink-500/20 transition-all group">
                        <iconify-icon icon="lucide:instagram"
                            class="text-[#9CA3AF] group-hover:text-pink-500 transition-colors"></iconify-icon>
                    </a>
                    <a href="https://www.youtube.com/channel/UCdADhbsLvqitqO7UEnM4QIQ" target="_blank"
                        rel="noopener noreferrer"
                        class="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-red-500/10 hover:border-red-500/20 transition-all group">
                        <iconify-icon icon="lucide:youtube"
                            class="text-[#9CA3AF] group-hover:text-red-500 transition-colors"></iconify-icon>
                    </a>
                    <a href="https://www.facebook.com/VikDash" target="_blank" rel="noopener noreferrer"
                        class="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-[#1877F2]/10 hover:border-[#1877F2]/20 transition-all group">
                        <iconify-icon icon="lucide:facebook"
                            class="text-[#9CA3AF] group-hover:text-[#1877F2] transition-colors"></iconify-icon>
                    </a>
                </div>
            </div>`;

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    const fp = path.join(dir, f);
    if (fs.statSync(fp).isDirectory()) walkDir(fp, callback);
    else if (fp.endsWith('.html')) callback(fp);
  });
}

let updated = 0;

walkDir('public', function(fp) {
  let content = fs.readFileSync(fp, 'utf8');
  let original = content;
  
  // Check if this file's footer already has animated video
  const lastFooterSection = content.substring(content.lastIndexOf('<footer') || 0);
  if (lastFooterSection.includes('vikdash-animated-logo')) {
    return; // Already has video in footer, skip
  }

  // Pattern 1: <div class="pt-12 border-t border-white/10 text-xs text-vik-sub text-center">© 2026 VikDash...</div>
  const p1 = /<div\s+class="pt-12 border-t border-white\/10 text-xs text-(?:vik-sub|\[#9CA3AF\]) text-center">[\s\S]*?<\/div>/;
  if (p1.test(content)) {
    content = content.replace(p1, NEW_FOOTER_BOTTOM);
  }

  // Pattern 2: <div class="pt-8 border-t border-white/5 text-center md:text-left flex..."> with copyright
  const p2 = /<div\s*\n?\s*class="pt-8 border-t border-white\/5 text-center md:text-left flex flex-col md:flex-row justify-between items-center gap-4">[\s\S]*?<\/div>\s*<\/div>/;
  if (p2.test(content)) {
    content = content.replace(p2, NEW_FOOTER_BOTTOM);
  }

  if (content !== original) {
    fs.writeFileSync(fp, content, 'utf8');
    console.log('FIXED: ' + path.relative('public', fp));
    updated++;
  }
});

console.log('\nTotal fixed: ' + updated);
