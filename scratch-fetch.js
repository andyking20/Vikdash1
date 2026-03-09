const https = require('https');
const fs = require('fs');
https.get('https://raw.githubusercontent.com/superdesigndev/superdesign-skill/main/skills/superdesign/SUPERDESIGN.md', (res) => {
    let data = '';
    res.on('data', (d) => data += d);
    res.on('end', () => {
        fs.writeFileSync('superdesign-guidelines.md', data, 'utf-8');
        console.log('done');
    });
});
