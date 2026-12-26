// Renders the whole brand kit from one drawing. Run: node scripts/render-identity.mjs
import { Resvg } from "@resvg/resvg-js";
import fs from "node:fs";

const G = "#171923";
const B = "#3346ED"; // the studio blue tile
const O = "#FA684C"; // the coral dot
const W = "#ffffff";

/**
 * The mark: a white stem and crescent with a coral dot, drawn on the 500 grid.
 * Geometry matches src/lib/mark.ts.
 */
const PATH =
  "M113.28 107.53L113.45 104.13L114.77 97.47L115.92 94.26L119.12 88.27L123.44 83.02L128.69 78.71L131.61 76.96L137.89 74.36L141.19 73.53L147.95 72.86L151.35 73.03L158.01 74.36L161.22 75.50L167.21 78.71L172.46 83.02L176.77 88.27L179.98 94.26L181.12 97.47L182.45 104.13L182.62 202.15L182.77 204.40L183.34 205.41L183.85 205.41L184.88 204.76L191.41 198.34L197.75 192.80L207.03 186.05L218.75 179.42L225.59 176.29L231.45 174.01L239.75 171.28L246.58 169.51L261.72 167.17L272.95 166.55L283.20 166.99L283.69 167.48L289.22 168.07L286.13 171.39L286.13 171.88L285.64 171.88L284.67 172.85L284.67 173.34L280.65 177.73L276.01 184.08L271.15 192.38L267.81 200.20L265.22 208.98L263.86 216.80L263.69 229.00L264.18 235.24L263.76 236.74L262.11 237.93L254.88 240.39L248.54 243.41L243.16 246.91L238.28 251.02L233.26 256.35L229.42 261.72L225.55 269.04L223.29 275.39L221.82 283.20L221.75 291.99L223.00 299.80L225.34 307.13L229.61 315.43L234.20 321.78L239.75 327.34L247.07 332.55L252.44 335.37L257.81 337.43L263.18 338.84L269.53 339.75L275.39 339.80L279.79 339.30L286.13 337.97L291.99 335.95L297.85 333.02L303.22 329.47L307.62 325.66L312.60 320.31L316.03 315.43L318.95 310.06L321.11 304.69L322.99 298.03L323.88 296.78L325.33 296.35L332.52 296.87L339.84 296.85L343.75 296.54L353.03 294.84L361.33 292.25L370.61 287.94L376.95 284.02L383.30 279.10L391.50 271.10L392.09 275.39L392.58 275.88L392.58 278.81L393.49 287.60L393.51 292.97L392.93 300.78L392.12 307.13L390.54 315.43L388.44 323.73L386.18 330.57L380.23 344.73L376.15 352.05L372.37 357.91L367.35 364.75L361.10 372.07L358.37 374.90L351.56 381.15L343.75 387.24L336.91 391.79L329.59 396.00L319.34 400.76L309.57 404.27L298.83 407.15L290.04 408.66L280.27 409.57L265.63 409.60L252.44 408.12L246.58 407.00L238.77 405.05L233.89 403.60L228.52 401.61L216.80 396.33L206.05 389.92L196.78 382.92L190.44 377.34L185.50 372.26L183.66 371.20L183.18 371.39L182.78 372.26L182.45 377.90L181.12 384.56L179.98 387.76L176.77 393.76L174.75 396.49L169.94 401.30L167.21 403.32L161.22 406.53L158.01 407.67L151.35 409.00L147.95 409.17L141.19 408.50L137.89 407.67L131.61 405.07L125.96 401.30L121.15 396.49L119.12 393.76L115.92 387.76L113.95 381.26L113.28 374.50L113.28 107.53Z";

const markBody = (ink = W) =>
  `<path d="${PATH}" fill="${ink}"/><circle cx="335.89" cy="225.11" r="47.69" fill="${O}"/>`;

// Square tile, matching the reference. Lockups still place it on a 32 box.
const mark = () =>
  `<g transform="scale(${32 / 500})"><rect width="500" height="500" fill="${B}"/>${markBody()}</g>`;
const bare = (ink = W) => `<g transform="scale(${32 / 500})">${markBody(ink)}</g>`;

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const sans = `font-family="Helvetica Neue, Arial, sans-serif"`;

