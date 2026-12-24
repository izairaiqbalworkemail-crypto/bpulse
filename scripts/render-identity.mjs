// Renders the whole brand kit from one drawing. Run: node scripts/render-identity.mjs
import { Resvg } from "@resvg/resvg-js";
import fs from "node:fs";

const G = "#171923";
const B = "#3B3BFF"; // the studio blue tile
const O = "#FF5A36"; // the orange dot
const W = "#ffffff";

/**
 * The mark: a lowercase b whose bowl is a crescent, with an orange dot in the
 * counter. Drawn on the 32 grid. The crescent is a disc minus an offset notch,
 * cut with a mask; each call takes a unique id so several marks can share one
 * SVG without colliding.
 */
const bowl = (id, ink) =>
  `<defs><mask id="${id}"><circle cx="18.4" cy="17.8" r="6.2" fill="#fff"/><circle cx="15.0" cy="13.1" r="3.55" fill="#000"/></mask></defs>` +
  `<rect x="9" y="9" width="16" height="16" fill="${ink}" mask="url(#${id})"/>`;

const markBody = (id, ink = W) =>
  `${bowl(id, ink)}<rect x="10.6" y="6.7" width="3.3" height="18.6" rx="1.65" fill="${ink}"/><circle cx="17.9" cy="12.2" r="2.5" fill="${O}"/>`;

// The blue tile. The 32px favicon drops nothing: the mark is already simple.
const mark = (id) => `<rect width="32" height="32" rx="7.5" fill="${B}"/>${markBody(id)}`;
// The bare mark, for lockups on a light ground and the wide watermarks.
const bare = (id, ink = W) => markBody(id, ink);

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const sans = `font-family="Helvetica Neue, Arial, sans-serif"`;

// The drawn wordmark, ending in the dot.
const word = (fill) =>
  `<g transform="translate(36 10) scale(.125)"><g fill="none" stroke="${fill}" stroke-width="22"><path d="M11 -70V100"/><circle cx="50" cy="50" r="39"/><g transform="translate(120 0)"><path d="M11 0V170"/><circle cx="50" cy="50" r="39"/></g><g transform="translate(240 0)"><path d="M11 0V55a34 34 0 0 0 68 0V0M79 0V100"/></g><g transform="translate(358 0)"><path d="M11 -70V100"/></g><g transform="translate(400 0)"><path d="M57.3 18.5A26 19.5 0 1 0 36 50A26 19.5 0 1 1 14.7 81.5"/></g><g transform="translate(490 0)"><path d="M11 50H89A39 39 0 1 0 77.6 77.6"/></g></g><circle cx="629" cy="89" r="25" fill="${O}"/></g>`;

const icon = svg(32, 32, mark("m1"));
const avatar = svg(32, 32, `<rect width="32" height="32" fill="${B}"/>${markBody("m2")}`);
const lock = (ink, id) => `<g transform="scale(.9) translate(0 1.8)">${mark(id)}</g><g transform="translate(-2 0)">${word(ink)}</g>`;
const lockup = (ink, id) => svg(140, 32, lock(ink, id));
// The mark again, large, for the wide formats.
const flown = (x, y, k, id) => `<g transform="translate(${x} ${y}) scale(${k})" opacity=".14">${bare(id)}</g>`;

const cover = svg(
  1584,
  396,
  `<rect width="1584" height="396" fill="${G}"/>${flown(1210, 20, 9.4, "c1")}<g transform="translate(96 115) scale(5.2)">${lock("#fff", "c2")}</g><text x="96" y="336" ${sans} font-weight="500" font-size="25" fill="#A9AEC4">Independent engineering studio · AI, web and mobile products</text>`,
);

// LinkedIn company page cover. The page logo overlaps the lower left, so the lockup sits right of it.
const pageCover = svg(
  1128,
  191,
  `<rect width="1128" height="191" fill="${G}"/>${flown(900, -30, 7.6, "p1")}<g transform="translate(330 40) scale(2.5)">${lock("#fff", "p2")}</g><text x="330" y="160" ${sans} font-weight="500" font-size="19" fill="#A9AEC4">Independent engineering studio · AI, web and mobile products</text>`,
);

const b64 = (f) => `data:image/${f.endsWith("png") ? "png" : "jpeg"};base64,` + fs.readFileSync("public/team/" + f).toString("base64");
const faces = ["aneeb.jpg", "fizza.jpg", "najiullah.png", "suhaib.png", "moiz.jpeg", "hassan.jpg"]
  .map((f, i) => { const x = 106 + i * 54; return `<clipPath id="f${i}"><circle cx="${x}" cy="508" r="32"/></clipPath><circle cx="${x}" cy="508" r="37" fill="${G}"/><image href="${b64(f)}" x="${x - 32}" y="476" width="64" height="64" preserveAspectRatio="xMidYMid slice" clip-path="url(#f${i})"/>`; })
  .join("");
const card = svg(
  1200,
  630,
  `<rect width="1200" height="630" fill="${G}"/>${flown(800, 60, 12.5, "k1")}<g transform="translate(64 60) scale(1.9)">${lock("#fff", "k2")}</g><g ${sans} font-weight="700" font-size="74" letter-spacing="-3" fill="#fff"><text x="70" y="248">Great products</text><text x="70" y="328">begin with</text><text x="70" y="408" fill="#8F9BFF">the right people.</text></g>${faces}<text x="430" y="502" ${sans} font-weight="700" font-size="23" fill="#fff">A team of 12 you can meet</text><text x="430" y="532" ${sans} font-size="20" fill="#A9AEC4">AI, web and mobile · Lahore</text>`,
);

const D = "public/bpulse-brand/identity/";
const files = {
  "public/icon.svg": icon,
  [D + "bpulse-mark.svg"]: icon,
  [D + "bpulse-avatar.svg"]: avatar,
  [D + "bpulse-lockup-light.svg"]: lockup(G, "l1"),
  [D + "bpulse-lockup-dark.svg"]: lockup("#fff", "l2"),
};
for (const [p, s] of Object.entries(files)) fs.writeFileSync(p, s + "\n");
const png = (s, w, p) => fs.writeFileSync(p, new Resvg(s, { fitTo: { mode: "width", value: w }, font: { loadSystemFonts: true } }).render().asPng());
png(icon, 32, "public/favicon.png");
png(icon, 180, "public/apple-icon.png");
png(icon, 512, "public/logo.png");
png(icon, 1024, D + "bpulse-mark-1024.png");
png(avatar, 800, D + "bpulse-avatar-800.png");
png(cover, 1584, D + "bpulse-linkedin-cover-1584x396.png");
png(card, 1200, D + "bpulse-social-card-1200x630.png");
png(pageCover, 1128, D + "bpulse-linkedin-page-cover-1128x191.png");
png(lockup(G, "l3"), 1400, D + "bpulse-lockup-light.png");
png(lockup("#fff", "l4"), 1400, D + "bpulse-lockup-dark.png");
console.log("brand kit rendered");