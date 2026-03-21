const fs = require('fs');
const path = require('path');

function cleanupFile(filepath) {
  let content = fs.readFileSync(filepath, 'utf8');

  // Regex to find and remove duplicated onclick on the same tag
  // This is tricky. Let's just find tags with multiple onclicks and keep the last one or merge them.
  // Actually, let's just use a simpler approach:
  // Remove all instances of onclick="trackButtonClick(...)" and then re-add them correctly.
  
  content = content.replace(/ onclick="trackButtonClick\('[^']*'\)"/gi, '');

  // Now re-add them ONE BY ONE safely
  // Header Login
  content = content.replace(/(data-gs-id="btn_login")/gi, '$1 onclick="trackButtonClick(\'header_login\')"');
  
  // Hero Start Free
  content = content.replace(/(data-gs-id="btn_start_free")/gi, '$1 onclick="trackButtonClick(\'hero_start_free\')"');
  
  // Hero CTA Analysis
  content = content.replace(/(data-gs-id="hero_cta_primary")/gi, '$1 onclick="trackButtonClick(\'hero_cta_analysis\')"');

  // Secondary Hero CTA
  content = content.replace(/(data-gs-id="hero_cta_secondary")/gi, '$1 onclick="trackButtonClick(\'hero_cta_sparkles\')"');

  fs.writeFileSync(filepath, content, 'utf8');
}

const directory = './public';
fs.readdirSync(directory).forEach(file => {
  if (file.endsWith('.html')) {
    cleanupFile(path.join(directory, file));
    console.log(`Cleaned up tracking in ${file}`);
  }
});
