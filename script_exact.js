const fs = require('fs');
const path = require('path');

const target1 = `<img src="/logo.png" alt="VikDash" style={{ width: '36px', height: '36px', objectFit: 'contain' }} />
                    <span style={{ fontSize: '20px', fontWeight: 'bold' }}>VikDash</span>`;
const replace1 = `<video src="/vikdash-animated-logo-new.mp4" autoPlay loop muted playsInline style={{ width: '36px', height: '36px', objectFit: 'contain', borderRadius: '8px' }} />
                    <img src="/vikdash-wordmark-new.png" alt="VikDash" style={{ height: '24px', objectFit: 'contain' }} />`;

const target1b = `<img src="/logo.png" alt="VikDash" style={{ width: '36px', height: '36px', objectFit: 'contain' }} />
            <span style={{ fontSize: '20px', fontWeight: 'bold' }}>VikDash</span>`;
const replace1b = `<video src="/vikdash-animated-logo-new.mp4" autoPlay loop muted playsInline style={{ width: '36px', height: '36px', objectFit: 'contain', borderRadius: '8px' }} />
            <img src="/vikdash-wordmark-new.png" alt="VikDash" style={{ height: '24px', objectFit: 'contain' }} />`;

const target2 = `<img src="/logo.png" alt="VikDash" style={{ width: '24px', height: '24px', objectFit: 'contain' }} />
              <span style={{ fontWeight: 'bold' }}>VikDash Analytics</span>`;
const replace2 = `<video src="/vikdash-animated-logo-new.mp4" autoPlay loop muted playsInline style={{ width: '36px', height: '36px', objectFit: 'contain', borderRadius: '8px' }} />
              <img src="/vikdash-wordmark-new.png" alt="VikDash" style={{ height: '20px', objectFit: 'contain' }} />`;

const target2b = `<img src="/logo.png" alt="VikDash" style={{ width: '24px', height: '24px', objectFit: 'contain' }} />
                            <span style={{ fontWeight: 'bold' }}>VikDash Analytics</span>`;
const replace2b = `<video src="/vikdash-animated-logo-new.mp4" autoPlay loop muted playsInline style={{ width: '36px', height: '36px', objectFit: 'contain', borderRadius: '8px' }} />
                            <img src="/vikdash-wordmark-new.png" alt="VikDash" style={{ height: '20px', objectFit: 'contain' }} />`;

function walk(dir, callback) {
    fs.readdir(dir, function(err, list) {
        if (err) return callback(err);
        let pending = list.length;
        if (!pending) return callback(null);
        list.forEach(function(file) {
            file = path.resolve(dir, file);
            fs.stat(file, function(err, stat) {
                if (stat && stat.isDirectory()) {
                    walk(file, function(err, res) {
                        if (!--pending) callback(null);
                    });
                } else {
                    if (file.endsWith('.tsx') && !file.includes('Sidebar.tsx')) {
                        // Skip the ones we already did
                        if (file.replace(/\\/g, '/').endsWith('src/app/page.tsx') || file.replace(/\\/g, '/').endsWith('src/app/login/page.tsx')) {
                            if (!--pending) callback(null);
                            return;
                        }
                        
                        let content = fs.readFileSync(file, 'utf8');
                        let original = content;
                        
                        content = content.replace(target1, replace1);
                        content = content.replace(target1b, replace1b);
                        content = content.replace(target2, replace2);
                        content = content.replace(target2b, replace2b);
                        
                        if (content !== original) {
                            fs.writeFileSync(file, content, 'utf8');
                            console.log('Updated ' + file);
                        }
                    }
                    if (!--pending) callback(null);
                }
            });
        });
    });
}

walk('c:/Users/anike/.gemini/antigravity/scratch/vikdash/src', function(err) {
    if (err) console.error(err);
    else console.log('Src TSX exact updates complete');
});
