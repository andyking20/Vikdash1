import fs from 'fs';
let f = fs.readFileSync('src/app/insights/page.tsx', 'utf8');

// The original file might have literal question marks (0x3F) or utf replacement chars.
// We replace the specific patterns we found in the code view.
f = f.replace(/>\?<\/span>/g, '>✕</span>');
f = f.replace(/\? Upgrade to Pro/g, '🚀 Upgrade to Pro');
f = f.replace(/\? Live Count/g, '🔴 Live Count');
f = f.replace(/\?\? Recent Videos/g, '📺 Recent Videos');
f = f.replace(/'\? Fetching\.\.\.'/g, "'⏳ Fetching...'");
f = f.replace(/'\?\? Fetch'/g, "'🔍 Fetch'");
f = f.replace(/'\?\? Connect'/g, "'🔗 Connect'");
f = f.replace(/'\? Refreshing\.\.\.'/g, "'⏳ Refreshing...'");
f = f.replace(/'\?\? Refresh'/g, "'🔄 Refresh'");
f = f.replace(/>\?\?<\/div>/g, '>⚠️</div>');
f = f.replace(/>\?\?<\/span>/g, '>🔴</span>');
f = f.replace(/span>\? /g, 'span>⚡ ');
f = f.replace(/span>\?\? /g, 'span>📡 ');
f = f.replace(/\?\? \{oauthYt\.channelName/g, '📺 {oauthYt.channelName');
f = f.replace(/\?\? \{country/g, '🌍 {country');
f = f.replace(/\?\? Connect Google/g, '⚡ Connect Google');
f = f.replace(/\?\? Connect with Google/g, '⚡ Connect with Google');
f = f.replace(/\} \?<\/a>/g, '}</a>'); // handle ?

fs.writeFileSync('src/app/insights/page.tsx', f);
console.log('Replacements done!');
