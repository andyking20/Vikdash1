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
                    if (file.endsWith('.html') || file.endsWith('.tsx')) {
                        let content = fs.readFileSync(file, 'utf8');
                        let original = content;
                        
                        // HTML replacements
                        content = content.replace(/<div class=\"font-semibold text-xl\">VikDash<\/div>/g, '<img src=\"vikdash-text.png\" alt=\"VikDash\" style=\"height: 24px; object-fit: contain; margin-left: 4px;\">');
                        content = content.replace(/<div class=\"font-semibold text-white\">VikDash<\/div>/g, '<img src=\"vikdash-text.png\" alt=\"VikDash\" style=\"height: 20px; object-fit: contain;\">');
                        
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

walk('c:/Users/anike/.gemini/antigravity/scratch/vikdash/public', function(err) {
    if (err) console.error(err);
    else console.log('Public HTML updates complete');
});
