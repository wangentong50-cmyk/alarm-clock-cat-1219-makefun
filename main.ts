import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { deflateSync } from "node:zlib";

// The world's worst alarm clock has tried everything: bells, cymbals,
// a trumpet, a feather, sheer panic. The orange cat has responded by
// sleeping harder, one paw parked over its ear. No text anywhere —
// the joke is all shapes. Pure Node stdlib, hand-rolled PNG.
const W = 1024;
const H = 1024;
type RGBA = [number, number, number, number];
const buf = new Uint8Array(W * H * 4);

function blend(x: number, y: number, c: RGBA): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  const a = c[3] / 255;
  buf[i] = Math.round(c[0] * a + buf[i] * (1 - a));
  buf[i + 1] = Math.round(c[1] * a + buf[i + 1] * (1 - a));
  buf[i + 2] = Math.round(c[2] * a + buf[i + 2] * (1 - a));
  buf[i + 3] = 255;
}
const C = (r: number, g: number, b: number, a = 255): RGBA => [r, g, b, a];

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGBA): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) blend(x, y, c);
}
function rrect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGBA): void {
  for (let y = Math.floor(y0); y <= y1; y++)
    for (let x = Math.floor(x0); x <= x1; x++) {
      const qx = Math.max(x0 + r - x, 0, x - (x1 - r));
      const qy = Math.max(y0 + r - y, 0, y - (y1 - r));
      if (qx * qx + qy * qy <= r * r) blend(x, y, c);
    }
}
function poly(pts: [number, number][], c: RGBA): void {
  const ys = pts.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= y && by > y) || (by <= y && ay > y))
        xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2)
      for (let x = Math.ceil(xs[i]); x <= xs[i + 1]; x++) blend(x, y, c);
  }
}
function line(ax: number, ay: number, bx: number, by: number, w: number, c: RGBA): void {
  const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 2));
  for (let i = 0; i <= steps; i++)
    ellipse(ax + ((bx - ax) * i) / steps, ay + ((by - ay) * i) / steps, w / 2, w / 2, c);
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number, w: number, c: RGBA): void {
  for (let a = a0; a <= a1; a += 0.008)
    ellipse(cx + r * Math.cos(a), cy + r * Math.sin(a), w / 2, w / 2, c);
}

// --- deep night bedroom: indigo wall, moon window, rug
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const t = y / H;
    blend(x, y, C(30 + 18 * t, 38 + 16 * t, 78 + 22 * t));
  }
for (const [sx, sy, sr] of [[120, 120, 7], [300, 80, 5], [520, 140, 6], [700, 70, 5], [880, 180, 7], [960, 90, 5], [430, 220, 4], [90, 300, 5]] as const)
  ellipse(sx, sy, sr, sr, C(255, 244, 200, 200));
rrect(748, 84, 956, 340, 90, C(52, 62, 110)); // window
rrect(770, 106, 934, 318, 74, C(24, 32, 72));
ellipse(866, 180, 44, 44, C(255, 240, 190)); // moon
ellipse(890, 164, 38, 38, C(24, 32, 72));
ellipse(812, 262, 52, 18, C(90, 104, 160, 160));
line(852, 106, 852, 318, 10, C(52, 62, 110));
// floor + big round rug under the cat
rrect(0, 820, W, H, 0, C(58, 46, 84));
ellipse(640, 896, 372, 86, C(112, 74, 110));
ellipse(640, 896, 300, 64, C(140, 96, 134));
ellipse(640, 896, 220, 44, C(112, 74, 110));

// --- the cat: a huge orange loaf, dead to the world (right side)
ellipse(676, 716, 292, 168, C(244, 146, 62)); // curled body
ellipse(676, 756, 292, 128, C(248, 162, 78));
// back stripes
for (const [sx, sy] of [[560, 600], [660, 578], [762, 596], [846, 640]] as const)
  arc(sx, sy, 42, Math.PI * 1.15, Math.PI * 1.85, 17, C(214, 108, 40));
// tail wrapped around the front, tip twitching in a dream
arc(676, 742, 268, Math.PI * 0.08, Math.PI * 0.92, 52, C(240, 136, 54));
for (const a of [0.3, 0.5, 0.7])
  ellipse(676 + 268 * Math.cos(Math.PI * a), 742 + 268 * Math.sin(Math.PI * a) * 0.62, 20, 30, C(214, 108, 40));
