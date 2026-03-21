import JSZip from 'jszip';
import fs from 'fs';
import path from 'path';

const pptxPath = 'C:\\Users\\anike\\Downloads\\VikDash Pitchdeck.pptx';
const outDir = 'C:\\Users\\anike\\.gemini\\antigravity\\scratch\\vikdash\\public\\pitch-images';

if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const data = fs.readFileSync(pptxPath);
const zip = await JSZip.loadAsync(data);

// Extract all media images
const mediaFiles = Object.keys(zip.files).filter(f => f.startsWith('ppt/media/') && (f.endsWith('.png') || f.endsWith('.jpg') || f.endsWith('.jpeg')));
console.log('Media files:', mediaFiles.length);

const mediaMap = {};
for (const mf of mediaFiles) {
  const imgData = await zip.files[mf].async('nodebuffer');
  const fileName = path.basename(mf);
  const destPath = path.join(outDir, fileName);
  fs.writeFileSync(destPath, imgData);
  mediaMap[fileName] = imgData.length;
  console.log('Saved:', fileName, imgData.length + ' bytes');
}

// Map slides to images via rels files
const slideImageMap = {};
for (let i = 1; i <= 14; i++) {
  const relsKey = `ppt/slides/_rels/slide${i}.xml.rels`;
  if (zip.files[relsKey]) {
    const rels = await zip.files[relsKey].async('text');
    // Match all image relationships
    const imageMatches = [...rels.matchAll(/Target="\.\.\/media\/(image\d+\.(png|jpg|jpeg))"/gi)];
    slideImageMap[i] = imageMatches.map(m => m[1]);
    console.log(`Slide ${i} -> Images:`, slideImageMap[i]);
  }
}

console.log('\nSlide->Image map:', JSON.stringify(slideImageMap, null, 2));
