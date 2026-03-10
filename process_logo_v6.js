const { Jimp } = require('jimp');

async function processLogo() {
    const inputPath = 'C:/Users/anike/.gemini/antigravity/brain/5f01cb1f-a85a-4b9d-9054-d5d9876c093e/media__1773122103264.png';
    const outputPath = 'C:/Users/anike/.gemini/antigravity/scratch/vikdash/export_landing/marko-ai-logo-v2.png';

    try {
        const image = await Jimp.read(inputPath);
        const width = image.bitmap.width;
        const height = image.bitmap.height;

        // Process pixels directly
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const idx = (width * y + x) << 2;
                const r = image.bitmap.data[idx];
                const g = image.bitmap.data[idx + 1];
                const b = image.bitmap.data[idx + 2];
                // const a = image.bitmap.data[idx + 3];

                // Check for white background
                // The logo has some glow, so we need a threshold
                if (r > 230 && g > 230 && b > 230) {
                    image.bitmap.data[idx + 3] = 0; // Transparent
                } else {
                    // It's part of the wings logo. 
                    // Make it a clean, medium gray.
                    image.bitmap.data[idx] = 80;   // Red
                    image.bitmap.data[idx + 1] = 80; // Green
                    image.bitmap.data[idx + 2] = 80; // Blue
                    image.bitmap.data[idx + 3] = 255; // Fully opaque
                }
            }
        }

        // Clean up: crop it to the logo content if possible
        // But for now just write it out.
        await image.write(outputPath);
        console.log('Processed logo saved to:', outputPath);

        // Also copy to public for other uses
        const publicPath = 'C:/Users/anike/.gemini/antigravity/scratch/vikdash/public/marko-ai-logo-v2.png';
        const fs = require('fs');
        fs.copyFileSync(outputPath, publicPath);
        console.log('Copied to public directory.');

    } catch (err) {
        console.error('Error processing logo:', err);
    }
}

processLogo();