// head resting on the body, clear of the clock so the face reads
ellipse(588, 656, 148, 128, C(252, 178, 96));
poly([[488, 586], [500, 470], [582, 548]], C(248, 162, 78)); // ears
poly([[624, 540], [692, 452], [708, 566]], C(248, 162, 78));
poly([[508, 566], [516, 502], [558, 546]], C(250, 196, 168));
poly([[642, 536], [684, 484], [692, 552]], C(250, 196, 168));
ellipse(588, 716, 84, 58, C(252, 224, 192)); // muzzle
// blissfully shut eyes
arc(536, 648, 34, Math.PI * 0.15, Math.PI * 0.85, 11, C(120, 64, 30));
arc(644, 648, 34, Math.PI * 0.15, Math.PI * 0.85, 11, C(120, 64, 30));
// nose + tiny contented mouth
poly([[574, 700], [604, 700], [589, 718]], C(238, 120, 128));
arc(574, 722, 16, Math.PI * 0.1, Math.PI * 0.9, 7, C(120, 64, 30));
arc(606, 722, 16, Math.PI * 0.1, Math.PI * 0.9, 7, C(120, 64, 30));
// whiskers, utterly relaxed
for (const dy of [-16, 0, 16]) {
  line(516, 706 + dy, 430, 696 + dy * 2, 6, C(255, 240, 220, 210));
  line(662, 706 + dy, 760, 696 + dy * 2, 6, C(255, 240, 220, 210));
}
// THE paw: parked firmly over the ear nearest the clock
line(656, 780, 526, 600, 64, C(238, 132, 52));
ellipse(520, 588, 58, 52, C(252, 224, 192));
for (const dx of [-30, 0, 30]) line(520 + dx, 552, 520 + dx, 584, 8, C(214, 108, 40));
ellipse(520, 606, 28, 19, C(246, 168, 168)); // toe beans
// front paws tucked under the chin
ellipse(544, 806, 62, 30, C(252, 224, 192));
ellipse(662, 812, 62, 30, C(252, 224, 192));
// sleep moons drifting up from the cat (shapes only, no letters)
for (const [mx, my, mr] of [[700, 452, 30], [782, 378, 24], [848, 316, 18]] as const) {
  ellipse(mx, my, mr, mr, C(255, 226, 160));
  ellipse(mx + mr * 0.55, my - mr * 0.3, mr * 0.82, mr * 0.82, C(40, 48, 92));
}
// a dream bubble: tiny fish, because of course
ellipse(884, 470, 74, 56, C(220, 238, 250, 90));
ellipse(884, 470, 74, 56, C(255, 255, 255, 40));
poly([[852, 470], [818, 444], [818, 496]], C(140, 200, 230));
ellipse(888, 470, 40, 24, C(140, 200, 230));
ellipse(908, 462, 6, 6, C(30, 50, 80));
ellipse(796, 524, 14, 14, C(220, 238, 250, 110));
ellipse(762, 556, 9, 9, C(220, 238, 250, 110));

// --- the alarm clock: small, red, completely losing it (left side)
// legs mid-sprint, going nowhere
line(238, 742, 188, 838, 30, C(70, 70, 84));
line(318, 742, 372, 824, 30, C(70, 70, 84));
ellipse(176, 850, 44, 20, C(52, 52, 66));
ellipse(386, 836, 44, 20, C(52, 52, 66));
// motion dashes behind the feet
for (const [dx, dy] of [[96, 812], [76, 852], [120, 884]] as const)
  line(dx, dy, dx + 56, dy, 10, C(160, 176, 220, 170));
// body: classic twin-bell clock
ellipse(278, 566, 196, 196, C(226, 64, 60));
ellipse(278, 566, 168, 168, C(250, 246, 236));
ellipse(278, 566, 168, 168, C(255, 255, 255, 0));
// hour ticks (dots, not numerals — no text rule)
for (let h = 0; h < 12; h++) {
  const a = (h / 12) * Math.PI * 2;
  const big = h % 3 === 0;
  ellipse(278 + Math.sin(a) * 138, 566 - Math.cos(a) * 138, big ? 13 : 8, big ? 13 : 8, C(70, 70, 84));
}
// hands pointing at way-too-early, second hand a blur
line(278, 566, 278, 452, 17, C(52, 52, 66));
line(278, 566, 362, 606, 13, C(52, 52, 66));
for (const a of [-0.5, -0.25, 0, 0.25])
  line(278, 566, 278 + Math.sin(a + 2.4) * 120, 566 - Math.cos(a + 2.4) * 120, 6, C(226, 64, 60, 120));
