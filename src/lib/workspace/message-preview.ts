/** Never use an internal author email, link token, or quoted thread as a preview. */
export function messagePreview(body: string) {
  const line = body.split(
    /(?:^|\n)\s*(?:>|On .+ wrote:|-----Original Message-----)/i
  )[0];
  const plain = line
    .replace(/https?:\/\/\S+|www\.\S+|\S+@\S+|\b[a-z0-9_-]{32,}\b/gi, "…")
    .replace(/[\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!plain || /^(?:…\s*)+$/.test(plain)) return "Open conversation";
  const chars = Array.from(plain);
  return chars.length > 100
    ? chars.slice(0, 99).join("").trimEnd() + "…"
    : plain;
}