// The drawn wordmark, ending in the dot.
const word = (fill) =>
  `<g transform="translate(36 10) scale(.125)"><g fill="none" stroke="${fill}" stroke-width="22"><path d="M11 -70V100"/><circle cx="50" cy="50" r="39"/><g transform="translate(120 0)"><path d="M11 0V170"/><circle cx="50" cy="50" r="39"/></g><g transform="translate(240 0)"><path d="M11 0V55a34 34 0 0 0 68 0V0M79 0V100"/></g><g transform="translate(358 0)"><path d="M11 -70V100"/></g><g transform="translate(400 0)"><path d="M57.3 18.5A26 19.5 0 1 0 36 50A26 19.5 0 1 1 14.7 81.5"/></g><g transform="translate(490 0)"><path d="M11 50H89A39 39 0 1 0 77.6 77.6"/></g></g><circle cx="629" cy="89" r="25" fill="${O}"/></g>`;

const icon = svg(500, 500, `<rect width="500" height="500" fill="${B}"/>${markBody()}`);
const avatar = icon;
const lock = (ink) => `<g transform="scale(.9) translate(0 1.8)">${mark()}</g><g transform="translate(-2 0)">${word(ink)}</g>`;
const lockup = (ink) => svg(140, 32, lock(ink));
// The mark again, large, for the wide formats.
const flown = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" opacity=".14">${bare()}</g>`;

const cover = svg(
  1584,
  396,
  `<rect width="1584" height="396" fill="${G}"/>${flown(1210, 20, 9.4)}<g transform="translate(96 115) scale(5.2)">${lock("#fff")}</g><text x="96" y="336" ${sans} font-weight="500" font-size="25" fill="#A9AEC4">Independent engineering studio · AI, web and mobile products</text>`,
);

// LinkedIn company page cover. The page logo overlaps the lower left, so the lockup sits right of it.
const pageCover = svg(
  1128,
  191,
  `<rect width="1128" height="191" fill="${G}"/>${flown(900, -30, 7.6)}<g transform="translate(330 40) scale(2.5)">${lock("#fff")}</g><text x="330" y="160" ${sans} font-weight="500" font-size="19" fill="#A9AEC4">Independent engineering studio · AI, web and mobile products</text>`,
);

const b64 = (f) => `data:image/${f.endsWith("png") ? "png" : "jpeg"};base64,` + fs.readFileSync("public/team/" + f).toString("base64");
const faces = ["aneeb.jpg", "fizza.jpg", "najiullah.png", "suhaib.png", "moiz.jpeg", "hassan.jpg"]
  .map((f, i) => { const x = 106 + i * 54; return `<clipPath id="f${i}"><circle cx="${x}" cy="508" r="32"/></clipPath><circle cx="${x}" cy="508" r="37" fill="${G}"/><image href="${b64(f)}" x="${x - 32}" y="476" width="64" height="64" preserveAspectRatio="xMidYMid slice" clip-path="url(#f${i})"/>`; })
  .join("");
const card = svg(
  1200,
  630,
  `<rect width="1200" height="630" fill="${G}"/>${flown(800, 60, 12.5)}<g transform="translate(64 60) scale(1.9)">${lock("#fff")}</g><g ${sans} font-weight="700" font-size="74" letter-spacing="-3" fill="#fff"><text x="70" y="248">Great products</text><text x="70" y="328">begin with</text><text x="70" y="408" fill="#8F9BFF">the right people.</text></g>${faces}<text x="430" y="502" ${sans} font-weight="700" font-size="23" fill="#fff">A team of 12 you can meet</text><text x="430" y="532" ${sans} font-size="20" fill="#A9AEC4">AI, web and mobile · Lahore</text>`,
);

const D = "public/bpulse-brand/identity/";
const files = {
  "public/icon.svg": icon,
  [D + "bpulse-mark.svg"]: icon,
  [D + "bpulse-avatar.svg"]: avatar,
  [D + "bpulse-lockup-light.svg"]: lockup(G),
  [D + "bpulse-lockup-dark.svg"]: lockup("#fff"),
};
for (const [p, s] of Object.entries(files)) fs.writeFileSync(p, s + "\n");
const png = (s, w, p) => fs.writeFileSync(p, new Resvg(s, { fitTo: { mode: "width", value: w }, font: { loadSystemFonts: true } }).render().asPng());
png(icon, 512, "public/favicon.png");
png(icon, 180, "public/apple-icon.png");
png(icon, 2048, "public/logo.png");
png(icon, 2048, D + "bpulse-mark-1024.png");
png(avatar, 800, D + "bpulse-avatar-800.png");
png(cover, 1584, D + "bpulse-linkedin-cover-1584x396.png");
png(card, 1200, D + "bpulse-social-card-1200x630.png");
png(pageCover, 1128, D + "bpulse-linkedin-page-cover-1128x191.png");
png(lockup(G), 1400, D + "bpulse-lockup-light.png");
png(lockup("#fff"), 1400, D + "bpulse-lockup-dark.png");
console.log("brand kit rendered");
