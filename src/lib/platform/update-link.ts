/** Screen links from both the editor and older saved records before rendering. */
export function demonstrationLink(value: string | null | undefined): string | null {
  if (!value || value.length > 400) return null;
  try {
    const link = new URL(value);
    if (link.username || link.password) return null;
    const local =
      process.env.NODE_ENV !== "production" &&
      link.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(link.hostname);
    return link.protocol === "https:" || local ? link.href : null;
  } catch {
    return null;
  }
}
