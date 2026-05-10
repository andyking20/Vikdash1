const fs = require('fs');
const path = require('path');

// The correct HEADER logo HTML (V logo + VIKDASH gradient wordmark)
const NEW_HEADER_LOGO = `<a href="/" class="flex items-center gap-2 group">
                <img src="v-logo-new.png" alt="VikDash" class="w-10 h-10 object-contain" style="border-radius:8px;">
                <img src="vikdash-text.png" alt="VIKDASH" style="height: 24px; object-fit: contain;">
            </a>`;

// The correct FOOTER logo HTML (animated V video + VIKDASH gradient wordmark)
const NEW_FOOTER_LOGO = `<div class="flex items-center gap-3">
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
  let changes = [];

  // ===== FIX HEADER LOGO =====
  // Pattern: <a href="index.html" or href="/" with old logo inside
  // Match the full <a> tag containing the logo

  // Type 1: Complex header with supabase URL or vikdash_logo.png
  content = content.replace(
    /<a\s+href="(?:index\.html|\/)"[^>]*class="flex items-center gap-[^"]*"[^>]*>[\s\S]*?<\/a>/g,
    function(match) {
      // Only replace logo links, not nav links
      if (match.includes('logo') || match.includes('VikDash') || match.includes('vikdash') || match.includes('supabase')) {
        if (match.includes('v-logo-new.png') && match.includes('vikdash-text.png')) {
          return match; // already correct
        }
        changes.push('HEADER');
        return NEW_HEADER_LOGO;
      }
      return match;
    }
  );

  // ===== FIX FOOTER LOGO AREA =====
  // The footer bottom bar starts after "pt-12 border-t border-white/10"
  // and contains <div class="flex items-center gap-3"> with logo + copyright

  // Replace the footer logo div
  content = content.replace(
    /<div class="flex items-center gap-3">\s*(?:<div class="w-12[^>]*>[\s\S]*?<\/video>\s*<\/div>\s*<\/div>|<img[^>]*(?:supabase|logo|vikdash)[^>]*>)\s*<div>\s*(?:<img[^>]*>|<span[^>]*>[^<]*<\/span>|<div[^>]*>[^<]*<\/div>)\s*<div class="text-xs[^>]*>.*?<\/div>\s*<\/div>\s*<\/div>/g,
    function(match) {
      // Check if it's already using the new pattern correctly
      if (match.includes('vikdash-animated-logo') && match.includes('vikdash-text.png') && !match.includes('supabase')) {
        return match; // already correct
      }
      changes.push('FOOTER');
      return NEW_FOOTER_LOGO;
    }
  );

  // Alternative footer pattern: just the img + text without video
  content = content.replace(
    /<div class="flex items-center gap-3">\s*<img[^>]*(?:supabase|logo)[^>]*>\s*<div>\s*<img src="vikdash-text\.png"[^>]*>\s*<div class="text-xs[^>]*>.*?<\/div>\s*<\/div>\s*<\/div>/g,
    function(match) {
      changes.push('FOOTER-alt');
      return NEW_FOOTER_LOGO;
    }
  );

  // ===== GENERIC CLEANUP =====
  // Replace any remaining supabase logo URLs with v-logo-new.png
  const supabaseLogoUrl = 'https://vgbujcuwptvheqijyjbe.supabase.co/storage/v1/object/public/hmac-uploads/uploads/78204236-24c1-4c2b-81d2-ac1746985942/1772977076675-21644f18/vikdash_logo_black_bg_1772888763415.png';
  if (content.includes(supabaseLogoUrl)) {
    content = content.split(supabaseLogoUrl).join('v-logo-new.png');
    changes.push('SUPABASE-URL');
  }

  // Replace vikdash_logo.png with v-logo-new.png
  if (content.includes('vikdash_logo.png')) {
    content = content.split('vikdash_logo.png').join('v-logo-new.png');
    changes.push('vikdash_logo');
  }

  // Replace any <span> "VikDash" or "VikDash<br>Marketing intelligence" in logo contexts
  // (These are in header logo areas - replace with img tag)
  content = content.replace(
    /<div class="leading-tight text-left">\s*<div class="text-xl font-semibold tracking-tight">VikDash<\/div>\s*<div class="text-\[11px\] text-\[#9CA3AF\]">Marketing intelligence<\/div>\s*<\/div>/g,
    function(match) {
      changes.push('VikDash-text-to-img');
      return '<img src="vikdash-text.png" alt="VIKDASH" style="height: 24px; object-fit: contain;">';
    }
  );

  // Replace <span>VikDash</span> in footer contexts  
  content = content.replace(
    /<span class="text-lg font-bold tracking-tight">VikDash<\/span>/g,
    function(match) {
      changes.push('footer-span');
      return '<img src="vikdash-text.png" alt="VIKDASH" style="height: 20px; object-fit: contain;">';
    }
  );

  if (content !== original) {
    fs.writeFileSync(fp, content, 'utf8');
    console.log('UPDATED: ' + path.relative('public', fp) + ' [' + changes.join(', ') + ']');
    updated++;
  } else {
    console.log('OK: ' + path.relative('public', fp));
  }
});

console.log('\nTotal files updated: ' + updated);
