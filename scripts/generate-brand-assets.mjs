import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const brandOutDir = path.join(publicDir, 'brand');
const brandKitDir = path.resolve(rootDir, '../brand-kit');

const DISPLAY_PATH =
  'M 395.01 162.95 C 399.73 155.88, 399.25 148.36, 394.29 141.46 C 363.89 99.23, 306.43 82.84, 249 94 C 166.99 109.94, 113 176, 111 260 C 109 344, 163.08 409.55, 251 426 C 274.98 430.49, 297.23 430.1, 317.79 423.75 C 322.31 422.36, 322.3 421.67, 318.38 419.02 C 300.44 406.91, 291.35 393.83, 290.26 381.43 C 289.73 375.37, 293.96 373.75, 299.61 376.01 C 325.43 386.32, 353.42 382.73, 377.6 367.61 C 382.34 364.65, 382.09 364.03, 376.52 363.56 C 341.35 360.57, 311.53 348.66, 285 330 C 259.13 311.81, 218.46 312.92, 201 282 C 181.21 246.95, 191 196, 229 170 C 264.29 145.85, 313.39 152.76, 347.45 182.71 C 352.81 187.43, 358.35 189.43, 365 186.83 C 378.49 181.54, 388.15 173.24, 395.01 162.95 Z M 336 125.5 A 13.5 13.5 0 1 0 336 152.5 A 13.5 13.5 0 1 0 336 125.5 Z M 280.01 112.25 C 282.12 108.66, 282.12 108.23, 279.1 110.03 C 262.22 120.06, 262.41 138.17, 281.02 148.12 C 284.13 149.78, 284.07 149.42, 281.63 146.05 C 274.18 135.77, 273.96 122.58, 280.01 112.25 Z';

const OPTICAL_PATH =
  'M 396.96 166.07 C 402.64 158.43, 402.06 149.91, 396.51 142.18 C 363.92 96.76, 303.02 78.43, 244 90 C 155.86 107.28, 99.98 176, 98 260 C 95.98 346, 154.04 413.79, 246 430 C 271.27 434.45, 294.9 434.13, 316.9 427.41 C 323.07 425.53, 323.03 424.55, 317.83 420.73 C 302.07 409.16, 293.53 397.24, 291.58 385.91 C 290.28 378.34, 295.73 376.26, 302.96 378.87 C 327.76 387.83, 355.31 384.39, 378.56 370.07 C 385.15 366.01, 384.73 365.03, 377.04 364.16 C 341.2 360.09, 312.09 348.18, 286 330 C 261.2 312.71, 223.21 312.43, 206 280 C 187.13 244.45, 198 198, 234 174 C 266.98 152.02, 313.38 156.88, 347.07 183.99 C 353.43 189.1, 359.84 191.37, 367.41 188.32 C 380.1 183.22, 389.95 175.52, 396.96 166.07 Z M 335 124.5 A 16.5 16.5 0 1 0 335 157.5 A 16.5 16.5 0 1 0 335 124.5 Z';

const FAVICON_PATH =
  'M 411.06 157.08 C 417.3 148.67, 416.67 139.31, 410.56 130.8 C 374.71 80.84, 307.72 60.67, 242.8 73.4 C 145.84 92.4, 84.37 168, 82.2 260.4 C 79.97 355, 143.84 429.57, 245 447.4 C 272.8 452.3, 298.79 451.94, 322.99 444.55 C 329.78 442.48, 329.74 441.4, 324.02 437.21 C 306.68 424.47, 297.28 411.37, 295.14 398.9 C 293.71 390.57, 299.7 388.29, 307.65 391.16 C 334.94 401.01, 365.24 397.23, 390.82 381.47 C 398.07 377.01, 397.6 375.93, 389.14 374.97 C 349.72 370.5, 317.7 357.4, 289 337.4 C 261.72 318.38, 219.94 318.07, 201 282.4 C 180.24 243.29, 192.2 192.2, 231.8 165.8 C 268.07 141.62, 319.12 146.97, 356.18 176.79 C 363.18 182.41, 370.23 184.9, 378.55 181.55 C 392.51 175.94, 403.34 167.47, 411.06 157.08 Z M 342.9 111.35 A 18.15 18.15 0 1 0 342.9 147.65 A 18.15 18.15 0 1 0 342.9 111.35 Z';

function makeMarkSvg(pathD, orbCx, orbR, fg, signal) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="64 64 384 384" width="384" height="384" fill="none" shape-rendering="geometricPrecision">
  <path fill-rule="evenodd" clip-rule="evenodd" d="${pathD}" fill="${fg}"/>
  <circle cx="${orbCx}" cy="256" r="${orbR}" fill="${signal}"/>
