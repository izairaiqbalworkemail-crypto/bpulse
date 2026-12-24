/**
 * The browser reads a WebP cover beside each original. The originals stay
 * because the share cards embed them as PNG.
 */
export function projectImage(src: string): string {
  return src.replace(/\.(png|jpe?g)$/i, ".webp");
}