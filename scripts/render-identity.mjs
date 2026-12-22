// Renders the whole brand kit from one drawing. Run: node scripts/render-identity.mjs
import { Resvg } from "@resvg/resvg-js";
import fs from "node:fs";

const G = "#171923";
const B = "#3B2BFF";
const L = "#C8FF3D";
// The mark, drawn on its own grid (x -30..330, y -260..190): a lowercase b
// whose bowl is a play button, then a cursor block.
const glyph = (ink, acc, sw = 60) => `<g fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="M0 -230V160"/><path d="M0 -60L190 50L0 160Z"/></g>${acc ? `<rect x="254" y="130" width="76" height="60" rx="8" fill="${acc}"/>` : ""}`;
// The mark fitted to a 32 grid, bare, for lockups and the wide formats.
const kite = (ink, acc = L) => `<g transform="translate(16 16) scale(.066) translate(-150 35)">${glyph(ink, acc)}</g>`;
const defs = "";
// The blue tile. The 32px favicon drops the cursor and thickens the b.
const mark = `<rect width="32" height="32" rx="7.5" fill="${B}"/><g transform="translate(16 16) scale(.0448) translate(-150 35)">${glyph("#fff", L)}</g>`;
const small = `<rect width="32" height="32" rx="7.5" fill="${B}"/><g transform="translate(16.5 16) scale(.0525) translate(-95 35)">${glyph("#fff", null, 72)}</g>`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${defs}${body}</svg>`;
const sans = `font-family="Helvetica Neue, Arial, sans-serif"`;
// The drawn wordmark, ending in the cursor.
const word = (fill, acc = L) => `<g transform="translate(36 10) scale(.125)"><g fill="none" stroke="${fill}" stroke-width="22"><path d="M11 -70V100"/><circle cx="50" cy="50" r="39"/><g transform="translate(120 0)"><path d="M11 0V170"/><circle cx="50" cy="50" r="39"/></g><g transform="translate(240 0)"><path d="M11 0V55a34 34 0 0 0 68 0V0M79 0V100"/></g><g transform="translate(358 0)"><path d="M11 -70V100"/></g><g transform="translate(400 0)"><path d="M57.3 18.5A26 19.5 0 1 0 36 50A26 19.5 0 1 1 14.7 81.5"/></g><g transform="translate(490 0)"><path d="M11 50H89A39 39 0 1 0 77.6 77.6"/></g></g><rect x="604" y="78" width="50" height="22" rx="3" fill="${acc}"/></g>`;

const icon = svg(32, 32, mark);
const avatar = svg(32, 32, `<rect width="32" height="32" fill="${B}"/><g transform="translate(16 16) scale(.0406) translate(-150 35)">${glyph("#fff", L)}</g>`);
const lock = (ink, acc) => `<g transform="scale(.9) translate(0 1.8)">${mark}</g><g transform="translate(-2 0)">${word(ink, acc)}</g>`;
const lockup = (ink, acc) => svg(140, 32, lock(ink, acc));
// The mark again, large, for the wide formats.
const flown = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" opacity=".14">${kite("#fff", "#fff")}</g>`;
const cover = svg(1584, 396, `<rect width="1584" height="396" fill="${G}"/>${flown(1210, 20, 9.4, 760, 396)}<g transform="translate(96 115) scale(5.2)">${lock("#fff", L)}</g><text x="96" y="336" ${sans} font-weight="500" font-size="25" fill="#A9AEC4">Independent engineering studio · AI, web and mobile products</text>`);

// LinkedIn company page cover. The page logo overlaps the lower left, so the lockup sits right of it.
const pageCover = svg(1128, 191, `<rect width="1128" height="191" fill="${G}"/>${flown(900, -30, 7.6)}<g transform="translate(330 40) scale(2.5)">${lock("#fff", L)}</g><text x="330" y="160" ${sans} font-weight="500" font-size="19" fill="#A9AEC4">Independent engineering studio · AI, web and mobile products</text>`);

const b64 = (f) => `data:image/${f.endsWith("png") ? "png" : "jpeg"};base64,` + fs.readFileSync("public/team/" + f).toString("base64");
const faces = ["aneeb.jpg", "fizza.jpg", "najiullah.png", "suhaib.png", "moiz.jpeg", "hassan.jpg"]
  .map((f, i) => { const x = 106 + i * 54; return `<clipPath id="f${i}"><circle cx="${x}" cy="508" r="32"/></clipPath><circle cx="${x}" cy="508" r="37" fill="${G}"/><image href="${b64(f)}" x="${x - 32}" y="476" width="64" height="64" preserveAspectRatio="xMidYMid slice" clip-path="url(#f${i})"/>`; })
  .join("");
const card = svg(1200, 630, `<rect width="1200" height="630" fill="${G}"/>${flown(800, 60, 12.5, 520, 630)}<g transform="translate(64 60) scale(1.9)">${lock("#fff", L)}</g><g ${sans} font-weight="700" font-size="74" letter-spacing="-3" fill="#fff"><text x="70" y="248">Great products</text><text x="70" y="328">begin with</text><text x="70" y="408" fill="#8F9BFF">the right people.</text></g>${faces}<text x="430" y="502" ${sans} font-weight="700" font-size="23" fill="#fff">A team of 12 you can meet</text><text x="430" y="532" ${sans} font-size="20" fill="#A9AEC4">AI, web and mobile · Lahore</text>`);

const D = "public/bpulse-brand/identity/";
const files = { "public/icon.svg": svg(32, 32, small), [D + "bpulse-mark.svg"]: icon, [D + "bpulse-avatar.svg"]: avatar, [D + "bpulse-lockup-light.svg"]: lockup(G, B), [D + "bpulse-lockup-dark.svg"]: lockup("#fff", L) };
for (const [p, s] of Object.entries(files)) fs.writeFileSync(p, s + "\n");
const png = (s, w, p) => fs.writeFileSync(p, new Resvg(s, { fitTo: { mode: "width", value: w }, font: { loadSystemFonts: true } }).render().asPng());
png(svg(32, 32, small), 32, "public/favicon.png"); png(icon, 180, "public/apple-icon.png"); png(icon, 512, "public/logo.png"); png(icon, 1024, D + "bpulse-mark-1024.png");
png(avatar, 800, D + "bpulse-avatar-800.png"); png(cover, 1584, D + "bpulse-linkedin-cover-1584x396.png"); png(card, 1200, D + "bpulse-social-card-1200x630.png");
png(pageCover, 1128, D + "bpulse-linkedin-page-cover-1128x191.png"); png(lockup(G, B), 1400, D + "bpulse-lockup-light.png"); png(lockup("#fff", L), 1400, D + "bpulse-lockup-dark.png");
