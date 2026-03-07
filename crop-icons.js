const { Jimp } = require('jimp');

async function extractIcons(filename, outputPrefix, points) {
    const img = await Jimp.read(`public/${filename}`);

    for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const clone = img.clone();

        // crop to the region
        clone.crop({ x: p.x, y: p.y, w: p.w, h: p.h });

        // Remove background (find the color of top-left pixel)
        const bg = clone.getPixelColor(10, 10);
        const br = (bg >> 24) & 255;
        const bg_g = (bg >> 16) & 255;
        const bb = (bg >> 8) & 255;

        const tolerance = 15;

        clone.scan(0, 0, clone.bitmap.width, clone.bitmap.height, function (x, y, idx) {
            const pr = this.bitmap.data[idx];
            const pg = this.bitmap.data[idx + 1];
            const pb = this.bitmap.data[idx + 2];

            // if it matches background, set transparent
            if (
                Math.abs(pr - br) <= tolerance &&
                Math.abs(pg - bg_g) <= tolerance &&
                Math.abs(pb - bb) <= tolerance
            ) {
                this.bitmap.data[idx + 3] = 0; // Alpha 0
            } else if (pr < 50 && pg < 50 && pb < 50) {
                // feather blackish edges
                this.bitmap.data[idx + 3] = Math.max(0, this.bitmap.data[idx + 3] - 150);
            }
        });

        try { clone.autocrop(); } catch (e) { }

        const outName = `public/${outputPrefix}-${i + 1}.png`;
        await clone.write(outName);
        console.log(`Saved ${outName}`);
    }
}

async function main() {
    // These coordinates are approx for 1024x682 UI
    const cols = [310, 500, 680];
    const rows = [280, 460];
    const w = 180, h = 160;

    // Reports: 
    // 1: Download Offline (c=0, r=0)
    // 2: Automated (c=1, r=0)
    // 3: Advanced (c=2, r=0)
    // 4: Team templates (c=0, r=1)
    await extractIcons('reports-3d.png', 'report-icon', [
        { x: cols[0], y: rows[0], w, h },
        { x: cols[1], y: rows[0], w, h },
        { x: cols[2], y: rows[0], w, h },
        { x: cols[0], y: rows[1], w, h }
    ]);

    // Workplaces:
    // 1: Team Collaboration (c=0, r=0)
    // 2: Real-time chat (c=1, r=0)
    // 3: File sharing (c=2, r=0)
    // 4: Shared reports (c=0, r=1)
    await extractIcons('workplaces-3d.png', 'spaces-icon', [
        { x: cols[0], y: rows[0], w, h },
        { x: cols[1], y: rows[0], w, h },
        { x: cols[2], y: rows[0], w, h },
        { x: cols[0], y: rows[1], w, h }
    ]);
}
main();
