import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CARDS_DIR = path.join(__dirname, 'cards');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const AVATAR_PATH = path.join(__dirname, 'avatar.jpg');
const AVATAR_MP4_PATH = path.join(__dirname, 'avatar.mp4');
const AVATAR_FRAMES_DIR = path.join(__dirname, 'avatar-frames');
const FONT_REG_PATH = path.join(__dirname, 'fonts', 'JetBrainsMono-Regular.ttf');
const FONT_BOLD_PATH = path.join(__dirname, 'fonts', 'JetBrainsMono-Bold.ttf');

// Bold 7x11 block-square font (2px strokes, rounded corners) for crisp contribution-square header
const PIXEL_FONT_7X11 = {
  A: ['0011100','0111110','1100011','1100011','1100011','1111111','1111111','1100011','1100011','1100011','1100011'],
  B: ['1111110','1111111','1100011','1100011','1111110','1111110','1100011','1100011','1100011','1111111','1111110'],
  C: ['0111110','1111111','1100011','1100000','1100000','1100000','1100000','1100000','1100011','1111111','0111110'],
  D: ['1111100','1111110','1100011','1100011','1100011','1100011','1100011','1100011','1100011','1111110','1111100'],
  E: ['1111111','1111111','1100000','1100000','1111110','1111110','1100000','1100000','1100000','1111111','1111111'],
  F: ['1111111','1111111','1100000','1100000','1111110','1111110','1100000','1100000','1100000','1100000','1100000'],
  G: ['0111110','1111111','1100011','1100000','1100000','1101111','1101111','1100011','1100011','1111111','0111110'],
  H: ['1100011','1100011','1100011','1100011','1111111','1111111','1100011','1100011','1100011','1100011','1100011'],
  I: ['1111111','1111111','0011100','0011100','0011100','0011100','0011100','0011100','0011100','1111111','1111111'],
  J: ['0011111','0011111','0000110','0000110','0000110','0000110','0000110','1100110','1100110','1111110','0111100'],
  K: ['1100011','1100110','1101100','1111000','1110000','1111000','1101100','1100110','1100011','1100011','1100011'],
  L: ['1100000','1100000','1100000','1100000','1100000','1100000','1100000','1100000','1100000','1111111','1111111'],
  M: ['1100011','1110111','1111111','1101011','1101011','1100011','1100011','1100011','1100011','1100011','1100011'],
  N: ['1100011','1110011','1111011','1111111','1101111','1100111','1100011','1100011','1100011','1100011','1100011'],
  O: ['0111110','1111111','1100011','1100011','1100011','1100011','1100011','1100011','1100011','1111111','0111110'],
  P: ['1111110','1111111','1100011','1100011','1100011','1111111','1111110','1100000','1100000','1100000','1100000'],
  Q: ['0111110','1111111','1100011','1100011','1100011','1100011','1100011','1101011','1100111','1111110','0111101'],
  R: ['1111110','1111111','1100011','1100011','1111111','1111110','1101100','1100110','1100011','1100011','1100011'],
  S: ['0111111','1111111','1100000','1100000','1111110','0111111','0000011','0000011','1100011','1111111','1111110'],
  T: ['1111111','1111111','0011100','0011100','0011100','0011100','0011100','0011100','0011100','0011100','0011100'],
  U: ['1100011','1100011','1100011','1100011','1100011','1100011','1100011','1100011','1100011','1111111','0111110'],
  V: ['1100011','1100011','1100011','1100011','1100011','1100011','1100011','0110110','0111110','0011100','0011100'],
  W: ['1100011','1100011','1100011','1100011','1100011','1101011','1101011','1111111','1110111','1100011','1100011'],
  X: ['1100011','1100011','0110110','0111110','0011100','0011100','0111110','0110110','1100011','1100011','1100011'],
  Y: ['1100011','1100011','1100011','0110110','0111110','0011100','0011100','0011100','0011100','0011100','0011100'],
  Z: ['1111111','1111111','0000111','0001110','0011100','0011100','0111000','1110000','1110000','1111111','1111111'],
  '0': ['0111110','1111111','1100111','1101111','1111011','1110011','1100011','1100011','1100011','1111111','0111110'],
  '1': ['0011100','0111100','1111100','0011100','0011100','0011100','0011100','0011100','0011100','1111111','1111111'],
  '2': ['0111110','1111111','1100011','0000011','0000110','0011100','0111000','1110000','1100000','1111111','1111111'],
  '3': ['1111110','1111111','0000011','0000011','0111110','0111110','0000011','0000011','1100011','1111111','1111110'],
  '4': ['0001110','0011110','0110110','1100110','1100110','1111111','1111111','0000110','0000110','0000110','0000110'],
  '5': ['1111111','1111111','1100000','1100000','1111110','1111111','0000011','0000011','1100011','1111111','0111110'],
  '6': ['0111110','1111111','1100000','1100000','1111110','1111111','1100011','1100011','1100011','1111111','0111110'],
  '7': ['1111111','1111111','0000011','0000110','0001100','0011100','0011000','0011000','0011000','0011000','0011000'],
  '8': ['0111110','1111111','1100011','1100011','0111110','0111110','1100011','1100011','1100011','1111111','0111110'],
  '9': ['0111110','1111111','1100011','1100011','1111111','0111111','0000011','0000011','1100011','1111111','0111110'],
  '-': ['0000000','0000000','0000000','0000000','1111111','1111111','0000000','0000000','0000000','0000000','0000000'],
  '_': ['0000000','0000000','0000000','0000000','0000000','0000000','0000000','0000000','0000000','1111111','1111111'],
  ' ': ['0000000','0000000','0000000','0000000','0000000','0000000','0000000','0000000','0000000','0000000','0000000']
};

const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000']
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncate(str, max) {
  const s = String(str ?? '');
  return s.length > max ? s.slice(0, max - 3) + '...' : s;
}

function wrapLines(text, maxChars = 48, maxLines = 3) {
  const words = String(text ?? '').trim().split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ' ' + w;
    } else {
      lines.push(current);
      current = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (lines.length < maxLines && current) {
    const usedCount = lines.join(' ').split(/\s+/).filter(Boolean).length;
    const remaining = words.slice(usedCount).join(' ');
    lines.push(truncate(remaining, maxChars));
  }
  return lines.slice(0, maxLines);
}