ellipse(278, 566, 19, 19, C(226, 64, 60));
// panicked face on the dial: wide eyes above the hands, open mouth
ellipse(226, 516, 21, 26, C(52, 52, 66));
ellipse(330, 516, 21, 26, C(52, 52, 66));
ellipse(219, 506, 7, 9, C(255, 255, 255));
ellipse(323, 506, 7, 9, C(255, 255, 255));
line(202, 478, 248, 466, 10, C(52, 52, 66)); // raised brows
line(308, 466, 354, 478, 10, C(52, 52, 66));
ellipse(278, 652, 26, 32, C(120, 44, 44)); // shouting mouth
ellipse(278, 666, 16, 14, C(238, 120, 128));
// bells + hammer, ringing themselves ragged
line(168, 452, 128, 372, 22, C(70, 70, 84));
line(388, 452, 428, 372, 22, C(70, 70, 84));
ellipse(118, 356, 72, 52, C(244, 190, 84));
ellipse(438, 356, 72, 52, C(244, 190, 84));
ellipse(96, 340, 30, 18, C(255, 228, 160));
ellipse(416, 340, 30, 18, C(255, 228, 160));
line(278, 392, 278, 330, 16, C(70, 70, 84));
ellipse(278, 318, 24, 24, C(226, 64, 60));
// sound arcs blasting toward the cat, bouncing off the paw
for (const r of [70, 118, 166])
  arc(452, 566, r, -Math.PI * 0.32, Math.PI * 0.32, 13, C(255, 214, 110, 230 - r));
// arms: one banging a cymbal, one waving a feather at the cat's nose
line(118, 620, 52, 712, 34, C(226, 64, 60));
ellipse(48, 736, 58, 58, C(244, 190, 84)); // cymbal
ellipse(48, 736, 20, 20, C(214, 158, 60));
line(438, 620, 496, 688, 34, C(226, 64, 60));
// feather on a stick, tickling distance from the nose
line(496, 688, 530, 742, 9, C(160, 116, 76));
ellipse(540, 756, 38, 17, C(170, 220, 240));
ellipse(528, 742, 26, 12, C(200, 236, 248));
// sweat drops flying off the clock
function sweatDrop(dx: number, dy: number, s: number): void {
  ellipse(dx, dy, 13 * s, 19 * s, C(150, 210, 246));
  poly(
    [
      [dx - 11 * s, dy - 8 * s],
      [dx + 11 * s, dy - 8 * s],
      [dx, dy - 34 * s],
    ],
    C(150, 210, 246),
  );
}
sweatDrop(96, 470, 1);
sweatDrop(64, 540, 0.8);
sweatDrop(470, 452, 0.9);
sweatDrop(500, 520, 0.7);
// discarded attempts on the floor: trumpet, bucket, tiny drum
poly([[120, 940], [216, 912], [216, 968]], C(244, 190, 84)); // trumpet bell
rrect(216, 928, 300, 952, 8, C(226, 168, 70));
poly([[330, 972], [414, 972], [402, 896], [342, 896]], C(120, 170, 200)); // bucket
ellipse(372, 896, 32, 10, C(190, 226, 246));
ellipse(150, 896, 40, 12, C(150, 210, 246, 160)); // spilled water

// --- PNG encode (filter-0 rows, zlib deflate, CRC32 chunks)
const crcTable = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  let crc = 0xffffffff;
  for (const b of body) crc = crcTable[(crc ^ b) & 0xff] ^ (crc >>> 8);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([len, body, tail]);
}
const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0;
  raw.set(buf.subarray(y * W * 4, (y + 1) * W * 4), y * (1 + W * 4) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8;
ihdr[9] = 6;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
if (png.length > 1048576) throw new Error(`gate: ${png.length} bytes over 1 MiB`);
if (png.readUInt32BE(16) !== 1024 || png.readUInt32BE(20) !== 1024)
  throw new Error("gate: PNG must be 1024x1024");

const out = process.env.ENTRY_OUT ?? "/output/entry.png";
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, png, { mode: 0o644 });
chmodSync(out, 0o644);
console.log(`wrote ${png.length} byte 1024x1024 PNG to ${out}`);
