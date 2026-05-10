const fs = require('fs');
const path = require('path');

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
                    if (file.endsWith('.tsx') && !file.includes('Sidebar.tsx') && !file.includes('page.tsx')) {
                        let content = fs.readFileSync(file, 'utf8');
                        let original = content;
                        
                        // Replace typical VikDash spans
                        content = content.replace(/<span style={{ fontSize: '20px', fontWeight: 'bold' }}>VikDash<\/span>/g, '<img src="/vikdash-text.png" alt="VikDash" style={{ height: "24px", objectFit: "contain" }} />');
                        
                        content = content.replace(/<span className="font-semibold text-xl">VikDash<\/span>/g, '<img src="/vikdash-text.png" alt="VikDash" style={{ height: "24px", objectFit: "contain" }} />');
                        content = content.replace(/<span style={{ fontWeight: 'bold' }}>VikDash Analytics<\/span>/g, '<img src="/vikdash-text.png" alt="VikDash Analytics" style={{ height: "20px", objectFit: "contain" }} />');
                        content = content.replace(/<div className="font-semibold text-xl">VikDash<\/div>/g, '<img src="/vikdash-text.png" alt="VikDash" style={{ height: "24px", objectFit: "contain" }} />');
                        
                        // Replace new logo with animated video inside these files too
                        content = content.replace(/<img src="\/logo.png" alt="VikDash" style={{ width: '36px', height: '36px', objectFit: 'contain' }} \/>/g, '<video src="/vikdash-animated-logo-new.mp4" autoPlay loop muted playsInline style={{ width: "36px", height: "36px", objectFit: "contain", borderRadius: "8px" }} />');
                        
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
    else console.log('Src TSX updates complete');
});
