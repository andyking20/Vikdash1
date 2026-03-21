const fs = require('fs');
const path = require('path');

const TRACKING_SCRIPT = `
<script>
  window.dataLayer = window.dataLayer || [];
  function trackButtonClick(buttonName) {
    window.dataLayer.push({
      event: "button_click",
      button_name: buttonName
    });
    console.log("GTM Track:", buttonName);
  }
</script>`;

function instrumentFile(filepath) {
  let content = fs.readFileSync(filepath, 'utf8');

  // Check if tracking script already exists
  if (!content.includes('function trackButtonClick')) {
    const headEndMatch = content.match(/<\/head>/i);
    if (headEndMatch) {
      content = content.slice(0, headEndMatch.index) + TRACKING_SCRIPT + content.slice(headEndMatch.index);
    }
  }

  // Instrument specific links
  // Header Login
  content = content.replace(/(href="https:\/\/www\.vikdash\.com\/login"[^>]*?data-gs-id="btn_login")/gi, '$1 onclick="trackButtonClick(\'header_login\')"');
  
  // Start Free buttons
  content = content.replace(/(href="https:\/\/www\.vikdash\.com\/login"[^>]*?data-gs-id="btn_start_free")/gi, '$1 onclick="trackButtonClick(\'hero_start_free\')"');
  content = content.replace(/(href="https:\/\/www\.vikdash\.com\/login"[^>]*?data-gs-id="hero_cta_primary")/gi, '$1 onclick="trackButtonClick(\'hero_cta_analysis\')"');

  // General login buttons that don't already have an onclick
  content = content.replace(/(href="https:\/\/www\.vikdash\.com\/login"[^>]*?)(?!(onclick|onclick))/gi, (match) => {
    if (match.includes('onclick')) return match;
    return match + ' onclick="trackButtonClick(\'cta_login\')"';
  });

  fs.writeFileSync(filepath, content, 'utf8');
}

const directory = './public';
fs.readdirSync(directory).forEach(file => {
  if (file.endsWith('.html')) {
    instrumentFile(path.join(directory, file));
    console.log(`Instrumented tracking in ${file}`);
  }
});