</svg>`;
}

function makeEmblemSvg(fg, signal, ringColor) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 148 148" width="148" height="148" fill="none" shape-rendering="geometricPrecision">
  <circle cx="74" cy="74" r="73.25" stroke="${ringColor}" stroke-width="1"/>
  <svg x="32" y="32" width="84" height="84" viewBox="64 64 384 384">
    <path fill-rule="evenodd" clip-rule="evenodd" d="${DISPLAY_PATH}" fill="${fg}"/>
    <circle cx="323" cy="256" r="40" fill="${signal}"/>
  </svg>
</svg>`;
}

function makeFaviconSvg({ pathD, orbCx, orbR, rx = 120 }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" fill="none" shape-rendering="geometricPrecision">
  <rect width="512" height="512" rx="${rx}" fill="#09090B"/>
  <path fill-rule="evenodd" clip-rule="evenodd" d="${pathD}" fill="#FAFAFA"/>
  <circle cx="${orbCx}" cy="256" r="${orbR}" fill="#E84A27"/>
</svg>`;
}

function packIco(entries) {
  const count = entries.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

  const dirEntries = [];
  let offset = 6 + count * 16;
  for (const { width, height, pngBuffer } of entries) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(width >= 256 ? 0 : width, 0);
    entry.writeUInt8(height >= 256 ? 0 : height, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(pngBuffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirEntries.push(entry);
    offset += pngBuffer.length;
  }
  return Buffer.concat([header, ...dirEntries, ...entries.map((e) => e.pngBuffer)]);
}

async function renderLinearPng(
  page,
  { svgStr, w, h, ss, sigmaPx, bgHex = null, opaqueBg = false }
) {
  const dataUri = `data:image/svg+xml;base64,${Buffer.from(svgStr, 'utf8').toString('base64')}`;
  const b64 = await page.evaluate(
    async ({ dataUri, w, h, ss, sigmaPx, bgHex, opaqueBg }) => {
      const toLin = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const c = i / 255;
        toLin[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      }
      const toSrgbF = (lin) => {
        if (lin <= 0) return 0;
        if (lin >= 1) return 255;
        const v = lin <= 0.0031308 ? lin * 12.92 : 1.055 * Math.pow(lin, 1 / 2.4) - 0.055;
        return Math.max(0, Math.min(255, v * 255));
      };

      const parseHex = (hex) => {
        const n = parseInt(hex.replace('#', ''), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      };
      const hasBg = Boolean(bgHex);
      const [bgR, bgG, bgB] = hasBg ? parseHex(bgHex) : [0, 0, 0];
      const bgLinR = toLin[bgR];
      const bgLinG = toLin[bgG];
      const bgLinB = toLin[bgB];

      const sw = w * ss;
      const sh = h * ss;
      const img = new Image();
      img.src = dataUri;
      await img.decode();

      const sc = document.createElement('canvas');
      sc.width = sw;
      sc.height = sh;
      const sctx = sc.getContext('2d', { willReadFrequently: true });
      if (opaqueBg && hasBg) {
        sctx.fillStyle = bgHex;
        sctx.fillRect(0, 0, sw, sh);
      } else {
        sctx.clearRect(0, 0, sw, sh);
      }
      sctx.drawImage(img, 0, 0, sw, sh);
      const sd = sctx.getImageData(0, 0, sw, sh).data;

      const linR = new Float32Array(sw * sh);
      const linG = new Float32Array(sw * sh);
      const linB = new Float32Array(sw * sh);
      const linA = new Float32Array(sw * sh);
      for (let i = 0; i < sw * sh; i++) {
        const a = sd[i * 4 + 3] / 255;
        linA[i] = a;
        linR[i] = toLin[sd[i * 4]] * a;
        linG[i] = toLin[sd[i * 4 + 1]] * a;
        linB[i] = toLin[sd[i * 4 + 2]] * a;
      }

      const supportPx = Math.max(0.5, sigmaPx * 3.0);
      const rad = Math.ceil(supportPx * ss);
      const s2 = 2 * sigmaPx * sigmaPx;

      // Separable horizontal pass: sw x sh -> w x sh
      const tmpR = new Float32Array(w * sh);
      const tmpG = new Float32Array(w * sh);
      const tmpB = new Float32Array(w * sh);
      const tmpA = new Float32Array(w * sh);
      for (let x = 0; x < w; x++) {
        const cx = (x + 0.5) * ss - 0.5;
        const x0 = Math.max(0, Math.floor(cx - rad));
        const x1 = Math.min(sw - 1, Math.ceil(cx + rad));
        const wts = [];
        let wSum = 0;
        for (let sx = x0; sx <= x1; sx++) {
          const dist = (sx - cx) / ss;
          const wt = Math.exp(-(dist * dist) / s2);
          wts.push([sx, wt]);
          wSum += wt;
        }
        for (let sy = 0; sy < sh; sy++) {
          let r = 0;
          let g = 0;
          let b = 0;
          let a = 0;
          const row = sy * sw;
          for (const [sx, wt] of wts) {
            const idx = row + sx;
            r += linR[idx] * wt;
            g += linG[idx] * wt;
            b += linB[idx] * wt;
            a += linA[idx] * wt;
          }
          const di = sy * w + x;
          tmpR[di] = r / wSum;
          tmpG[di] = g / wSum;
          tmpB[di] = b / wSum;
          tmpA[di] = a / wSum;
        }
      }

      // Separable vertical pass: w x sh -> w x h
      const dc = document.createElement('canvas');
      dc.width = w;
      dc.height = h;
      const dctx = dc.getContext('2d');
      const dst = dctx.createImageData(w, h);
      const out = dst.data;

      for (let y = 0; y < h; y++) {
        const cy = (y + 0.5) * ss - 0.5;
        const y0 = Math.max(0, Math.floor(cy - rad));
        const y1 = Math.min(sh - 1, Math.ceil(cy + rad));
        const wts = [];
        let wSum = 0;
        for (let sy = y0; sy <= y1; sy++) {
          const dist = (sy - cy) / ss;
          const wt = Math.exp(-(dist * dist) / s2);
          wts.push([sy, wt]);
          wSum += wt;
        }
        for (let x = 0; x < w; x++) {
          let r = 0;
          let g = 0;
          let b = 0;
          let a = 0;
          for (const [sy, wt] of wts) {
            const idx = sy * w + x;
            r += tmpR[idx] * wt;
            g += tmpG[idx] * wt;
            b += tmpB[idx] * wt;
            a += tmpA[idx] * wt;
          }
          const pmR = r / wSum;
          const pmG = g / wSum;
          const pmB = b / wSum;
          const cov = Math.max(0, Math.min(1, a / wSum));
          const di = (y * w + x) * 4;

          if (cov < 1e-4) {
            if (opaqueBg && hasBg) {
              out[di] = bgR;
              out[di + 1] = bgG;
              out[di + 2] = bgB;
              out[di + 3] = 255;
            }
            continue;
          }

          if (!hasBg) {
            // Standard linear-light premultiplied alpha (for rounded icons on unknown tab backgrounds)
            out[di] = Math.round(toSrgbF(pmR / cov));
            out[di + 1] = Math.round(toSrgbF(pmG / cov));
            out[di + 2] = Math.round(toSrgbF(pmB / cov));
            out[di + 3] = Math.max(0, Math.min(255, Math.round(cov * 255)));
            continue;
          }

          // Exact linear-light composite over known page background, then solve sRGB alpha
          const tgtR = toSrgbF(pmR + (1 - cov) * bgLinR);
          const tgtG = toSrgbF(pmG + (1 - cov) * bgLinG);
          const tgtB = toSrgbF(pmB + (1 - cov) * bgLinB);

          if (opaqueBg || cov > 0.999) {
            out[di] = Math.round(tgtR);
            out[di + 1] = Math.round(tgtG);
            out[di + 2] = Math.round(tgtB);
            out[di + 3] = 255;
          } else {
            let aMin = 0;
            for (const [t, b0] of [
              [tgtR, bgR],
              [tgtG, bgG],
              [tgtB, bgB],
            ]) {
              if (t > b0 && b0 < 255) aMin = Math.max(aMin, (t - b0) / (255 - b0));
              else if (t < b0 && b0 > 0) aMin = Math.max(aMin, (b0 - t) / b0);
            }
            const fgR = toSrgbF(pmR / cov);
            const fgG = toSrgbF(pmG / cov);
            const fgB = toSrgbF(pmB / cov);
            let num = 0;
            let den = 0;
            for (const [t, f, b0] of [
              [tgtR, fgR, bgR],
              [tgtG, fgG, bgG],
              [tgtB, fgB, bgB],
            ]) {
              const df = f - b0;
              num += (t - b0) * df;
              den += df * df;
            }
            let aSrgb = den > 1e-3 ? num / den : cov;
            aSrgb = Math.max(aMin, Math.min(1, aSrgb));
            if (aSrgb < 1 / 255) {
              out[di] = out[di + 1] = out[di + 2] = out[di + 3] = 0;
            } else {
              const aByte = Math.max(1, Math.min(255, Math.round(aSrgb * 255)));
              const aEff = aByte / 255;
              out[di] = Math.max(0, Math.min(255, Math.round(bgR + (tgtR - bgR) / aEff)));
              out[di + 1] = Math.max(0, Math.min(255, Math.round(bgG + (tgtG - bgG) / aEff)));
              out[di + 2] = Math.max(0, Math.min(255, Math.round(bgB + (tgtB - bgB) / aEff)));
              out[di + 3] = aByte;
            }
          }
        }
      }

      dctx.putImageData(dst, 0, 0);
      return dc.toDataURL('image/png').split(',')[1];
    },
    { dataUri, w, h, ss, sigmaPx, bgHex, opaqueBg }
  );

  return Buffer.from(b64, 'base64');
}

fs.mkdirSync(brandOutDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();

// 1. Page brand assets (1x / 2x / 3x / 4x exact DPR srcset with inverse-gamma linear-light AA)
const presets = [
  {
    name: 'koi-emblem-dark',
    base: 148,
    bgHex: '#09090B',
    svgStr: makeEmblemSvg('#F5F5F4', '#E84A27', '#222226'),
    scales: [
      { dpr: 1, ss: 8, sigma: 0.38 },
      { dpr: 2, ss: 4, sigma: 0.42 },
      { dpr: 3, ss: 4, sigma: 0.44 },
      { dpr: 4, ss: 3, sigma: 0.46 },
    ],
  },
  {
    name: 'koi-emblem-light',
    base: 148,
    bgHex: '#FFFFFF',
    svgStr: makeEmblemSvg('#0A0A0C', '#C93818', '#E6E6EA'),
    scales: [
      { dpr: 1, ss: 8, sigma: 0.38 },
      { dpr: 2, ss: 4, sigma: 0.42 },
      { dpr: 3, ss: 4, sigma: 0.44 },
      { dpr: 4, ss: 3, sigma: 0.46 },
    ],
  },
  {
    name: 'koi-nav-dark',
    base: 22,
    bgHex: '#09090B',
    svgStr: makeMarkSvg(OPTICAL_PATH, 328, 48, '#F5F5F4', '#E84A27'),
    scales: [
      { dpr: 1, ss: 16, sigma: 0.38 },
      { dpr: 2, ss: 12, sigma: 0.42 },
      { dpr: 3, ss: 8, sigma: 0.44 },
      { dpr: 4, ss: 8, sigma: 0.46 },
    ],
  },
  {
    name: 'koi-nav-light',
    base: 22,
    bgHex: '#FFFFFF',
    svgStr: makeMarkSvg(OPTICAL_PATH, 328, 48, '#0A0A0C', '#C93818'),
    scales: [
      { dpr: 1, ss: 16, sigma: 0.38 },
      { dpr: 2, ss: 12, sigma: 0.42 },
      { dpr: 3, ss: 8, sigma: 0.44 },
      { dpr: 4, ss: 8, sigma: 0.46 },
    ],
  },
  {
    name: 'koi-footer-dark',
    base: 16,
    bgHex: '#09090B',
    svgStr: makeMarkSvg(OPTICAL_PATH, 328, 48, '#8A8A94', '#E84A27'),
    scales: [
      { dpr: 1, ss: 16, sigma: 0.38 },
      { dpr: 2, ss: 12, sigma: 0.42 },
      { dpr: 3, ss: 8, sigma: 0.44 },
      { dpr: 4, ss: 8, sigma: 0.46 },
    ],
  },
  {
    name: 'koi-footer-light',
    base: 16,
    bgHex: '#FFFFFF',
    svgStr: makeMarkSvg(OPTICAL_PATH, 328, 48, '#63636E', '#C93818'),
    scales: [
      { dpr: 1, ss: 16, sigma: 0.38 },
      { dpr: 2, ss: 12, sigma: 0.42 },
      { dpr: 3, ss: 8, sigma: 0.44 },
      { dpr: 4, ss: 8, sigma: 0.46 },
    ],
  },
];

for (const preset of presets) {
  for (const { dpr, ss, sigma } of preset.scales) {
    const dim = preset.base * dpr;
    const png = await renderLinearPng(page, {
      svgStr: preset.svgStr,
      w: dim,
      h: dim,
      ss,
      sigmaPx: sigma,
      bgHex: preset.bgHex,
    });
    const outPath = path.join(brandOutDir, `${preset.name}-${dpr}x.png`);
    fs.writeFileSync(outPath, png);
  }
  console.log(`Generated ${preset.name}-{1..4}x.png`);
}

// 2. Linear-light Gaussian supersampled favicons (16, 32, 48, 64 + 4-frame ICO + touch/android)
const faviconSvg = makeFaviconSvg({ pathD: FAVICON_PATH, orbCx: 335.2, orbR: 52.8, rx: 120 });
const displaySquircleSvg = makeFaviconSvg({ pathD: DISPLAY_PATH, orbCx: 323, orbR: 40, rx: 112 });
const appleTouchSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" fill="none" shape-rendering="geometricPrecision">
  <rect width="512" height="512" fill="#09090B"/>
  <path fill-rule="evenodd" clip-rule="evenodd" d="${DISPLAY_PATH}" fill="#FAFAFA"/>
  <circle cx="323" cy="256" r="40" fill="#E84A27"/>
</svg>`;

const fav16 = await renderLinearPng(page, {
  svgStr: faviconSvg,
  w: 16,
  h: 16,
  ss: 32,
  sigmaPx: 0.38,
});
const fav32 = await renderLinearPng(page, {
  svgStr: faviconSvg,
  w: 32,
  h: 32,
  ss: 16,
  sigmaPx: 0.4,
});
const fav48 = await renderLinearPng(page, {
  svgStr: faviconSvg,
  w: 48,
  h: 48,
  ss: 12,
  sigmaPx: 0.42,
});
const fav64 = await renderLinearPng(page, {
  svgStr: faviconSvg,
  w: 64,
  h: 64,
  ss: 10,
  sigmaPx: 0.42,
});
const favIco = packIco([
  { width: 16, height: 16, pngBuffer: fav16 },
  { width: 32, height: 32, pngBuffer: fav32 },
  { width: 48, height: 48, pngBuffer: fav48 },
  { width: 64, height: 64, pngBuffer: fav64 },
]);
const apple180 = await renderLinearPng(page, {
  svgStr: appleTouchSvg,
  w: 180,
  h: 180,
  ss: 6,
  sigmaPx: 0.42,
  bgHex: '#09090B',
  opaqueBg: true,
});
const android192 = await renderLinearPng(page, {
  svgStr: displaySquircleSvg,
  w: 192,
  h: 192,
  ss: 6,
  sigmaPx: 0.42,
});
const android512 = await renderLinearPng(page, {
  svgStr: displaySquircleSvg,
  w: 512,
  h: 512,
  ss: 4,
  sigmaPx: 0.42,
});

fs.writeFileSync(path.join(publicDir, 'favicon.svg'), `${faviconSvg}\n`, 'utf8');
fs.writeFileSync(path.join(publicDir, 'favicon-16x16.png'), fav16);
fs.writeFileSync(path.join(publicDir, 'favicon-32x32.png'), fav32);
fs.writeFileSync(path.join(publicDir, 'favicon-48x48.png'), fav48);
fs.writeFileSync(path.join(publicDir, 'favicon-64x64.png'), fav64);
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), favIco);
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), apple180);
fs.writeFileSync(path.join(publicDir, 'android-chrome-192x192.png'), android192);
fs.writeFileSync(path.join(publicDir, 'android-chrome-512x512.png'), android512);
console.log('Generated linear-light Gaussian favicons in public/.');

