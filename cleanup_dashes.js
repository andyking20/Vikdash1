const fs = require('fs');

const filePath = 'C:/Users/anike/.gemini/antigravity/scratch/vikdash/export_landing/index.html';
let content = fs.readFileSync(filePath, 'utf8');

// Replace &mdash; with : or |
content = content.replace(/&mdash;/g, ':');
// Replace " - " with " : "
content = content.replace(/ - /g, ' : ');
// Replace " : " with " : " (normalization)
content = content.replace(/ : /g, ' : ');

fs.writeFileSync(filePath, content);

const scriptPath = 'C:/Users/anike/.gemini/antigravity/scratch/vikdash/export_landing/script.js';
let scriptContent = fs.readFileSync(scriptPath, 'utf8');
scriptContent = scriptContent.replace(/&mdash;/g, ':');
scriptContent = scriptContent.replace(/ — /g, ' : ');
scriptContent = scriptContent.replace(/ -- /g, ' : ');
fs.writeFileSync(scriptPath, scriptContent);

console.log('Cleanup complete.');
