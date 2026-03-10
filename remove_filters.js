const fs = require('fs');

const files = [
    'C:/Users/anike/.gemini/antigravity/scratch/vikdash/export_landing/index.html',
    'C:/Users/anike/.gemini/antigravity/scratch/vikdash/export_landing/script.js'
];

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    content = content.replace(/style="filter: grayscale\(1\) brightness\(0\.6\);"/g, '');
    // Also remove it if it was slightly different
    content = content.replace(/filter: grayscale\(1\) brightness\(0\.6\);/g, '');
    fs.writeFileSync(file, content);
});

console.log('Filters removed.');
