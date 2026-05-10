const fs = require('fs');
const path = require('path');

// New header logo HTML: animated V video + VIKDASH gradient wordmark
const NEW_HEADER_LOGO = `<a href="/" class="flex items-center gap-2 group">
                <div class="w-10 h-10 flex items-center justify-center" style="border-radius:8px; overflow:hidden;">
                    <video autoplay loop muted playsinline class="w-full h-full object-contain"
                        style="pointer-events: none;">
                        <source src="vikdash-animated-logo-new.mp4" type="video/mp4">
                    </video>
                </div>
                <img src="vikdash-text.png" alt="VIKDASH" style="height: 24px; object-fit: contain;">
            </a>`;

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
  
  // Replace header logo that currently has static v-logo-new.png
  // Pattern: <a href="/" class="flex items-center gap-2 group">
  //   <img src="v-logo-new.png" ... >
  //   <img src="vikdash-text.png" ... >
  // </a>
  content = content.replace(
    /<a\s+href="\/"\s+class="flex items-center gap-2 group">\s*\n?\s*<img src="v-logo-new\.png"[^>]*>\s*\n?\s*<img src="vikdash-text\.png"[^>]*>\s*\n?\s*<\/a>/g,
    NEW_HEADER_LOGO
  );
  
  // Also replace header patterns with gap-3 (some pages use gap-3)
  content = content.replace(
    /<a\s+href="\/"\s+class="flex items-center gap-3 group">\s*\n?\s*<img src="v-logo-new\.png"[^>]*>\s*\n?\s*<img src="vikdash-text\.png"[^>]*>\s*\n?\s*<\/a>/g,
    NEW_HEADER_LOGO
  );

  // Replace href="index.html" variants too
  content = content.replace(
    /<a\s+href="index\.html"\s+class="flex items-center gap-[23] group">\s*\n?\s*<img src="v-logo-new\.png"[^>]*>\s*\n?\s*<img src="vikdash-text\.png"[^>]*>\s*\n?\s*<\/a>/g,
    NEW_HEADER_LOGO
  );

  // For footers that still reference v-logo-new.png, replace with video
  content = content.replace(
    /<img src="v-logo-new\.png"[^>]*class="w-8 h-8[^>]*>/g,
    `<div class="w-12 h-12 flex items-center justify-center">
                        <video autoplay loop muted playsinline class="w-full h-full object-contain"
                            style="filter: brightness(1.5); pointer-events: none;">
                            <source src="vikdash-animated-logo-new.mp4" type="video/mp4">
                        </video>
                    </div>`
  );

  if (content !== original) {
    fs.writeFileSync(fp, content, 'utf8');
    console.log('UPDATED: ' + path.relative('public', fp));
    updated++;
  }
});

console.log('\nTotal HTML files updated: ' + updated);
