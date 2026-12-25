const { writeFile } = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const outputDir = '_public/badminton';
const source = path.join(outputDir, 'logo.png');
const background = '#218a3d';

async function generateIcons() {
  const { default: pngToIco } = await import('png-to-ico');

  // _public/badminton/logo.png is the 1024x1024 centered-calendar master on #218a3d.
  for (const [name, size] of [
    ['android-chrome-192x192.png', 192],
    ['android-chrome-512x512.png', 512],
    ['apple-touch-icon.png', 180],
  ]) {
    await sharp(source).resize(size, size).png().toFile(path.join(outputDir, name));
  }

  // Add safe-zone padding (~18% total expansion, matching 1320/1120) so the shuttlecock
  // stays inside Android's circular maskable icon safe area.
  const maskablePad = 92;
  await sharp(source)
    .extend({
      top: maskablePad,
      bottom: maskablePad,
      left: maskablePad,
      right: maskablePad,
      background,
    })
    .resize(512, 512)
    .png()
    .toFile(path.join(outputDir, 'maskable_icon_x512.png'));

  const frames = await Promise.all(
    [16, 32, 48, 256].map((size) =>
      sharp(source).resize(size, size).flatten({ background }).png().toBuffer(),
    ),
  );
  await writeFile(path.join(outputDir, 'favicon.ico'), await pngToIco(frames));
}

generateIcons().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
