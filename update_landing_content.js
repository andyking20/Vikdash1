const fs = require('fs');
const path = require('path');

const filePath = 'C:/Users/anike/.gemini/antigravity/scratch/vikdash/export_landing/index.html';
let content = fs.readFileSync(filePath, 'utf8');

// 1. Update Marko AI Header and Intro
const introRegex = /<h2 class="text-3xl md:text-5xl font-semibold tracking-tight" data-gs-id="marco_ai_title">Unlock\s+Insights with Marko AI<\/h2>\s*<p class="mt-4 text-vik-sub text-lg" data-gs-id="marco_ai_desc">[\s\S]*?<\/p>/;
content = content.replace(introRegex, `
                    <h2 class="text-3xl md:text-5xl font-semibold tracking-tight" data-gs-id="marco_ai_title">Unlock Insights with Marko AI</h2>
                    <p class="mt-4 text-vik-sub text-lg" data-gs-id="marco_ai_desc">Marko is a super-intelligent AI that understands your marketing strategies with on-demand precision. Unlike other models, Marko knows your brand intimately &mdash; it never forgets and never hallucinates. Built specifically for your brand, Marko offers deep personalization and learns from your history to become more effective every day.</p>
`);

// 2. Update Welcome Message and Logo
const chatLogoRegex = /<div\s+class="w-10 h-10 rounded-full bg-gradient-to-br from-vik-red to-vik-purple flex items-center justify-center shrink-0 shadow-lg">\s*<iconify-icon icon="lucide:sparkles" class="text-white"><\/iconify-icon>\s*<\/div>/;
content = content.replace(chatLogoRegex, `
                                <div class="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0 shadow-lg overflow-hidden border border-white/10">
                                    <img src="marko-ai-logo-v2.png" 
                                         class="w-8 h-8 object-contain" 
                                         style="filter: grayscale(1) brightness(0.6);"
                                         alt="Marko AI">
                                </div>
`);

// 3. Remove Query Counter
const queryCounterRegex = /<div class="text-center mt-3">\s*<span id="query-counter" class="text-xs text-vik-sub">5 free queries remaining<\/span>\s*<\/div>/;
content = content.replace(queryCounterRegex, `
                            <div class="text-center mt-3 h-4">
                                <!-- Removed query counter -->
                            </div>
`);

// 4. Global Dash Replacement (-- and —)
// Replace " -- " or " — " or "—" with " : " or just " " depending on context.
// Here we'll replace " — " with " &mdash; " and " -- " with " &mdash; " or just " : "
content = content.replace(/ — /g, ' &mdash; ');
content = content.replace(/ -- /g, ' &mdash; ');
// Handle case without spaces
content = content.replace(/—/g, ' &mdash; ');

fs.writeFileSync(filePath, content);
console.log('index.html updated successfully.');
