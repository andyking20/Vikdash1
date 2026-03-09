import fs from 'fs';

const filePath = 'fetched-design-utf8.txt';
let content = fs.readFileSync(filePath, 'utf8');

// Replacements for encoding artifacts
const replacements = {
    'ΓÇö': '—',
    'ΓÇó': '•',
    'ΓÇÖ': '’',
    'ΓÇ£': '“',
    'ΓÇ¥': '”',
    'ΓÇª': '…',
    'ΓÇô': '–'
};

for (const [bad, good] of Object.entries(replacements)) {
    content = content.replace(new RegExp(bad, 'g'), good);
}

// Remove the specific requested sentences/elements
// 1. Hover windows for glow (with its icon)
content = content.replace(/<span class="inline-flex items-center gap-2"><iconify-icon icon="lucide:mouse"[^>]*><\/iconify-icon>\s*Hover windows for glow<\/span>/g, '');

// 2. Encrypted connections • Zero training on your data
content = content.replace(/Encrypted connections [•|ΓÇó] Zero training on your data/g, '');

// Save back to file
fs.writeFileSync(filePath, content, 'utf8');

// Also copy to superdesign-local/index.html
fs.writeFileSync('superdesign-local/index.html', content, 'utf8');

console.log('Successfully fixed encoding and removed sentences.');
