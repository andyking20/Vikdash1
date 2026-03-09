const fs = require('fs');

const html = fs.readFileSync('public/landing.html', 'utf8');

// Extract the <head> section (contains Tailwind CDN, styles, etc.)
const headEnd = html.indexOf('</head>');
const head = html.substring(0, headEnd) + '</head>';

// Find the start of Marko AI section (right after hero ends)
const marcoStart = html.indexOf('<!-- MARKO AI CHAT');

// Find the end of the closing </main> tag
const mainEnd = html.indexOf('</main>');
const divEnd = html.indexOf('</div>', mainEnd);

// Get everything from Marko AI to end of main content (includes footer)
const sections = html.substring(marcoStart, mainEnd);

// Get the scripts (scroll reveal, glow, chat demo, etc.)
const scriptStart = html.indexOf('<script>', mainEnd);
const scriptEnd = html.lastIndexOf('</script>') + '</script>'.length;
const scripts = html.substring(scriptStart, scriptEnd);

// Build the sections-only page
const output = head + '\n<body style="background:#050505;margin:0">\n' +
    '<div class="min-h-screen bg-vik-bg text-white font-sans relative overflow-x-hidden">\n' +
    '<main class="relative">\n' +
    sections + '\n' +
    '</main>\n</div>\n' +
    scripts + '\n' +
    '</body>\n</html>';

fs.writeFileSync('public/landing-sections.html', output);
console.log('Created sections file, length:', output.length);
