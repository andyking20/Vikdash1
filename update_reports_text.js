const fs = require('fs');
const path = require('path');

const dirs = ['C:/Users/anike/.gemini/antigravity/scratch/vikdash/export_landing', 'C:/Users/anike/.gemini/antigravity/scratch/vikdash/public'];

dirs.forEach(dir => {
    if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir).filter(f => f.endsWith('.html'));

        files.forEach(file => {
            const filePath = path.join(dir, file);
            let content = fs.readFileSync(filePath, 'utf8');
            let originalContent = content;

            // Update footer links
            // Case 1: text itself
            content = content.replace(/>Reports<\/a>/g, '>Automated Reports</a>');
            // Case 2: href itself (if it was /reports)
            content = content.replace(/https:\/\/vikdash\.com\/reports/g, 'https://vikdash.com/automated-reports');

            if (content !== originalContent) {
                fs.writeFileSync(filePath, content, 'utf8');
                console.log(`Updated footer in ${file} at ${dir}`);
            }
        });
    }
});
console.log('Finished updating "Reports" to "Automated Reports" for footer links.');
