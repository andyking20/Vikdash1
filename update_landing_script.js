const fs = require('fs');

const filePath = 'C:/Users/anike/.gemini/antigravity/scratch/vikdash/export_landing/script.js';
let content = fs.readFileSync(filePath, 'utf8');

// 1. Update sendMessage logo for Marko
content = content.replace(/<div class="w-10 h-10 rounded-full bg-gradient-to-br from-vik-red to-vik-purple flex items-center justify-center shrink-0 shadow-lg">\s*<iconify-icon icon="lucide:sparkles" class="text-white"><\/iconify-icon>\s*<\/div>/g, `
            <div class="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0 shadow-lg overflow-hidden border border-white/10">
                <img src="marko-ai-logo-v2.png" 
                     class="w-8 h-8 object-contain" 
                     style="filter: grayscale(1) brightness(0.6);"
                     alt="Marko AI">
            </div>
`);

// 2. Update simulateResponse logic
const simulateResponseOld = /function simulateResponse\(\) \{[\s\S]*?}/;
const simulateResponseNew = `function simulateResponse() {
    queryCountSize--;
    const counter = document.getElementById('query-counter');
    if (counter) counter.innerText = ""; // Hide counter text

    if (queryCountSize < 0) {
        // Show limit reached message with login button
        const history = document.getElementById('chat-history');
        const div = document.createElement('div');
        div.className = 'flex gap-4 max-w-[88%] animate-fadeUp';
        div.innerHTML = \`
            <div class="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0 shadow-lg overflow-hidden border border-white/10">
                <img src="marko-ai-logo-v2.png" 
                     class="w-8 h-8 object-contain" 
                     style="filter: grayscale(1) brightness(0.6);"
                     alt="Marko AI">
            </div>
            <div class="bg-white/5 border border-white/10 rounded-2xl rounded-tl-none p-4 w-full">
                <p class="text-sm leading-relaxed mb-4">You've reached your free limit! Please log in to continue using Marko AI for unlimited, personalized marketing intelligence.</p>
                <a href="https://www.vikdash.com/login" 
                   class="inline-flex h-10 px-6 rounded-lg bg-vik-purple hover:bg-[#8a74ff] text-white text-sm font-semibold items-center justify-center transition-all shadow-[0_0_15px_rgba(123,97,255,0.3)]">
                    Login to Continue
                </a>
            </div>
        \`;
        history.appendChild(div);
        history.scrollTop = history.scrollHeight;
        return;
    }

    const responses = [
        "Based on your current engagement trends, Tuesday mornings between 9-11 AM are your peak conversion windows.",
        "I've analyzed the top 5 competitors in your niche: focusing on 'sustainability' keywords could lift your reach by 14%.",
        "Your ROAS on Google Ads is stable at 3.2x, but switching 15% of that budget to TikTok Reels could improve acquisition cost by 8%."
    ];
    const pick = responses[Math.floor(Math.random() * responses.length)];
    sendMessage(pick, false);
}`;

content = content.replace(simulateResponseOld, simulateResponseNew);

// 3. Remove dashes in data strings
content = content.replace(/ — /g, ' : ');
content = content.replace(/ -- /g, ' : ');

fs.writeFileSync(filePath, content);
console.log('script.js updated successfully.');
