const { Jimp, intToRGBA } = require('jimp');

async function check(filename) {
    const img = await Jimp.read(`public/${filename}`);
    console.log(`\n--- ${filename} ---`);
    console.log(`Size: ${img.bitmap.width}x${img.bitmap.height}`);

    // Sample some pixels from corners
    const c1 = intToRGBA(img.getPixelColor(0, 0));
    const c2 = intToRGBA(img.getPixelColor(10, 10));
    console.log(`Top-left: rgb(${c1.r},${c1.g},${c1.b})`);
    console.log(`Pixel 10,10: rgb(${c2.r},${c2.g},${c2.b})`);
}

async function main() {
    await check('user-layer-1.png');
    await check('user-layer-2.png');
}

main();