// Keep sibling brand-kit favicons synced if present
if (fs.existsSync(path.join(brandKitDir, 'favicon'))) {
  fs.writeFileSync(
    path.join(brandKitDir, 'svg/yuzk-favicon-optical.svg'),
    `${faviconSvg}\n`,
    'utf8'
  );
  fs.writeFileSync(path.join(brandKitDir, 'favicon/favicon-16x16.png'), fav16);
  fs.writeFileSync(path.join(brandKitDir, 'favicon/favicon-32x32.png'), fav32);
  fs.writeFileSync(path.join(brandKitDir, 'favicon/favicon-48x48.png'), fav48);
  fs.writeFileSync(path.join(brandKitDir, 'favicon/favicon-64x64.png'), fav64);
  fs.writeFileSync(path.join(brandKitDir, 'favicon/favicon.ico'), favIco);
  fs.writeFileSync(path.join(brandKitDir, 'favicon/apple-touch-icon.png'), apple180);
  fs.writeFileSync(path.join(brandKitDir, 'favicon/android-chrome-192x192.png'), android192);
  fs.writeFileSync(path.join(brandKitDir, 'favicon/android-chrome-512x512.png'), android512);
  console.log('Synced linear-light Gaussian favicons to sibling brand-kit.');
}

await browser.close();
