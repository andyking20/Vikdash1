const { Jimp, rgbaToInt } = require('jimp');

async function extractIcons(filename, outputPrefix, points) {
    const img = await Jimp.read(`public/${filename}`);

    for (let i = 0; i < points.length; i++) {
        const p = points[i];
        let clone = img.clone().crop(p);

        // Let's create a transparent background using the background of the card #18181c
        // 18, 18, 28 (approx)
        const tr = 24, tg = 24, tb = 28; // card bg is usually very dark grey
        const tolerance = 25;

        clone.scan(0, 0, clone.bitmap.width, clone.bitmap.height, function (x, y, idx) {
            const pr = this.bitmap.data[idx];
            const pg = this.bitmap.data[idx + 1];
            const pb = this.bitmap.data[idx + 2];

            // mask out anything similar to the dark card background
            if (
                Math.abs(pr - tr) <= tolerance &&
                Math.abs(pg - tg) <= tolerance &&
                Math.abs(pb - tb) <= tolerance
            ) {
                this.bitmap.data[idx + 3] = 0; // Transparent
            } else {
                // Keep the soft shadows/gradients slightly transparent if they are dark
                if (pr < 50 && pg < 50 && pb < 50) {
                    this.bitmap.data[idx + 3] = Math.max(0, this.bitmap.data[idx + 3] - 150);
                }
            }
        });

        try { clone.autocrop(); } catch (e) { }

        const outName = `public/${outputPrefix}-${i + 1}.png`;
        await clone.write(outName);
        console.log(`Saved ${outName}`);
    }
}

async function main() {
    const w = 170, h = 105;

    // Reports boxes
    const rpBoxes = [
        { x: 315, y: 260, w, h },
        { x: 505, y: 260, w, h },
        { x: 695, y: 260, w, h },
        { x: 315, y: 450, w, h }
    ];
    await extractIcons('reports-3d.png', 'rp-icon', rpBoxes);

    // Workplaces boxes
    // Screenshots are exactly the same dimensions, UI grid is in the same place
    const wpBoxes = [
        { x: 315, y: 260, w, h },
        { x: 505, y: 260, w, h },
        { x: 695, y: 260, w, h },
        { x: 315, y: 450, w, h }
    ];
    await extractIcons('workplaces-3d.png', 'sp-icon', wpBoxes);
}
main();
