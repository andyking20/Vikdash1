const { PDFDocument } = require('pdf-lib');
const fs = require('fs');
const path = require('path');

async function generatePDF() {
  const pdfDoc = await PDFDocument.create();
  const imagesDir = 'C:/Users/anike/.gemini/antigravity/scratch/vikdash/public/pitch-images/';
  const totalSlides = 14;

  for (let i = 1; i <= totalSlides; i++) {
    const imgPath = path.join(imagesDir, `image${i}.png`);
    if (fs.existsSync(imgPath)) {
      console.log(`Adding slide ${i}...`);
      const imgBytes = fs.readFileSync(imgPath);
      const img = await pdfDoc.embedPng(imgBytes);
      
      const page = pdfDoc.addPage([img.width, img.height]);
      page.drawImage(img, {
        x: 0,
        y: 0,
        width: img.width,
        height: img.height,
      });
    } else {
      console.warn(`Warning: Slide ${i} not found at ${imgPath}`);
    }
  }

  const pdfBytes = await pdfDoc.save();
  const outputPath = 'C:/Users/anike/Downloads/VikDash_PitchDeck.pdf';
  fs.writeFileSync(outputPath, pdfBytes);
  console.log(`PDF successfully created at: ${outputPath}`);
}

generatePDF().catch(err => {
  console.error('Error generating PDF:', err);
  process.exit(1);
});
