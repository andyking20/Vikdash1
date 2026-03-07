const fs = require('fs');
const path = require('path');

function replaceInFile(filePath, replacements) {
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
        console.log('Fixed', filePath);
    }
}

// Pricing Page
const pricingFile = path.join(__dirname, 'src', 'app', 'pricing', 'page.tsx');
replaceInFile(pricingFile, [
    ['?? Pricing', '💳 Pricing'],
    ['? Marko File Upload', '❌ Marko File Upload'],
    ['? Marko Extracts', '❌ Marko Extracts'],
    ['? Report Downloads', '❌ Report Downloads'],
    ['? Team Templates', '❌ Team Templates'],
    ['? Workspaces', '❌ Workspaces']
]);

// TopBar & other components
const topBarFile = path.join(__dirname, 'src', 'components', 'TopBar.tsx');
replaceInFile(topBarFile, [
    ['??', '🔔']
]);

const profileCardFile = path.join(__dirname, 'src', 'components', 'ProfileCard.tsx');
replaceInFile(profileCardFile, [
    ['??', '👤']
]);

// Other pages
const pages = [
    'public/analyzer/page.tsx',
    'reports/page.tsx',
    'spaces/page.tsx',
    'sources/page.tsx',
    'billing/page.tsx',
    'aggregations/page.tsx',
    'data-deletion/page.tsx'
];

pages.forEach(p => {
    const fullPath = path.join(__dirname, 'src', 'app', p.split('/').join(path.sep));
    replaceInFile(fullPath, [
        ['??', '<img src="/marko-lion.png" width="24" height="24" style={{ display: "inline-block", verticalAlign: "middle" }} />'],
        ['?', '']
    ]);
});

