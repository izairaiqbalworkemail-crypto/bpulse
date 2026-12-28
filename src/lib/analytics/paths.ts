/** Shared with the consent bootstrap that runs before React hydration. */
export const privateAnalyticsPath = /^\/(?:admin|studio|workspace|portal|(?:brief|report|read|match|careers\/(?:diagnostic|status))\/)/;

export function isPublicAnalyticsPath(pathname: string): boolean {
  return !privateAnalyticsPath.test(pathname);
}
