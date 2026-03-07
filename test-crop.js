const { Jimp } = require('jimp');

async function sliceAndTrim(filename, prefix) {
    const img = await Jimp.read(`public/${filename}`);

    // new target boxes for the 3D icons (just the 120x100 icons)
    const boxes = [
        { x: 330, y: 270, w: 140, h: 120 },
        { x: 520, y: 270, w: 140, h: 120 },
        { x: 710, y: 270, w: 140, h: 120 },
        { x: 330, y: 460, w: 140, h: 120 }
    ];

    for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        let clone = img.clone().crop(b);
        await clone.write(`public/${prefix}-${i + 1}-raw.png`);
    }
}
async function run() {
    await sliceAndTrim('reports-3d.png', 'rp');
    await sliceAndTrim('workplaces-3d.png', 'wp');
}
run();
