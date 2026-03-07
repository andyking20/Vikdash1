const { Jimp } = require('jimp');

async function processImage(filename) {
    try {
        console.log(`Processing ${filename}...`);
        const img = await Jimp.read(`public/${filename}`);

        // Target background color is the top-left pixel
        const bgColor = img.getPixelColor(0, 0);
        const { r: br, g: bg, b: bb } = Jimp.intToRGBA(bgColor);
        console.log(`Top-left background pixel color: rgb(${br},${bg},${bb})`);

        // The target web application color: #121215 (which is rgb(18, 18, 21))
        const tr = 18, tg = 18, tb = 21;

        console.log(`Matching pixels exactly similar to the corner color and replacing them to rgb(${tr},${tg},${tb})`);

        // Flood fill replacement for pixels matching the corner color with some tolerance
        const tolerance = 15;

        img.scan(0, 0, img.bitmap.width, img.bitmap.height, function (x, y, idx) {
            const pr = this.bitmap.data[idx];
            const pg = this.bitmap.data[idx + 1];
            const pb = this.bitmap.data[idx + 2];

            if (
                Math.abs(pr - br) <= tolerance &&
                Math.abs(pg - bg) <= tolerance &&
                Math.abs(pb - bb) <= tolerance
            ) {
                this.bitmap.data[idx] = tr;
                this.bitmap.data[idx + 1] = tg;
                this.bitmap.data[idx + 2] = tb;
            }
        });

        await img.write(`public/${filename}`);
        console.log(`Success: updated ${filename}`);

    } catch (err) {
        console.error(`Error processing ${filename}:`, err);
    }
}

async function main() {
    await processImage('logo.png');
    await processImage('vikdash-logo.png');
}

main();
