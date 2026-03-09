import fs from 'fs';
import path from 'path';

const htmlPath = path.join(process.cwd(), 'public', 'landing.html');
const code = fs.readFileSync(htmlPath, 'utf8');

const startHero = code.indexOf('<!-- HERO -->');
const endHero = code.indexOf('<!-- MARKO AI CHAT');

const heroHtml = code.substring(startHero, endHero);

fs.writeFileSync('tmp_hero.html', heroHtml);

const startRest = code.indexOf('<!-- MARKO AI CHAT');
const endRest = code.indexOf('</body>');
const restHtml = code.substring(startRest, endRest);
fs.writeFileSync('tmp_rest.html', restHtml);
