const fs = require('fs');
const path = require('path');

function replaceAll(filePath, replacements) {
    if (!fs.existsSync(filePath)) return;
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;
    for (const [search, replace] of replacements) {
        if (content.includes(search)) {
            content = content.split(search).join(replace);
            modified = true;
        }
    }
    if (modified) {
        fs.writeFileSync(filePath, content, 'utf8');
    }
}

// 1. Growth Plan Page
const growthPlanFile = path.join(__dirname, 'src', 'app', 'growth-plan', 'page.tsx');
replaceAll(growthPlanFile, [
    // Fix logic checking for locked features. In plans array they currently start with ❌
    [`const isLocked = f.startsWith('?');`, `const isLocked = f.startsWith('❌');`],
    [`const text = isLocked ? f.replace('? ', '') : f;`, `const text = isLocked ? f.replace('❌ ', '') : f;`],
    // Remove strike-through since the screenshot doesn't have it
    [`textDecoration: isLocked ? 'line-through' : 'none',`, `textDecoration: 'none',`],
    // Fix the pulsing Marko icon in the highlight box to use the Apple-style chart symbol / correct icon structure
    // Wait, the user wants the 3D logo we used for report.
    [`<img src="/marko-lion.png" width="20" height="20" style={{ animation: 'pulse 2s infinite' }} />`,
        `<img src={plan.id === 'free' ? '/report-icon-1.png' : plan.id === 'basic' ? '/report-icon-2.png' : plan.id === 'pro' ? '/report-icon-3.png' : '/report-icon-4.png'} width="24" height="24" style={{ display: 'inline-block' }} />`]
]);

console.log("Fixed");
