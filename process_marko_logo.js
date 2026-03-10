const { Jimp } = require('jimp');
const path = require('path');

async function processLogo() {
    const inputPath = 'C:/Users/anike/.gemini/antigravity/brain/5f01cb1f-a85a-4b9d-9054-d5d9876c093e/media__1773119653787.png';
    const outputPath = 'C:/Users/anike/.gemini/antigravity/scratch/vikdash/public/marko-ai-logo-v2.png';

    try {
        const image = await Jimp.read(inputPath);

        // The logo is white outlines with purple glow on white background.
        // To make it transparent: we want to keep the "bright" parts and make the "vibrant/glow" parts gray.
        // Actually, on a white background, it's hard to distinguish.

        // Let's try a simpler approach: 
        // 1. Convert to grayscale.
        // 2. Invert (so white background becomes black).
        // 3. Any dark pixel becomes transparent.

        image.grayscale();

        // Scan every pixel
        image.scan(0, 0, image.bitmap.width, image.bitmap.height, function (x, y, idx) {
            const r = this.bitmap.data[idx];
            const g = this.bitmap.data[idx + 1];
            const b = this.bitmap.data[idx + 2];

            // If the pixel is very light (white background), make it transparent.
            // The logo itself is also light but has glow.
            // This specific logo has a purple glow on white.
            // In grayscale, white is 255, 255, 255.

            if (r > 240 && g > 240 && b > 240) {
                this.bitmap.data[idx + 3] = 0; // Alpha 0
            } else {
                // It's part of the logo. Make it a nice gray.
                // We can just keep the grayscale intensity but maybe darken it.
                const avg = (r + g + b) / 3;
                // Darken it slightly to look more "gray"
                const gray = Math.floor(avg * 0.7);
                this.bitmap.data[idx] = gray;
                this.bitmap.data[idx + 1] = gray;
                this.bitmap.data[idx + 2] = gray;
                this.bitmap.data[idx + 3] = 255 - r; // Approximate transparency based on lightness? No.
                this.bitmap.data[idx + 3] = 255;
            }
        });

        await image.write(outputPath);
        console.log('Processed logo saved to:', outputPath);
    } catch (err) {
        console.error('Error processing logo:', err);
    }
}

processLogo();
