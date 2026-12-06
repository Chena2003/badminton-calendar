const { writeFile } = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const outputDir = '_public/badminton';
const source = path.join(outputDir, 'logo.png');
const background = '#218a3d';

async function generateIcons() {
  const { default: pngToIco } = await import('png-to-ico');
  const artwork = await sharp(source).trim().png().toBuffer();
  const icon = (size, inset = Math.max(1, Math.round(size / 16))) =>
    sharp(artwork)
      .resize(size - 2 * inset, size - 2 * inset, { fit: 'contain', background })
      .extend({ top: inset, bottom: inset, left: inset, right: inset, background })
      .flatten({ background })
      .png();

  for (const [name, size] of [
    ['android-chrome-192x192.png', 192],
    ['android-chrome-512x512.png', 512],
    ['apple-touch-icon.png', 180],
  ]) {
    await icon(size).toFile(path.join(outputDir, name));
  }

  await icon(512, 110).toFile(path.join(outputDir, 'maskable_icon_x512.png'));

  const frames = await Promise.all(
    [16, 32, 48, 256].map((size) => icon(size).toBuffer()),
  );
  await writeFile(path.join(outputDir, 'favicon.ico'), await pngToIco(frames));
}

generateIcons().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
