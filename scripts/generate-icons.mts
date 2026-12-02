/**
 * Generates every KLAD icon/splash raster from the vector mascot.
 *   node scripts/generate-icons.mts
 */
import sharp from 'sharp';
import { mkdirSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { appIconSvg, iconBackgroundSvg, mascotSvg } from '../src/brand/mascotSvg.ts';

const root = new URL('..', import.meta.url).pathname;
const res = join(root, 'android/app/src/main/res');
const pub = join(root, 'public');
mkdirSync(pub, { recursive: true });

const png = (svg: string, size: number) => sharp(Buffer.from(svg), { density: 300 }).resize(size, size).png().toBuffer();

function rounded(svg: string, size: number, radius: number) {
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="#fff"/></svg>`);
  return sharp(Buffer.from(svg), { density: 300 })
    .resize(size, size)
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

const DENS: Record<string, number> = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

async function main() {
  // web / PWA icons
  writeFileSync(join(pub, 'icon-512.png'), await rounded(appIconSvg(512), 512, 112));
  writeFileSync(join(pub, 'icon-192.png'), await rounded(appIconSvg(192), 192, 42));
  writeFileSync(join(pub, 'icon-maskable-512.png'), await png(appIconSvg(512, { safeScale: 0.62 }), 512));
  writeFileSync(join(root, 'docs/icon.png'), await rounded(appIconSvg(1024), 1024, 224));

  if (!existsSync(res)) {
    console.log('android/ not found — generated web icons only');
    return;
  }
  for (const [d, k] of Object.entries(DENS)) {
    const dir = join(res, `mipmap-${d}`);
    mkdirSync(dir, { recursive: true });
    const legacy = Math.round(48 * k);
    const fg = Math.round(108 * k);
    writeFileSync(join(dir, 'ic_launcher.png'), await rounded(appIconSvg(legacy * 4), legacy, legacy * 0.22));
    writeFileSync(join(dir, 'ic_launcher_round.png'), await rounded(appIconSvg(legacy * 4), legacy, legacy / 2));
    // adaptive icon: the system masks to ~66% of the 108dp canvas
    writeFileSync(join(dir, 'ic_launcher_foreground.png'), await png(appIconSvg(fg * 4, { withBackground: false, safeScale: 0.56 }), fg));
    writeFileSync(join(dir, 'ic_launcher_background.png'), await png(iconBackgroundSvg(fg * 4), fg));
  }
  const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
  writeFileSync(join(res, 'mipmap-anydpi-v26/ic_launcher.xml'), adaptive);
  writeFileSync(join(res, 'mipmap-anydpi-v26/ic_launcher_round.xml'), adaptive);

  // splash screens (pre-Android 12 and the web fallback)
  const mascot = mascotSvg({ id: 'sp', shadow: true });
  for (const dir of readdirSync(res).filter((d) => d.startsWith('drawable'))) {
    const file = join(res, dir, 'splash.png');
    if (!existsSync(file)) continue;
    const meta = await sharp(file).metadata();
    const w = meta.width!;
    const h = meta.height!;
    const m = Math.round(Math.min(w, h) * 0.38);
    const art = await sharp(Buffer.from(mascot), { density: 300 }).resize(m, m).png().toBuffer();
    await sharp({ create: { width: w, height: h, channels: 4, background: '#FFF8EC' } })
      .composite([
        { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><circle cx="${w * 0.08}" cy="${h * 0.06}" r="${Math.min(w, h) * 0.32}" fill="#B5E61D"/><circle cx="${w * 0.95}" cy="${h * 0.97}" r="${Math.min(w, h) * 0.24}" fill="#8FB3FF"/></svg>`) },
        { input: art, left: Math.round((w - m) / 2), top: Math.round((h - m) / 2) },
      ])
      .png()
      .toFile(file + '.tmp');
    const { renameSync } = await import('node:fs');
    renameSync(file + '.tmp', file);
  }
  console.log('Icons and splash screens generated.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
