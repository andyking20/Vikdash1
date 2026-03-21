const fs = require('fs');
const path = require('path');

const GTM_HEAD = `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-5PPSGHC6');</script>
<!-- End Google Tag Manager -->`;

const GTM_BODY = `<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-5PPSGHC6"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->`;

const kingPages = [
  'about', 'api-docs', 'blog', 'compliance', 'cookie-policy',
  'documentation', 'features', 'help-center', 'marko-ai',
  'pricing', 'privacy-policy', 'public-analyzer', 'reports',
  'workspaces', 'automated-reports'
];

kingPages.forEach(name => {
  const filePath = path.join(__dirname, 'public', `${name}.html`);
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    if (!content.includes('GTM-5PPSGHC6')) {
        content = content.replace(/<head>/i, '<head>\n' + GTM_HEAD);
        content = content.replace(/<body([^>]*)>/i, '<body$1>\n' + GTM_BODY);
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Instrumented ${filePath}`);
    } else {
        console.log(`Skipped ${filePath} (already contains GTM)`);
    }
  } else {
      console.log(`File not found: ${filePath}`);
  }
});
