const fs = require('fs');
const path = require('path');

const GOOGLE_TAG = `<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-C7K755ELBB"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());

  gtag('config', 'G-C7K755ELBB');
</script>\n`;

function addTagToFile(filepath) {
  let content = fs.readFileSync(filepath, 'utf8');

  if (content.includes('G-C7K755ELBB')) {
    console.log(`Skipping ${filepath} (Tag already exists)`);
    return;
  }

  const headMatch = content.match(/<head.*?>/i);
  if (headMatch) {
    const splitIndex = headMatch.index + headMatch[0].length;
    const newContent = content.slice(0, splitIndex) + '\n' + GOOGLE_TAG + content.slice(splitIndex);
    fs.writeFileSync(filepath, newContent, 'utf8');
    console.log(`Updated ${filepath}`);
  } else {
    console.log(`Could not find <head> in ${filepath}`);
  }
}

const directory = './';
fs.readdirSync(directory).forEach(file => {
  if (file.endsWith('.html')) {
    addTagToFile(path.join(directory, file));
  }
});
