
const fs = require('fs');
const path = require('path');
const iconv = require('iconv-lite');
function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(function(file) {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else {
      if(file.endsWith('.tsx') || file.endsWith('.ts') || file.endsWith('.css')){ results.push(file); }
    }
  });
  return results;
}
const files = walk('src');
files.forEach(f => {
  const buf = fs.readFileSync(f);
  let isInvalidUtf8 = false;
  try {
    new TextDecoder('utf-8', {fatal: true}).decode(buf);
  } catch(e) { isInvalidUtf8 = true; }
  if(isInvalidUtf8) {
    console.log('Fixing:', f);
    const str = iconv.decode(buf, 'win1252');
    fs.writeFileSync(f, str, 'utf8');
  }
});
console.log('Done');

