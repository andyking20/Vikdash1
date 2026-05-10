const fs = require('fs');
const path = require('path');

// Pages that need footer logo added
const filesToFix = [
  'automated-reports.html', 'public-analyzer.html', 'workspaces.html',
  'documentation.html', 'api-docs.html', 'help-center.html',
  'compliance.html', 'blog.html', 'reports.html',
  'cookie-policy.html', 'terms.html', 'privacy-policy.html',
  'pricing.html'
];

// The correct footer bottom bar with logo + copyright + social links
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

let updated = 0;

filesToFix.forEach(f => {
  const fp = path.join('public', f);
  if (!fs.existsSync(fp)) { console.log('SKIP: ' + f); return; }
  
  let content = fs.readFileSync(fp, 'utf8');
  let original = content;
  
  // Find the footer bottom bar section and replace it entirely
  // Pattern variations:
  
  // 1. Simple copyright only:
  // <div class="pt-12 border-t border-white/10 flex items-center justify-between">
  //   <div class="text-xs text-vik-sub">© 2026 VikDash...</div>
  // </div>
  content = content.replace(
    /<div\s+class="pt-12 border-t border-white\/10 flex[^"]*">\s*\n?\s*<div class="text-xs text-vik-sub">.*?<\/div>\s*\n?\s*<\/div>/gs,
    NEW_FOOTER_BOTTOM
  );
  
  // 2. With flex-col md:flex-row but just copyright:
  content = content.replace(
    /<div\s+class="pt-12 border-t border-white\/10 flex flex-col md:flex-row items-center justify-between gap-8">\s*\n?\s*<div class="text-xs text-vik-sub">.*?<\/div>\s*\n?\s*<\/div>/gs,
    NEW_FOOTER_BOTTOM
  );

  // 3. Pricing has a different pattern with old supabase logo
  // Replace any remaining pt-12 section that doesn't have the video yet
  if (content.includes('pt-12 border-t') && !content.substring(content.lastIndexOf('pt-12 border-t')).includes('vikdash-animated-logo')) {
    // Find the pt-12 section and replace everything up to </footer>
    const footerIdx = content.lastIndexOf('pt-12 border-t');
    const footerEndIdx = content.indexOf('</div>\n', footerIdx);
    if (footerEndIdx > footerIdx) {
      // Find the closing </div> pairs for the footer bottom
      const afterPt12 = content.substring(footerIdx);
      
      // Find the end of this section - it ends before </div>\n        </div>\n    </footer>
      const closingMatch = afterPt12.match(/[\s\S]*?<\/div>\s*\n\s*<\/div>\s*\n\s*<\/footer>/);
      if (closingMatch) {
        const sectionToReplace = closingMatch[0];
        const replacement = NEW_FOOTER_BOTTOM + '\n        </div>\n    </footer>';
        content = content.substring(0, footerIdx) + replacement + content.substring(footerIdx + sectionToReplace.length);
      }
    }
  }
  
  if (content !== original) {
    fs.writeFileSync(fp, content, 'utf8');
    console.log('FIXED FOOTER: ' + f);
    updated++;
  } else {
    console.log('NO CHANGE: ' + f);
  }
});

console.log('\nTotal fixed: ' + updated);
