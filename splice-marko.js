const fs = require('fs');

const htmlFile = 'export_landing/index.html';
const newSection = fs.readFileSync('marko-section-new.html', 'utf-8');

let html = fs.readFileSync(htmlFile, 'utf-8');

// Find start and end markers
const startMarker = '<!-- MARKO AI CHAT -->';
const endMarker = '<!-- EXPERIENCE -->';

const startIdx = html.indexOf(startMarker);
const endIdx = html.indexOf(endMarker);

if (startIdx === -1 || endIdx === -1) {
    console.error('Could not find markers!');
    console.log('Start found:', startIdx !== -1);
    console.log('End found:', endIdx !== -1);
    process.exit(1);
}

// Find the start of the line containing the start marker
let lineStart = startIdx;
while (lineStart > 0 && html[lineStart - 1] !== '\n') lineStart--;

// Replace everything between start marker and end section marker
const before = html.substring(0, lineStart);
const after = html.substring(endIdx);

html = before + newSection + '\n\n        ' + after;

fs.writeFileSync(htmlFile, html, 'utf-8');

// Also copy to public/landing.html
fs.writeFileSync('public/landing.html', html, 'utf-8');

console.log('✅ Marko AI section replaced successfully!');
console.log(`Before: ${before.length} chars | After marker: ${after.substring(0, 50)}...`);
