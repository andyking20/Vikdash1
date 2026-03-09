import sharp from 'sharp';
import fs from 'fs';

async function processLogo() {
    const inputBuffer = await sharp('public/marko-logo-original.jpg').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { data, info } = inputBuffer;
    const { width, height, channels } = info;

    // New image buffer
    const outData = Buffer.alloc(width * height * 4);

    // Find bounding box to crop later
    let minX = width, maxX = 0, minY = height, maxY = 0;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const idx = (y * width + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];

            // The background is pure white or very close. The stroke is slightly gray/off-white.
            // E.g., background might be 253-255. Outline might be 240-250.
            const avg = (r + g + b) / 3;

            // If it's darker than 252, it's part of the shape
            if (avg < 252) {
                // Let's make the shape white, and the alpha proportional to how dark it is
                // map 252 -> 0 alpha, 200 -> 255 alpha
                let alpha = (252 - avg) * 20;
                if (alpha > 255) alpha = 255;

                outData[idx] = 255; // R
                outData[idx + 1] = 255; // G
                outData[idx + 2] = 255; // B
                outData[idx + 3] = Math.min(255, Math.floor(alpha));

                if (alpha > 50) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            } else {
                outData[idx] = 0;
                outData[idx + 1] = 0;
                outData[idx + 2] = 0;
                outData[idx + 3] = 0;
            }
        }
    }

    // Create sharp image from extracted logo
    // We'll crop it to the bounding box (adding some padding)
    const pad = 20;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(width - 1, maxX + pad);
    maxY = Math.min(height - 1, maxY + pad);

    const croppedWidth = maxX - minX;
    const croppedHeight = maxY - minY;

    const croppedData = Buffer.alloc(croppedWidth * croppedHeight * 4);
    for (let y = 0; y < croppedHeight; y++) {
        for (let x = 0; x < croppedWidth; x++) {
            const srcIdx = ((y + minY) * width + (x + minX)) * 4;
            const dstIdx = (y * croppedWidth + x) * 4;
            croppedData[dstIdx] = outData[srcIdx];
            croppedData[dstIdx + 1] = outData[srcIdx + 1];
            croppedData[dstIdx + 2] = outData[srcIdx + 2];
            croppedData[dstIdx + 3] = outData[srcIdx + 3];
        }
    }

    const baseImage = sharp(croppedData, { raw: { width: croppedWidth, height: croppedHeight, channels: 4 } });

    // Let's add a colorful gradient glow to it!
    // We'll duplicate the image, blur it, tint it, and composite them.
    // Actually, tinting a purely transparent/white image requires some trickery in Sharp.
    // We'll just do it purely in raw buffer for a purple/blue glow:

    const glowData = Buffer.alloc(croppedWidth * croppedHeight * 4);
    for (let i = 0; i < croppedData.length; i += 4) {
        const a = croppedData[i + 3];
        // cyan/purple glow
        glowData[i] = 150; // R
        glowData[i + 1] = 50; // G
        glowData[i + 2] = 255; // B
        glowData[i + 3] = a; // A
    }

    const glowLayer = await sharp(glowData, { raw: { width: croppedWidth, height: croppedHeight, channels: 4 } })
        .blur(8)
        .png()
        .toBuffer();

    const glowLayer2 = await sharp(glowData, { raw: { width: croppedWidth, height: croppedHeight, channels: 4 } })
        .blur(15)
        .png()
        .toBuffer();

    const basePng = await baseImage.png().toBuffer();

    await sharp(glowLayer2)
        .composite([
            { input: glowLayer },
            { input: basePng } // The crisp white logo on top
        ])
        .png()
        .toFile('public/marko-logo-cutout.png');

    console.log('Saved public/marko-logo-cutout.png');
}

processLogo().catch(console.error);
