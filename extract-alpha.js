const { Jimp, intToRGBA, rgbaToInt } = require('jimp');

async function processImage(filename) {
    console.log(`Extracting from ${filename}...`);
    const img = await Jimp.read(`public/${filename}`);

    // Convert to transparent PNG by using luminance as alpha (or simply making 0,0,0 transparent)
    img.scan(0, 0, img.bitmap.width, img.bitmap.height, function (x, y, idx) {
        const r = this.bitmap.data[idx];
        const g = this.bitmap.data[idx + 1];
        const b = this.bitmap.data[idx + 2];

        // If it's a black background image, the brightness indicates opacity
        // Wait, if we just make black transparent, we lose the nice antialiased glow.
        // Better: Make the image white-ish and use its luminance as alpha channel!

        const luminance = (0.299 * r + 0.587 * g + 0.114 * b);

        // Let's just set the color to the original color, but set the alpha to the luminance
        this.bitmap.data[idx + 3] = Math.min(255, luminance + 20); // alpha
    });

    // Crop any pure transparent padding to center the logo perfectly
    try {
        img.autocrop();
    } catch (e) { }

    await img.write(`public/new-logo-transparent.png`);
    console.log(`Success! Saved new-logo-transparent.png`);
}

processImage('user-layer-2.png');
