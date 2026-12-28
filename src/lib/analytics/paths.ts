/**
 * Public measurement skips private, token and diagnostic routes. The same
 * rule applies to Umami page events and to Google Analytics 4.
 */
export function isPublicAnalyticsPath(pathname: string): boolean {
  if (/^\/(?:brief|report|read|match|careers\/(?:diagnostic|status))\//.test(pathname)) {
    return false;
  }
  if (pathname.startsWith("/admin")) return false;
  if (pathname.startsWith("/studio")) return false;
  if (pathname.startsWith("/workspace")) return false;
  if (pathname.startsWith("/portal")) return false;
  return true;
}
