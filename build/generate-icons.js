const { writeFile } = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const outputDir = '_public/badminton';
const source = path.join(outputDir, 'logo.png');
const background = '#218a3d';

function calendarCanvas(size) {
  // The calendar frame spans x=180..809 and y=204..799 in the source PNG.
  return sharp({ create: { width: size, height: size, channels: 3, background } })
    .composite([{ input: source, left: size / 2 - 495, top: size / 2 - 502 }])
    .png()
    .toBuffer();
}

async function generateIcons() {
  const { default: pngToIco } = await import('png-to-ico');
  await sharp(source).trim({ threshold: 0 }).png().toFile('src/components/Logo/header-logo.png');

  const standard = await calendarCanvas(1120);
  for (const [name, size] of [
    ['android-chrome-192x192.png', 192],
    ['android-chrome-512x512.png', 512],
    ['apple-touch-icon.png', 180],
  ]) {
    await sharp(standard).resize(size).toFile(path.join(outputDir, name));
  }

  // Extra space keeps the shuttlecock inside the maskable icon's safe circle.
  const maskable = await calendarCanvas(1320);
  await sharp(maskable).resize(512).toFile(path.join(outputDir, 'maskable_icon_x512.png'));

  const artwork = await sharp(source).trim().png().toBuffer();
  const icon = (size, inset = Math.max(1, Math.round(size / 16))) =>
    sharp(artwork)
      .resize(size - 2 * inset, size - 2 * inset, { fit: 'contain', background })
      .extend({ top: inset, bottom: inset, left: inset, right: inset, background })
      .flatten({ background })
      .png();

  const frames = await Promise.all(
    [16, 32, 48, 256].map((size) => icon(size).toBuffer()),
  );
  await writeFile(path.join(outputDir, 'favicon.ico'), await pngToIco(frames));
}

generateIcons().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