function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function seededRandom(seed) {
  let x = seed >>> 0;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function lerpColor(c1, c2, t) {
  const [r1, g1, b1] = hexToRgb(c1);
  const [r2, g2, b2] = hexToRgb(c2);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

function make7Shades(palette) {
  const [s0, s1, s2, s3, s4] = palette.squares;
  return [s0, s1, lerpColor(s1, s2, 0.5), s2, lerpColor(s2, s3, 0.5), s3, s4];
}

function findSimpleIcon(name) {
  const normalized = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (normalized === 'java') return null; // use dedicated coffee-cup vector for Java
  const aliases = {
    nodejs: 'nodedotjs',
    nextjs: 'nextdotjs',
    tailwindcss: 'tailwindcss',
    githubactions: 'githubactions',
    postgres: 'postgresql',
    postgresql: 'postgresql',
    email: 'gmail'
  };
  const target = aliases[normalized] || normalized;
  for (const key of Object.keys(simpleIcons)) {
    const icon = simpleIcons[key];
    if (!icon || typeof icon !== 'object' || !icon.slug) continue;
    if (icon.slug === target || icon.title.toLowerCase().replace(/[^a-z0-9]/g, '') === target) {
      return icon;
    }
  }
  return null;
}

function customIconSvg(name, color) {
  const n = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (n === 'java') {
    return `<g fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M9 3c0 1.4 1.5 1.8 1.5 3.2M13 2.5c0 1.4 1.5 1.8 1.5 3.2"/>
      <path d="M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-4z"/>
      <path d="M16 11h2a2 2 0 0 1 0 4h-2"/>
      <path d="M4 21h14"/>
    </g>`;
  }
  if (n.includes('mail') || n.includes('email')) {
    return `<path d="M3 6h18v12H3z M3 7l9 6 9-6" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return `<path d="M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z" fill="none" stroke="${color}" stroke-width="1.8"/>`;
}

function headerMiniBar(palette, x, y) {
  return `<g transform="translate(${x}, ${y})">
    ${palette.squares.map((c, i) => `<rect x="${i * 12}" y="0" width="9" height="9" rx="2" fill="${c}" class="mini-sq" style="animation-delay:${(i * 0.15).toFixed(2)}s"/>`).join('')}
  </g>`;
}

function sampleBadge(palette, x, y, show, label = 'Sample data') {
  if (!show) return '';
  const w = label.length * 7 + 22;
  return `<g transform="translate(${x - w}, ${y})">
    <rect x="0" y="0" width="${w}" height="22" rx="6" fill="${palette.tile || palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <text x="${w / 2}" y="15" text-anchor="middle" font-size="10" font-weight="700" fill="${palette.secondary}">${esc(label)}</text>
  </g>`;
}

function buildSampleCalendar() {
  const rng = seededRandom(42);
  const weeks = [];
  const end = new Date('2026-12-24T00:00:00Z');
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 52 * 7 - start.getUTCDay());
  let totalContributions = 0;
  for (let w = 0; w < 53; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(start);
      dt.setUTCDate(start.getUTCDate() + w * 7 + d);
      if (dt > end) continue;
      const r = rng();
      const count = r < 0.4 ? 0 : r < 0.7 ? 2 : r < 0.9 ? 5 : 9;
      totalContributions += count;
      const level = count === 0 ? 'NONE' : count <= 2 ? 'FIRST_QUARTILE' : count <= 5 ? 'SECOND_QUARTILE' : 'THIRD_QUARTILE';
      days.push({ date: dt.toISOString().slice(0, 10), contributionCount: count, contributionLevel: level });
    }
    weeks.push({ contributionDays: days });
  }
  return { totalContributions, weeks };
}

function buildSampleData() {
  return {
    isSample: true,
    followers: 0,
    stats: { commits: 42, prs: 4, issues: 2, stars: 12, repos: 6 },
    calendar: buildSampleCalendar(),
    languages: [
      { name: 'Java', size: 380000 },
      { name: 'Python', size: 310000 },
      { name: 'Rust', size: 210000 },
      { name: 'Lua', size: 100000 }
    ],
    recentCommits: []
  };
}

async function imageToGrid(imgPath) {
  const SIZE = 40;
  const meta = await sharp(imgPath).metadata();
  const minDim = Math.min(meta.width || 400, meta.height || 400);
  const left = Math.max(0, Math.floor(((meta.width || minDim) - minDim) / 2));
  const top = Math.max(0, Math.floor(((meta.height || minDim) - minDim) * 0.25));

  const { data } = await sharp(imgPath)
    .extract({ left, top, width: minDim, height: minDim })
    .resize(SIZE, SIZE, { fit: 'cover' })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const corners = [data[0], data[SIZE - 1], data[(SIZE - 1) * SIZE], data[SIZE * SIZE - 1]];
  const bgAvg = corners.reduce((a, b) => a + b, 0) / 4;

  const grid = new Array(SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) {
    const lum = data[i];
    if (Math.abs(lum - bgAvg) < 18 && bgAvg > 200) {
      grid[i] = 0;
    } else {
      const darkness = 1 - lum / 255;
      grid[i] = Math.max(1, Math.min(6, Math.ceil(darkness * 6)));
    }
  }
  return grid;
}

async function loadAvatarFrames() {
  const SIZE = 40;
  // 1. Prefer pre-extracted frames if already present (e.g. on GitHub Actions without ffmpeg)
  try {
    const existing = (await fs.readdir(AVATAR_FRAMES_DIR))
      .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
      .sort()
      .slice(0, 16);
    if (existing.length > 0) {
      return await Promise.all(existing.map((f) => imageToGrid(path.join(AVATAR_FRAMES_DIR, f))));
    }
  } catch { /* no frames dir yet */ }

  // 2. Otherwise extract up to 16 evenly-spaced frames from avatar.mp4 if ffmpeg is available
  try {
    await fs.access(AVATAR_MP4_PATH);
    try {
      execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
      const tmpFramesDir = path.join(__dirname, '_tmp_frames');
      await fs.rm(tmpFramesDir, { recursive: true, force: true });
      await fs.mkdir(tmpFramesDir, { recursive: true });
      let fps = 6;
      try {
        const durOut = execFileSync('ffprobe', [
          '-v', 'error', '-show_entries', 'format=duration',
          '-of', 'default=noprint_wrappers=1:nokey=1', AVATAR_MP4_PATH
        ], { encoding: 'utf8' }).trim();
        const dur = parseFloat(durOut);
        if (Number.isFinite(dur) && dur > 0.5) {
          fps = Math.max(0.5, 16 / dur);
        }
      } catch { /* fallback */ }
      execFileSync('ffmpeg', [
        '-y', '-i', AVATAR_MP4_PATH,
        '-vf', `fps=${fps.toFixed(4)},scale=200:200:force_original_aspect_ratio=increase,crop=200:200`,
        '-frames:v', '16',
        path.join(tmpFramesDir, 'frame-%02d.png')
      ], { stdio: 'ignore' });
      await fs.rm(AVATAR_FRAMES_DIR, { recursive: true, force: true });
      await fs.rename(tmpFramesDir, AVATAR_FRAMES_DIR);
      const files = (await fs.readdir(AVATAR_FRAMES_DIR))
        .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
        .sort()
        .slice(0, 16);
      if (files.length > 0) {
        return await Promise.all(files.map((f) => imageToGrid(path.join(AVATAR_FRAMES_DIR, f))));
      }
    } catch { /* ffmpeg unavailable */ }
  } catch { /* no avatar.mp4 */ }

  // 3. Fallback to single avatar.jpg
  try {
    await fs.access(AVATAR_PATH);
    return [await imageToGrid(AVATAR_PATH)];
  } catch {
    return [Array.from({ length: SIZE * SIZE }, (_, i) => {
      const x = (i % SIZE) - 20;
      const y = Math.floor(i / SIZE) - 20;
      return x * x + y * y < 140 ? 4 : 0;
    })];
  }
}

async function embedFonts(fontRegBuf, fontBoldBuf, text) {
  const uniqueChars = [...new Set((text + ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,:-_()[]/%#+->↗$&@·').split(''))].join('');
  const [regSub, boldSub] = await Promise.all([
    subsetFont(fontRegBuf, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(fontBoldBuf, uniqueChars, { targetFormat: 'woff2' })
  ]);
  return `
    @font-face {
      font-family: 'JBMono';
      font-style: normal;
      font-weight: 400;
      src: url(data:font/woff2;base64,${regSub.toString('base64')}) format('woff2');
    }
    @font-face {
      font-family: 'JBMono';
      font-style: normal;
      font-weight: 700;
      src: url(data:font/woff2;base64,${boldSub.toString('base64')}) format('woff2');
    }
  `;
}

function wrapSvg({ width, height, palette, fontCss, styles, body, label = '' }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}">
  <defs>
    <style>
      ${fontCss}
      * { box-sizing: border-box; }
      text { font-family: 'JBMono', monospace; }
      @keyframes miniPulse {
        0%, 100% { opacity: 0.45; }
        50% { opacity: 1; }
      }
      .mini-sq { animation: miniPulse 3s ease-in-out infinite; }
      ${styles}
    </style>
  </defs>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="16" fill="${palette.card}" stroke="${palette.border}" stroke-width="2"/>
  ${body}
</svg>`;
}

function fmtShortDate(iso) {
  if (!iso) return '';
  const dt = new Date(iso + 'T00:00:00Z');
  const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${m[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`;
}

function computeStreaks(calendar) {
  const days = (calendar.weeks || []).flatMap((w) => w.contributionDays || []);
  let longest = { len: 0, start: '', end: '', dates: new Set() };
  let curLen = 0;
  let curStart = '';
  let curDates = [];

  for (const d of days) {
    if (d.contributionCount > 0) {
      if (curLen === 0) curStart = d.date;
      curLen++;
      curDates.push(d.date);
      if (curLen > longest.len) {
        longest = { len: curLen, start: curStart, end: d.date, dates: new Set(curDates) };
      }
    } else {
      curLen = 0;
      curStart = '';
      curDates = [];
    }
  }

  let current = { len: 0, start: '', end: '' };
  for (let i = days.length - 1; i >= 0; i--) {
    const d = days[i];
    if (d.contributionCount > 0) {
      if (current.len === 0) current.end = d.date;
      current.start = d.date;
      current.len++;
    } else if (i < days.length - 1) {
      break;
    }
  }

  const firstDate = days[0]?.date || '';
  const lastDate = days[days.length - 1]?.date || '';
  return { days, longest, current, total: calendar.totalContributions || 0, firstDate, lastDate };
}

function renderHeader(config, mode, palette, avatarFrames, fontCss) {
  const W = 1280;
  const H = 420;
  const shades = make7Shades(palette);
  const cell = 7.6;
  const gap = 1.0;
  const step = cell + gap;
  const startX = 46;
  const startY = 40;

  let avatarRects = `<rect x="34" y="28" width="366" height="366" rx="14" fill="${palette.tile || palette.squares[0]}" stroke="${palette.border}" stroke-width="1.5"/>`;
  let avatarCss = '';

  if (avatarFrames.length > 1) {
    for (let r = 0; r < 40; r++) {
      for (let c = 0; c < 40; c++) {
        const x = (startX + c * step).toFixed(1);
        const y = (startY + r * step).toFixed(1);
        avatarRects += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="1.8" fill="${shades[0]}"/>`;
      }
    }
    const n = avatarFrames.length;
    const dur = (n * 0.22).toFixed(2);
    avatarCss += `.av-f { opacity: 0; }\n`;
    avatarFrames.forEach((grid, fi) => {
      let frameBody = '';
      for (let r = 0; r < 40; r++) {
        for (let c = 0; c < 40; c++) {
          const idx = grid[r * 40 + c];
          if (idx === 0) continue;
          const fill = mode === 'dark' ? shades[Math.min(6, idx + 1)] : shades[idx];
          const x = (startX + c * step).toFixed(1);
          const y = (startY + r * step).toFixed(1);
          frameBody += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="1.8" fill="${fill}"/>`;
        }
      }
      avatarRects += `<g class="av-f av-f${fi}">${frameBody}</g>`;
      const pStart = (fi / n) * 100;
      const pEnd = ((fi + 1) / n) * 100;
      let kf = '';
      if (fi === 0) {
        kf = `0%, ${(pEnd - 0.01).toFixed(2)}% { opacity: 1; } ${pEnd.toFixed(2)}%, 100% { opacity: 0; }`;
      } else if (fi === n - 1) {
        kf = `0%, ${(pStart - 0.01).toFixed(2)}% { opacity: 0; } ${pStart.toFixed(2)}%, 100% { opacity: 1; }`;
      } else {
        kf = `0%, ${(pStart - 0.01).toFixed(2)}% { opacity: 0; } ${pStart.toFixed(2)}%, ${(pEnd - 0.01).toFixed(2)}% { opacity: 1; } ${pEnd.toFixed(2)}%, 100% { opacity: 0; }`;
      }
      avatarCss += `@keyframes avF${fi} { ${kf} }\n.av-f${fi} { animation: avF${fi} ${dur}s linear infinite; }\n`;
    });
  } else {
    const avatarGrid = avatarFrames[0];
    for (let r = 0; r < 40; r++) {
      for (let c = 0; c < 40; c++) {
        const idx = avatarGrid[r * 40 + c];
        const fill = mode === 'dark' && idx > 0 ? shades[Math.min(6, idx + 1)] : shades[idx];
        const x = (startX + c * step).toFixed(1);
        const y = (startY + r * step).toFixed(1);
        const delay = ((r + c) * 0.018).toFixed(3);
        avatarRects += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="1.8" fill="${fill}" class="av-sq" style="animation-delay:${delay}s"/>`;
      }
    }
    avatarCss = `
      @keyframes avPop {
        0%, 8% { opacity: 0.2; transform: scale(0.7); }
        18%, 85% { opacity: 1; transform: scale(1); }
        94%, 100% { opacity: 0.2; transform: scale(0.7); }
      }
      .av-sq { transform-box: fill-box; transform-origin: center; animation: avPop 12s ease-in-out infinite both; }
    `;
  }

  // Square-native 7x11 bold italic contribution-grid name with square-row glitch & light sweep
  const rawName = (config.headerName || config.username || 'DEV').toUpperCase().slice(0, 7);
  const cols = 60;
  const rows = 13;
  const nCell = 11.1;
  const nGap = 2.4;
  const nStep = nCell + nGap;
  const nStartX = 432;
  const nStartY = 76;
  const rng = seededRandom(1337);

  const namePixels = new Set();
  const maxSlant = 3;
  const totalNameCols = rawName.length * 9 - 2 + maxSlant;
  const colOffset = Math.max(1, Math.floor((cols - totalNameCols) / 2));

  for (let chIdx = 0; chIdx < rawName.length; chIdx++) {
    const glyph = PIXEL_FONT_7X11[rawName[chIdx]] || PIXEL_FONT_7X11[' '];
    for (let gr = 0; gr < 11; gr++) {
      const slant = Math.round(((10 - gr) / 10) * maxSlant);
      for (let gc = 0; gc < 7; gc++) {
        if (glyph[gr][gc] === '1') {
          namePixels.add(`${gr + 1}:${colOffset + chIdx * 9 + gc + slant}`);
        }
      }
    }
  }

  const highlightColor = mode === 'dark' ? '#FFE4E6' : '#FFF8F6';
  let nameRects = '';
  for (let r = 0; r < rows; r++) {
    let rowRects = '';
    for (let c = 0; c < cols; c++) {
      const isName = namePixels.has(`${r}:${c}`);
      const x = (nStartX + c * nStep).toFixed(1);
      const y = (nStartY + r * nStep).toFixed(1);
      const bgRand = rng();
      const bgFill = bgRand < 0.72 ? palette.squares[0] : bgRand < 0.91 ? palette.squares[1] : palette.squares[2];
      if (isName) {
        const delay = (c * 0.022).toFixed(3);
        const sweepDelay = (c * 0.032 + r * 0.025).toFixed(3);
        const isEdge = !namePixels.has(`${r - 1}:${c}`) || !namePixels.has(`${r + 1}:${c}`) || !namePixels.has(`${r}:${c - 1}`) || !namePixels.has(`${r}:${c + 1}`);
        const baseShade = isEdge ? palette.squares[3] : palette.squares[4];
        rowRects += `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="2.5" fill="${bgFill}"/>`;
        rowRects += `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="2.5" fill="${baseShade}" class="nm-sq" style="animation-delay:${delay}s"/>`;
        if (!isEdge) {
          rowRects += `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="2.5" fill="${highlightColor}" class="nm-sweep" style="animation-delay:${sweepDelay}s"/>`;
        }
        // Occasional cyan glitch accent square on letter edges during glitch burst
        if (isEdge && (r + c) % 5 === 0) {
          rowRects += `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="2.5" fill="#00F0FF" class="nm-gl-px"/>`;
        }
      } else {
        const twinkle = bgRand > 0.85 ? ` class="bg-sq" style="animation-delay:${((r * 0.3 + c * 0.11) % 4).toFixed(2)}s"` : '';
        rowRects += `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="2.5" fill="${bgFill}"${twinkle}/>`;
      }
    }
    const rowGroupClass = r === 2 || r === 3 ? 'gr-l' : r === 6 || r === 7 ? 'gr-r' : r === 9 || r === 10 ? 'gr-l2' : '';
    nameRects += rowGroupClass ? `<g class="${rowGroupClass}">${rowRects}</g>` : `<g>${rowRects}</g>`;
  }

  const styles = `
    ${avatarCss}
    @keyframes bgPulse {
      0%, 100% { opacity: 0.45; }
      50% { opacity: 1; }
    }
    @keyframes nmLight {
      0%, 4% { opacity: 0; }
      14%, 92% { opacity: 1; }
      98%, 100% { opacity: 0; }
    }
    @keyframes nmSweep {
      0%, 16% { opacity: 0; }
      26% { opacity: 0.85; }
      38%, 88% { opacity: 0.35; }
      96%, 100% { opacity: 0; }
    }
    @keyframes grLeft {
      0%, 62%, 82%, 100% { transform: translateX(0); }
      65% { transform: translateX(-14px); }
      68% { transform: translateX(7px); }
      72% { transform: translateX(-14px); }
      76% { transform: translateX(0); }
      79% { transform: translateX(-7px); }
    }
    @keyframes grRight {
      0%, 62%, 82%, 100% { transform: translateX(0); }
      66% { transform: translateX(14px); }
      70% { transform: translateX(-7px); }
      74% { transform: translateX(14px); }
      78% { transform: translateX(7px); }
    }
    @keyframes grLeft2 {
      0%, 64%, 84%, 100% { transform: translateX(0); }
      68% { transform: translateX(-10px); }
      73% { transform: translateX(10px); }
      78% { transform: translateX(-7px); }
    }
    @keyframes glPx {
      0%, 63%, 83%, 100% { opacity: 0; }
      66%, 69% { opacity: 0.85; }
      70%, 73% { opacity: 0; }
      74%, 78% { opacity: 0.75; }
    }
    .bg-sq { animation: bgPulse 4s ease-in-out infinite; }
    .nm-sq { animation: nmLight 10s ease-in-out infinite both; }
    .nm-sweep { animation: nmSweep 10s ease-in-out infinite both; }
    .gr-l { animation: grLeft 5s steps(1, end) infinite; }
    .gr-r { animation: grRight 5s steps(1, end) infinite; }
    .gr-l2 { animation: grLeft2 5s steps(1, end) infinite; }
    .nm-gl-px { opacity: 0; animation: glPx 5s steps(1, end) infinite; }
  `;

  const body = `
    ${avatarRects}
    <text x="430" y="50" font-size="14" font-weight="700" fill="${palette.secondary}">&gt;_ @${esc(config.username)}</text>
    ${headerMiniBar(palette, 1188, 39)}
    ${nameRects}
    <text x="430" y="294" font-size="22" font-weight="700" fill="${palette.text}">${esc(config.role)}</text>
    <line x1="430" y1="322" x2="1244" y2="322" stroke="${palette.border}" stroke-width="1"/>
    <g transform="translate(430, 344)">
      <path d="M8 1a5 5 0 0 0-5 5c0 3.7 5 9 5 9s5-5.3 5-9a5 5 0 0 0-5-5zm0 7a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" fill="${palette.squares[3]}"/>
      <text x="22" y="13" font-size="15" fill="${palette.secondary}">${esc(config.location)}</text>
    </g>
    <text x="1244" y="357" text-anchor="end" font-size="15" font-weight="700" fill="${palette.squares[4]}">github.com/${esc(config.username)} ↗</text>
  `;

  return wrapSvg({ width: W, height: H, palette, fontCss, styles, body, label: `${config.headerName} GitHub Profile Header` });
}

function renderAbout(config, data, palette, fontCss) {
  const W = 1280;
  const rows = (data.recentCommits && data.recentCommits.length > 0)
    ? data.recentCommits.slice(0, 5)
    : (config.about || []).slice(0, 5);

  const rowH = 54;
  const startY = 86;
  const H = startY + rows.length * rowH + 14;
  const lineLen = Math.max(10, (rows.length - 1) * rowH);

  const styles = `
    @keyframes lineDraw {
      0%, 5% { stroke-dashoffset: ${lineLen}; }
      25%, 86% { stroke-dashoffset: 0; }
      95%, 100% { stroke-dashoffset: ${lineLen}; }
    }
    @keyframes commitIn {
      0%, 8% { opacity: 0; transform: translateX(-8px); }
      20%, 86% { opacity: 1; transform: translateX(0); }
      95%, 100% { opacity: 0; transform: translateX(-8px); }
    }
    .branch-line { stroke-dasharray: ${lineLen}; animation: lineDraw 12s ease-in-out infinite both; }
    .commit-row { animation: commitIn 12s ease-out infinite both; }
  `;

  let items = '';
  rows.forEach((item, idx) => {
    const y = startY + idx * rowH;
    const hash = item.hash || shortHash(`${item.repo || ''}-${item.message}-${item.date}`);
    const repoLabel = item.repo || `${config.username} / main`;
    const delay = (idx * 0.2).toFixed(2);
    const nodeFill = idx === 0 ? palette.squares[4] : palette.squares[3];

    items += `<g class="commit-row" style="animation-delay:${delay}s">
      <rect x="44" y="${y - 6}" width="14" height="14" rx="3" fill="${idx === 0 ? palette.card : nodeFill}" stroke="${nodeFill}" stroke-width="2.5"/>
      <text x="76" y="${y + 5}" font-size="14" font-weight="700" fill="${palette.squares[3]}">${esc(hash)}</text>
      <text x="154" y="${y + 5}" font-size="14" font-weight="700" fill="${palette.text}">${esc(repoLabel)}</text>
      <text x="${W - 36}" y="${y + 5}" text-anchor="end" font-size="13" fill="${palette.secondary}">${esc(item.date)}</text>
      <text x="154" y="${y + 27}" font-size="13" fill="${palette.secondary}">${esc(truncate(item.message, 92))}</text>
    </g>`;
  });

  const body = `
    <g transform="translate(36, 22)">
      <path d="M6 3v12M18 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 12a9 9 0 0 1-9 9" fill="none" stroke="${palette.squares[4]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <text x="68" y="40" font-size="17" font-weight="700" fill="${palette.text}">Recent commits</text>
    <text x="${W - 36}" y="40" text-anchor="end" font-size="13" fill="${palette.secondary}">$ git log --all --graph</text>
    <line x1="36" y1="58" x2="${W - 36}" y2="58" stroke="${palette.border}" stroke-width="1"/>
    <line x1="51" y1="${startY}" x2="51" y2="${startY + Math.max(0, rows.length - 1) * rowH}" stroke="${palette.squares[2]}" stroke-width="2.5" class="branch-line"/>
    ${items}
  `;

  return wrapSvg({ width: W, height: H, palette, fontCss, styles, body, label: 'Recent commits' });
}

function renderStack(config, palette, fontCss) {
  const W = 1280;
  const tools = (config.stack || []).slice(0, 16);
  const cols = tools.length <= 8 ? Math.max(1, tools.length) : 8;
  const rows = Math.max(1, Math.ceil(tools.length / cols));
  const gap = 16;
  const innerW = W - 72;
  const tileW = (innerW - (cols - 1) * gap) / cols;
  const tileH = 112;
  const startX = 36;
  const startY = 76;
  const H = startY + rows * tileH + (rows - 1) * gap + 24;

  const styles = `
    @keyframes tileFlip {
      0%, 6% { opacity: 0; transform: scaleY(0.25); }
      18%, 86% { opacity: 1; transform: scaleY(1); }
      95%, 100% { opacity: 0; transform: scaleY(0.25); }
    }
    .stack-tile { transform-box: fill-box; transform-origin: center; animation: tileFlip 12s ease-out infinite both; }
  `;

  let tiles = '';
  tools.forEach((tool, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = (startX + c * (tileW + gap)).toFixed(1);
    const y = (startY + r * (tileH + gap)).toFixed(1);
    const icon = findSimpleIcon(tool);
    const iconSvg = icon
      ? `<g transform="translate(${(tileW / 2 - 18).toFixed(1)}, 20) scale(1.5)"><path d="${icon.path}" fill="${palette.text}"/></g>`
      : `<g transform="translate(${(tileW / 2 - 18).toFixed(1)}, 20) scale(1.5)">${customIconSvg(tool, palette.text)}</g>`;
    const delay = (i * 0.09).toFixed(2);

    tiles += `<g transform="translate(${x}, ${y})">
      <g class="stack-tile" style="animation-delay:${delay}s">
        <rect x="0" y="0" width="${tileW.toFixed(1)}" height="${tileH}" rx="12" fill="${palette.tile || palette.squares[0]}" stroke="${palette.border}" stroke-width="1.5"/>
        ${iconSvg}
        <text x="${(tileW / 2).toFixed(1)}" y="88" text-anchor="middle" font-size="14" font-weight="700" fill="${palette.text}">${esc(tool.slice(0, 14))}</text>
      </g>
    </g>`;
  });

  const body = `
    <g transform="translate(36, 22)">
      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" fill="none" stroke="${palette.squares[4]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <text x="68" y="40" font-size="17" font-weight="700" fill="${palette.text}">Tech stack</text>
    ${headerMiniBar(palette, W - 94, 30)}
    <line x1="36" y1="58" x2="${W - 36}" y2="58" stroke="${palette.border}" stroke-width="1"/>
    ${tiles}
  `;

  return wrapSvg({ width: W, height: H, palette, fontCss, styles, body, label: 'Tech stack' });
}

function renderStats(data, palette, fontCss) {
  const W = 630;
  const H = 320;
  const s = data.stats;
  const metrics = [
    { label: 'Commits', val: s.commits },
    { label: 'PRs', val: s.prs },
    { label: 'Issues', val: s.issues },
    { label: 'Stars', val: s.stars },
    { label: 'Repos', val: s.repos }
  ];

  const maxLog = Math.max(1, ...metrics.map((m) => Math.log10(m.val + 1)));
  const maxRows = 7;
  const startX = 68;
  const colStep = 114;
  const baseY = 260;
  const sq = 16;
  const sqGap = 4;

  const styles = `
    @keyframes dropBlock {
      0%, 6% { opacity: 0; transform: translateY(-22px); }
      18%, 86% { opacity: 1; transform: translateY(0); }
      95%, 100% { opacity: 0; transform: translateY(-22px); }
    }
    .stat-blk { animation: dropBlock 11s ease-out infinite both; }
  `;

  let towers = '';
  metrics.forEach((m, mi) => {
    const cx = startX + mi * colStep;
    const ratio = m.val > 0 ? Math.log10(m.val + 1) / maxLog : 0;
    const rows = m.val > 0 ? Math.max(1, Math.round(ratio * maxRows)) : 0;

    // 2-square wide tower (looks ultra-clean like reference)
    for (let r = 0; r < rows; r++) {
      const y = baseY - (r + 1) * (sq + sqGap);
      const shadeIdx = Math.min(4, 1 + Math.floor((r / maxRows) * 4));
      const delay = (mi * 0.14 + r * 0.06).toFixed(2);
      towers += `<rect x="${cx - 18}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${palette.squares[shadeIdx]}" class="stat-blk" style="animation-delay:${delay}s"/>`;
      towers += `<rect x="${cx + 2}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${palette.squares[shadeIdx]}" class="stat-blk" style="animation-delay:${delay}s"/>`;
    }
    if (rows === 0) {
      towers += `<line x1="${cx - 18}" y1="${baseY - 2}" x2="${cx + 18}" y2="${baseY - 2}" stroke="${palette.border}" stroke-width="2" stroke-linecap="round"/>`;
    }

    const valY = rows > 0 ? baseY - rows * (sq + sqGap) - 12 : baseY - 14;
    towers += `<text x="${cx}" y="${valY}" text-anchor="middle" font-size="16" font-weight="700" fill="${palette.text}" class="stat-blk" style="animation-delay:${(mi * 0.14 + 0.25).toFixed(2)}s">${m.val}</text>`;
    towers += `<text x="${cx}" y="${baseY + 26}" text-anchor="middle" font-size="13" fill="${palette.secondary}">${m.label}</text>`;
  });

  const body = `
    <g transform="translate(32, 22)">
      <path d="M18 20V10M12 20V4M6 20v-6" fill="none" stroke="${palette.squares[4]}" stroke-width="2.4" stroke-linecap="round"/>
    </g>
    <text x="64" y="40" font-size="17" font-weight="700" fill="${palette.text}">GitHub stats</text>
    ${sampleBadge(palette, W - 32, 21, data.isSample)}
    <line x1="32" y1="58" x2="${W - 32}" y2="58" stroke="${palette.border}" stroke-width="1"/>
    ${towers}
  `;

  return wrapSvg({ width: W, height: H, palette, fontCss, styles, body, label: 'GitHub stats' });
}

function renderLanguages(config, data, palette, fontCss) {
  const W = 630;
  const H = 320;
  const rawLangs = data.languages || [];
  const isLangSample = rawLangs.length === 0;

  const langs = isLangSample
    ? [
        { name: 'Java', size: 38 },
        { name: 'Python', size: 31 },
        { name: 'Rust', size: 21 },
        { name: 'Lua', size: 10 }
      ]
    : rawLangs.slice(0, 5);

  if (!isLangSample && rawLangs.length > 5) {
    const otherSize = rawLangs.slice(5).reduce((a, l) => a + l.size, 0);
    if (otherSize > 0) langs.push({ name: 'Other', size: otherSize });
  }

  const totalSize = langs.reduce((a, l) => a + l.size, 0) || 1;
  const shares = langs.map((l) => Math.max(1, Math.round((l.size / totalSize) * 100)));
  const sum = shares.reduce((a, b) => a + b, 0);
  if (shares.length > 0 && sum !== 100) {
    shares[0] = Math.max(1, shares[0] + (100 - sum));
  }

  const swatches = [
    palette.squares[4],
    palette.squares[3],
    palette.squares[2],
    palette.squares[1],
    palette.secondary,
    palette.squares[0]
  ];

  const squareColors = [];
  langs.forEach((l, li) => {
    const color = swatches[Math.min(swatches.length - 1, li)];
    for (let k = 0; k < shares[li]; k++) {
      squareColors.push({ color, name: l.name });
    }
  });
  while (squareColors.length < 100) {
    squareColors.push({ color: palette.squares[0], name: 'Other' });
  }

  const styles = `
    @keyframes langFill {
      0%, 6% { opacity: 0.18; transform: scale(0.75); }
      18%, 86% { opacity: 1; transform: scale(1); }
      95%, 100% { opacity: 0.18; transform: scale(0.75); }
    }
    .lang-sq { transform-box: fill-box; transform-origin: center; animation: langFill 11s ease-out infinite both; }
  `;

  const sq = 18;
  const gap = 3;
  const startX = 36;
  const startY = 82;
  let grid = '';
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = startX + c * (sq + gap);
    const y = startY + r * (sq + gap);
    const delay = (i * 0.015).toFixed(3);
    grid += `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${squareColors[i].color}" class="lang-sq" style="animation-delay:${delay}s"/>`;
  }

  let legend = '';
  langs.forEach((l, li) => {
    const y = 104 + li * 34;
    const color = swatches[Math.min(swatches.length - 1, li)];
    legend += `<g transform="translate(284, ${y})">
      <rect x="0" y="-11" width="13" height="13" rx="3" fill="${color}"/>
      <text x="24" y="0" font-size="14" font-weight="700" fill="${palette.text}">${esc(l.name)}</text>
      <text x="310" y="0" text-anchor="end" font-size="14" fill="${palette.secondary}">${shares[li]}%</text>
    </g>`;
  });

  const body = `
    <g transform="translate(32, 22)">
      <rect x="3" y="3" width="7" height="7" rx="1.5" fill="${palette.squares[4]}"/>
      <rect x="13" y="3" width="7" height="7" rx="1.5" fill="${palette.squares[3]}"/>
      <rect x="3" y="13" width="7" height="7" rx="1.5" fill="${palette.squares[2]}"/>
      <rect x="13" y="13" width="7" height="7" rx="1.5" fill="${palette.squares[1]}"/>
    </g>
    <text x="64" y="40" font-size="17" font-weight="700" fill="${palette.text}">Languages</text>
    ${sampleBadge(palette, W - 32, 21, isLangSample, isLangSample ? 'Stack sample' : 'Sample data')}
    <line x1="32" y1="58" x2="${W - 32}" y2="58" stroke="${palette.border}" stroke-width="1"/>
    ${grid}
    ${legend}
  `;

  return wrapSvg({ width: W, height: H, palette, fontCss, styles, body, label: 'Top Languages' });
}

function renderStreak(data, palette, fontCss) {
  const W = 1280;
  const H = 264;
  const { days, longest, current, total, firstDate, lastDate } = computeStreaks(data.calendar);

  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4
  };

  const styles = `
    @keyframes streakGlow {
      0%, 10% { opacity: 0.25; }
      22%, 86% { opacity: 1; }
      95%, 100% { opacity: 0.25; }
    }
    .st-hi { animation: streakGlow 12s ease-in-out infinite both; }
  `;

  const sq = 12;
  const gap = 3;
  const step = sq + gap;
  const startX = 72;
  const startY = 98;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  let monthLabels = '';
  let lastMonth = -1;
  let graph = '';
  let streakStep = 0;

  days.forEach((d, idx) => {
    const col = Math.floor(idx / 7);
    const row = idx % 7;
    if (col >= 53) return;
    const x = startX + col * step;
    const y = startY + row * step;

    if (row === 0 && d.date) {
      const mIdx = parseInt(d.date.slice(5, 7), 10) - 1;
      if (mIdx !== lastMonth && col < 51) {
        lastMonth = mIdx;
        monthLabels += `<text x="${x}" y="86" font-size="11" fill="${palette.secondary}">${months[mIdx]}</text>`;
      }
    }

    const lv = levelMap[d.contributionLevel] ?? 0;
    const isLongest = longest.dates.has(d.date);
    if (isLongest) {
      const delay = (streakStep * 0.05).toFixed(2);
      streakStep++;
      graph += `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${palette.squares[1]}"/>`;
      graph += `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${palette.squares[4]}" class="st-hi" style="animation-delay:${delay}s"/>`;
    } else {
      graph += `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${palette.squares[lv]}"/>`;
    }
  });

  const dateRange = firstDate && lastDate ? `${fmtShortDate(firstDate)} – ${fmtShortDate(lastDate)}` : 'Last 365 days';
  const curRange = current.len > 0 ? `${fmtShortDate(current.start)} – ${fmtShortDate(current.end)}` : 'No active streak';
  const longRange = longest.len > 0 ? `${fmtShortDate(longest.start)} – ${fmtShortDate(longest.end)}` : 'No streak recorded';

  const body = `
    <g transform="translate(36, 22)">
      <path d="M12 2c.5 4-2 6-2 9a4 4 0 0 0 8 0c0-3-2-5-2-9-2 1.5-3 3-4 0z" fill="${palette.squares[4]}"/>
    </g>
    <text x="68" y="40" font-size="17" font-weight="700" fill="${palette.text}">Contribution streak</text>
    <text x="${W - 36}" y="40" text-anchor="end" font-size="13" fill="${palette.secondary}">GitHub · Last year</text>
    <line x1="36" y1="58" x2="${W - 36}" y2="58" stroke="${palette.border}" stroke-width="1"/>
    ${sampleBadge(palette, 874, 21, data.isSample)}

    <text x="36" y="122" font-size="11" fill="${palette.secondary}">Mon</text>
    <text x="36" y="152" font-size="11" fill="${palette.secondary}">Wed</text>
    <text x="36" y="182" font-size="11" fill="${palette.secondary}">Fri</text>
    ${monthLabels}
    ${graph}

    <text x="72" y="232" font-size="12" fill="${palette.secondary}">${total} contributions in the last year</text>
    <g transform="translate(722, 221)">
      <text x="0" y="10" font-size="11" fill="${palette.secondary}">Less</text>
      ${palette.squares.map((c, i) => `<rect x="${36 + i * 15}" y="0" width="11" height="11" rx="2" fill="${c}"/>`).join('')}
      <text x="116" y="10" font-size="11" fill="${palette.secondary}">More</text>
    </g>

    <line x1="896" y1="74" x2="896" y2="236" stroke="${palette.border}" stroke-width="1"/>
    <g transform="translate(924, 96)">
      <text x="0" y="0" font-size="15" font-weight="700" fill="${palette.text}">Contributions</text>
      <text x="320" y="0" text-anchor="end" font-size="22" font-weight="700" fill="${palette.text}">${total}</text>
      <text x="0" y="20" font-size="12" fill="${palette.secondary}">${esc(dateRange)}</text>

      <text x="0" y="60" font-size="15" font-weight="700" fill="${palette.text}">Current streak</text>
      <text x="320" y="60" text-anchor="end" font-size="20" font-weight="700" fill="${palette.squares[3]}">${current.len}d</text>
      <text x="0" y="80" font-size="12" fill="${palette.secondary}">${esc(curRange)}</text>

      <text x="0" y="120" font-size="15" font-weight="700" fill="${palette.text}">Longest streak</text>
      <text x="320" y="120" text-anchor="end" font-size="20" font-weight="700" fill="${palette.squares[4]}">${longest.len}d</text>
      <text x="0" y="140" font-size="12" fill="${palette.secondary}">${esc(longRange)}</text>
    </g>
  `;

  return wrapSvg({ width: W, height: H, palette, fontCss, styles, body, label: 'Contribution streak' });
}

function renderProjectsHeading(palette, fontCss) {
  const W = 1280;
  const H = 82;
  const body = `
    <text x="36" y="31" font-size="11" font-weight="700" fill="${palette.squares[3]}">05 // FEATURED</text>
    <text x="36" y="60" font-size="22" font-weight="700" fill="${palette.text}">Current Projects</text>
    ${headerMiniBar(palette, W - 94, 44)}
  `;
  return wrapSvg({ width: W, height: H, palette, fontCss, styles: '', body, label: 'Current Projects' });
}

function renderProjectCard(proj, idx, palette, fontCss) {
  const W = 630;
  const H = 220;
  const delay = (idx * 0.14).toFixed(2);
  const styles = `
    @keyframes cardPulse {
      0%, 6% { opacity: 0.25; transform: translateY(8px); }
      18%, 86% { opacity: 1; transform: translateY(0); }
      95%, 100% { opacity: 0.25; transform: translateY(8px); }
    }
    .proj-in { animation: cardPulse 12s ease-out infinite both; }
  `;

  const descLines = wrapLines(proj.description, 52, 3);
  const badge = (proj.badge || 'REPO').toUpperCase();
  const badgeW = badge.length * 7.5 + 22;

  const body = `
    <g class="proj-in" style="animation-delay:${delay}s">
      <rect x="28" y="24" width="38" height="38" rx="9" fill="${palette.tile || palette.squares[0]}" stroke="${palette.border}" stroke-width="1.2"/>
      <path d="M40 38l4 4-4 4M47 46h6" stroke="${palette.squares[4]}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="80" y="48" font-size="18" font-weight="700" fill="${palette.text}">${esc(proj.name)}</text>
      <rect x="${W - 28 - badgeW}" y="28" width="${badgeW}" height="24" rx="6" fill="${palette.tile || palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <text x="${W - 28 - badgeW / 2}" y="44" text-anchor="middle" font-size="11" font-weight="700" fill="${palette.squares[4]}">${esc(badge)}</text>

      ${descLines.map((line, li) => `<text x="80" y="${84 + li * 20}" font-size="13" fill="${palette.secondary}">${esc(line)}</text>`).join('')}

      <line x1="28" y1="146" x2="${W - 28}" y2="146" stroke="${palette.border}" stroke-width="1"/>
      <text x="80" y="168" font-size="11" font-weight="700" fill="${palette.secondary}">ROLE</text>
      <text x="150" y="168" font-size="12" font-weight="700" fill="${palette.text}">${esc(proj.role || 'Author')}</text>
      <text x="80" y="188" font-size="11" font-weight="700" fill="${palette.secondary}">STACK</text>
      <text x="150" y="188" font-size="12" fill="${palette.text}">${esc(proj.stack || proj.language || '')}</text>
      <text x="80" y="206" font-size="11" font-weight="700" fill="${palette.secondary}">STATUS</text>
      <text x="150" y="206" font-size="12" fill="${palette.squares[3]}">${esc(proj.status || 'Public repo')}</text>
    </g>
  `;

  return wrapSvg({ width: W, height: H, palette, fontCss, styles, body, label: `Project ${proj.name}` });
}

function renderLinkCard(link, idx, palette, fontCss) {
  const W = 290;
  const H = 84;
  const icon = findSimpleIcon(link.icon || link.label);
  const iconSvg = icon
    ? `<path d="${icon.path}" fill="${palette.squares[4]}"/>`
    : customIconSvg(link.icon || link.label, palette.squares[4]);

  const styles = `
    @keyframes linkPop {
      0%, 6% { opacity: 0.35; }
      18%, 86% { opacity: 1; }
      95%, 100% { opacity: 0.35; }
    }
    .lnk { animation: linkPop 11s ease-in-out infinite both; }
  `;

  const body = `
    <g class="lnk" style="animation-delay:${(idx * 0.15).toFixed(2)}s">
      <rect x="18" y="18" width="48" height="48" rx="10" fill="${palette.tile || palette.squares[0]}" stroke="${palette.border}" stroke-width="1.5"/>
      <g transform="translate(30, 30)">${iconSvg}</g>
      <text x="80" y="38" font-size="15" font-weight="700" fill="${palette.text}">${esc(link.label)}</text>
      <text x="80" y="58" font-size="12" fill="${palette.secondary}">${esc((link.handle || '').slice(0, 22))}</text>
    </g>
  `;

  return wrapSvg({ width: W, height: H, palette, fontCss, styles, body, label: link.label });
}

function renderFooter(palette, fontCss) {
  const W = 1280;
  const H = 104;
  const totalSquares = 42;
  const sq = 16;
  const gap = 5;
  const startX = 36;

  const styles = `
    @keyframes barFill {
      0%, 10% { opacity: 0.15; }
      28%, 86% { opacity: 1; }
      95%, 100% { opacity: 0.15; }
    }
    @keyframes doneText {
      0%, 35% { opacity: 0; }
      45%, 86% { opacity: 1; }
      95%, 100% { opacity: 0; }
    }
    .bar-sq { animation: barFill 12s ease-in-out infinite both; }
    .done-txt { animation: doneText 12s ease-in-out infinite both; }
  `;

  let bar = '';
  for (let i = 0; i < totalSquares; i++) {
    const x = startX + i * (sq + gap);
    const delay = (i * 0.035).toFixed(2);
    const shade = palette.squares[Math.min(4, 1 + Math.floor((i / totalSquares) * 4))];
    bar += `<rect x="${x}" y="58" width="${sq}" height="${sq}" rx="3" fill="${palette.squares[0]}"/>`;
    bar += `<rect x="${x}" y="58" width="${sq}" height="${sq}" rx="3" fill="${shade}" class="bar-sq" style="animation-delay:${delay}s"/>`;
  }

  const body = `
    <text x="36" y="38" font-size="15" font-weight="700" fill="${palette.text}">$ git push origin main</text>
    ${bar}
    <text x="${W - 36}" y="71" text-anchor="end" font-size="14" font-weight="700" fill="${palette.squares[4]}" class="done-txt">Everything up-to-date</text>
  `;

  return wrapSvg({ width: W, height: H, palette, fontCss, styles, body, label: 'Git Push Footer' });
}

function buildPictureTag(fileBase, alt, widthAttr) {
  return `<picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${fileBase}-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/${fileBase}-light.svg" />
    <img src="profile/cards/${fileBase}-light.svg" alt="${esc(alt)}" width="${widthAttr}" />
  </picture>`;
}

function buildReadme(config) {
  const projs = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);
  const projRow1 = projs.slice(0, 2);
  const projRow2 = projs.slice(2, 4);
  const projBlock2 = projRow2.length
    ? `\n<p>\n  ${projRow2.map((p, i) => `<a href="${esc(p.url)}">${buildPictureTag(`project-${i + 3}`, p.name, '49%')}</a>`).join('\n  ')}\n</p>`
    : '';
  const linksBlock = links.length
    ? `\n<p>\n  ${links.map((l, i) => `<a href="${esc(l.url)}">${buildPictureTag(`link-${i + 1}`, l.label, '23%')}</a>`).join('\n  ')}\n</p>\n`
    : '';

  return `<div align="center">

${buildPictureTag('header', `${config.headerName} GitHub Profile Header`, '100%')}

${buildPictureTag('about', 'Recent Commits', '100%')}

${buildPictureTag('stack', 'Tech Stack', '100%')}

<p>
  ${buildPictureTag('stats', 'GitHub Stats', '49%')}
  ${buildPictureTag('languages', 'Top Languages', '49%')}
</p>

${buildPictureTag('streak', 'Contribution Streak', '100%')}

${buildPictureTag('projects-heading', 'Current Projects', '100%')}

<p>
  ${projRow1.map((p, i) => `<a href="${esc(p.url)}">${buildPictureTag(`project-${i + 1}`, p.name, '49%')}</a>`).join('\n  ')}
</p>${projBlock2}
${linksBlock}
${buildPictureTag('footer', 'Git Push Footer', '100%')}

</div>
`;
}

function buildPreviewHtml(config) {
  const projs = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);
  const v = Date.now();
  const linksRow = links.length
    ? `<div class="row">${links.map((l, i) => `<a class="quarter-link" href="${esc(l.url)}" target="_blank"><img data-base="link-${i + 1}" src="profile/cards/link-${i + 1}-dark.svg?v=${v}" alt="${esc(l.label)}" /></a>`).join('')}</div>`
    : '';

  return `<!DOCTYPE html>
<html lang="vi" data-theme="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>GitHub Profile README Preview · @${esc(config.username)}</title>
  <style>
    :root { --bg: #0d1117; --border: #30363d; --text: #e6edf3; }
    body { margin: 0; padding: 24px 16px 64px; background: var(--bg); color: var(--text); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    .readme { max-width: 896px; margin: 0 auto; padding: 24px; border: 1px solid var(--border); border-radius: 10px; display: flex; flex-direction: column; gap: 12px; }
    .row { display: flex; justify-content: space-between; gap: 1.5%; }
    .full { width: 100%; display: block; }
    .half { width: 49.2%; display: block; }
    a { text-decoration: none; display: block; }
    a.half-link { width: 49.2%; }
    a.quarter-link { width: 23.8%; }
    a.half-link img, a.quarter-link img { width: 100%; display: block; }
  </style>
</head>
<body>
  <main class="readme" id="readmeRoot">
    <img class="full" data-base="header" src="profile/cards/header-dark.svg?v=${v}" alt="Header" />
    <img class="full" data-base="about" src="profile/cards/about-dark.svg?v=${v}" alt="Recent commits" />
    <img class="full" data-base="stack" src="profile/cards/stack-dark.svg?v=${v}" alt="Tech stack" />
    <div class="row">
      <img class="half" data-base="stats" src="profile/cards/stats-dark.svg?v=${v}" alt="GitHub stats" />
      <img class="half" data-base="languages" src="profile/cards/languages-dark.svg?v=${v}" alt="Languages" />
    </div>
    <img class="full" data-base="streak" src="profile/cards/streak-dark.svg?v=${v}" alt="Contribution streak" />
    <img class="full" data-base="projects-heading" src="profile/cards/projects-heading-dark.svg?v=${v}" alt="Current Projects" />
    <div class="row">
      ${projs.slice(0, 2).map((p, i) => `<a class="half-link" href="${esc(p.url)}" target="_blank"><img data-base="project-${i + 1}" src="profile/cards/project-${i + 1}-dark.svg?v=${v}" alt="${esc(p.name)}" /></a>`).join('')}
    </div>
    ${projs.length > 2 ? `<div class="row">${projs.slice(2, 4).map((p, i) => `<a class="half-link" href="${esc(p.url)}" target="_blank"><img data-base="project-${i + 3}" src="profile/cards/project-${i + 3}-dark.svg?v=${v}" alt="${esc(p.name)}" /></a>`).join('')}</div>` : ''}
    ${linksRow}
    <img class="full" data-base="footer" src="profile/cards/footer-dark.svg?v=${v}" alt="Footer" />
  </main>
</body>
</html>`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  let data;
  try {
    data = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
    data.isSample = false;
  } catch {
    data = buildSampleData();
  }

  const [fontRegBuf, fontBoldBuf, avatarFrames] = await Promise.all([
    fs.readFile(FONT_REG_PATH),
    fs.readFile(FONT_BOLD_PATH),
    loadAvatarFrames()
  ]);

  const allText = [
    config.headerName,
    (config.headerName || '').toUpperCase(),
    config.username,
    config.role,
    config.location,
    ...(config.about || []).map((a) => (a.repo || '') + a.message + a.date),
    ...(data.recentCommits || []).map((c) => (c.repo || '') + c.message + c.date),
    ...(config.stack || []),
    ...(config.projects || []).map((p) => p.name + p.description + (p.badge || '') + (p.role || '') + (p.stack || '') + (p.status || '')),
    ...(config.links || []).map((l) => l.label + l.handle),
    ...(data.languages || []).map((l) => l.name)
  ].join('');

  const fontCss = await embedFonts(fontRegBuf, fontBoldBuf, allText);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  // Clean old link cards if links are empty
  if (!config.links || config.links.length === 0) {
    const existing = await fs.readdir(CARDS_DIR);
    await Promise.all(existing.filter((f) => f.startsWith('link-')).map((f) => fs.rm(path.join(CARDS_DIR, f), { force: true })));
  }

  const written = [];
  for (const mode of ['light', 'dark']) {
    const palette = config.theme[mode];
    const files = {
      [`header-${mode}.svg`]: renderHeader(config, mode, palette, avatarFrames, fontCss),
      [`about-${mode}.svg`]: renderAbout(config, data, palette, fontCss),
      [`stack-${mode}.svg`]: renderStack(config, palette, fontCss),
      [`stats-${mode}.svg`]: renderStats(data, palette, fontCss),
      [`languages-${mode}.svg`]: renderLanguages(config, data, palette, fontCss),
      [`streak-${mode}.svg`]: renderStreak(data, palette, fontCss),
      [`projects-heading-${mode}.svg`]: renderProjectsHeading(palette, fontCss),
      [`footer-${mode}.svg`]: renderFooter(palette, fontCss)
    };

    (config.projects || []).slice(0, 4).forEach((proj, idx) => {
      files[`project-${idx + 1}-${mode}.svg`] = renderProjectCard(proj, idx, palette, fontCss);
    });

    (config.links || []).slice(0, 4).forEach((link, idx) => {
      files[`link-${idx + 1}-${mode}.svg`] = renderLinkCard(link, idx, palette, fontCss);
    });

    for (const [name, svg] of Object.entries(files)) {
      if (!svg.startsWith('<svg') || !svg.trim().endsWith('</svg>')) {
        throw new Error(`Invalid SVG generated for ${name}`);
      }
      await fs.writeFile(path.join(CARDS_DIR, name), svg, 'utf8');
      written.push(name);
    }
  }

  await fs.writeFile(path.join(ROOT_DIR, 'README.md'), buildReadme(config), 'utf8');
  await fs.writeFile(path.join(ROOT_DIR, 'preview.html'), buildPreviewHtml(config), 'utf8');

  console.log(`Rendered ${written.length} valid SVG cards into profile/cards/, updated README.md and preview.html.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
