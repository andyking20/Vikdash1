
const { Jimp } = require('jimp');
async function main() {
  const img = await Jimp.read('C:/Users/anike/.gemini/antigravity/brain/719d548f-027e-40b2-a49e-02d3e7c7c808/media__1772914973634.jpg');
  img.scan(0, 0, img.bitmap.width, img.bitmap.height, function (x, y, idx) {
    const r = this.bitmap.data[idx];
    const g = this.bitmap.data[idx+1];
    const b = this.bitmap.data[idx+2];
    if(r < 25 && g < 25 && b < 25) {
      this.bitmap.data[idx+3] = 0; // set alpha to 0
    }
  });
  await img.write('public/m-logo.png');
  console.log('done');
}
main();
