import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mobileDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(mobileDir, '..');
const iconsDir = path.join(rootDir, 'icons');
const assetsDir = path.join(mobileDir, 'assets');
const fontsDir = path.join(__dirname, 'fonts');

fs.mkdirSync(iconsDir, { recursive: true });
fs.mkdirSync(assetsDir, { recursive: true });

const svgBuffer = fs.readFileSync(path.join(rootDir, 'icon.svg'));
const fontFiles = fs.existsSync(fontsDir)
  ? fs.readdirSync(fontsDir)
      .filter((f) => f.endsWith('.ttf') || f.endsWith('.otf'))
      .map((f) => path.join(fontsDir, f))
  : [];

function renderSvgPng(size) {
  const resvg = new Resvg(svgBuffer, {
    fitTo: { mode: 'width', value: size },
    font: {
      fontFiles,
      loadSystemFonts: true,
      defaultFontFamily: 'Oswald',
    },
  });
  return resvg.render().asPng();
}

// Web & PWA icons
fs.writeFileSync(path.join(iconsDir, 'icon-512.png'), renderSvgPng(512));
fs.writeFileSync(path.join(iconsDir, 'icon-192.png'), renderSvgPng(192));
fs.writeFileSync(path.join(iconsDir, 'apple-touch-icon.png'), renderSvgPng(180));

// Maskable PWA icon (with extra safe-zone margin on #11130e background)
const innerMaskable = renderSvgPng(410);
await sharp({
  create: {
    width: 512,
    height: 512,
    channels: 4,
    background: '#11130e',
  },
})
  .composite([{ input: innerMaskable, gravity: 'center' }])
  .png()
  .toFile(path.join(iconsDir, 'icon-maskable-512.png'));

// Capacitor Assets (Android launcher + adaptive icon + splash)
const icon1024 = renderSvgPng(1024);
fs.writeFileSync(path.join(assetsDir, 'icon-only.png'), icon1024);

// Adaptive foreground needs ~66% safe zone centered on transparent canvas
const fgInner = renderSvgPng(720);
await sharp({
  create: {
    width: 1024,
    height: 1024,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  },
})
  .composite([{ input: fgInner, gravity: 'center' }])
  .png()
  .toFile(path.join(assetsDir, 'icon-foreground.png'));

await sharp({
  create: {
    width: 1024,
    height: 1024,
    channels: 4,
    background: '#11130e',
  },
})
  .png()
  .toFile(path.join(assetsDir, 'icon-background.png'));

const splashLogo = renderSvgPng(720);
await sharp({
  create: {
    width: 2732,
    height: 2732,
    channels: 4,
    background: '#11130e',
  },
})
  .composite([{ input: splashLogo, gravity: 'center' }])
  .png()
  .toFile(path.join(assetsDir, 'splash.png'));

fs.copyFileSync(path.join(assetsDir, 'splash.png'), path.join(assetsDir, 'splash-dark.png'));

console.log('Generated web icons and Capacitor Android assets.');
