const fs = require('fs');
const path = require('path');

function walk(dir) {
  const files = fs.readdirSync(dir);
  files.forEach(f => {
    const fp = path.join(dir, f);
    if (fs.statSync(fp).isDirectory()) walk(fp);
    else if (fp.endsWith('.html')) {
      let c = fs.readFileSync(fp, 'utf8');
      let o = c;
      // Replace logo.png with v-logo-new.png
      c = c.split('src="logo.png"').join('src="v-logo-new.png"');
      c = c.split("src='logo.png'").join("src='v-logo-new.png'");
      if (c !== o) {
        fs.writeFileSync(fp, c, 'utf8');
        console.log('Updated: ' + fp);
      }
    }
  });
}

walk('public');
console.log('Done');
