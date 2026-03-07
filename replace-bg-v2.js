const { Jimp, intToRGBA } = require('jimp');

async function processImage(filename) {
    try {
        console.log(`Processing ${filename}...`);
        const img = await Jimp.read(`public/${filename}`);

        // Target background color is the top-left pixel
        const bgColor = intToRGBA(img.getPixelColor(0, 0));
        const br = bgColor.r, bg = bgColor.g, bb = bgColor.b;

        // The target web application color: #121215 (which is rgb(18, 18, 21))
        const tr = 18, tg = 18, tb = 21;

        const tolerance = 20; // aggressive tolerance to remove the ugly glowing square border

        img.scan(0, 0, img.bitmap.width, img.bitmap.height, function (x, y, idx) {
            const pr = this.bitmap.data[idx];
            const ppg = this.bitmap.data[idx + 1];
            const pb = this.bitmap.data[idx + 2];

            // if it's very close to the dark background color, push it fully to #121215
            if (
                Math.abs(pr - br) <= tolerance &&
                Math.abs(ppg - bg) <= tolerance &&
                Math.abs(pb - bb) <= tolerance
            ) {
                this.bitmap.data[idx] = tr;
                this.bitmap.data[idx + 1] = tg;
                this.bitmap.data[idx + 2] = tb;
            } else if (pr < 50 && ppg < 50 && pb < 50) {
                // For slightly brighter pixels (the "glow" border), transition them towards the sidebar color
                // to smooth it out and avoid hard jagged edges.
                this.bitmap.data[idx] = Math.max(tr, pr - 10);
                this.bitmap.data[idx + 1] = Math.max(tg, ppg - 10);
                this.bitmap.data[idx + 2] = Math.max(tb, pb - 10);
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
