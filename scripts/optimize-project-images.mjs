#!/usr/bin/env node
/**
 * Converts the project covers to WebP at a web-appropriate width.
 *
 * The originals stay in `public/projects` because the share cards embed them
 * as PNG. The browser reads the `.webp` beside each original, through
 * `src/lib/project-image.ts`.
 *
 * Run: node scripts/optimize-project-images.mjs
 */
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const DIR = join(process.cwd(), "public/projects");
const MAX_WIDTH = 1200;

const files = readdirSync(DIR).filter((f) => /\.(png|jpe?g)$/i.test(f));
let saved = 0;
let before = 0;
let after = 0;

for (const file of files) {
  const src = join(DIR, file);
  const out = join(DIR, file.replace(/\.(png|jpe?g)$/i, ".webp"));
  const meta = await sharp(src).metadata();
  const width = Math.min(MAX_WIDTH, meta.width ?? MAX_WIDTH);
  await sharp(src)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 80, effort: 4 })
    .toFile(out);
  before += statSync(src).size;
  after += statSync(out).size;
  saved++;
}

console.log(
  `converted ${saved} covers · ${(before / 1024 / 1024).toFixed(1)} MB → ${(
    after /
    1024 /
    1024
  ).toFixed(1)} MB`,
);