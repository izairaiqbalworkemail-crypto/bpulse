/** Shared with the consent bootstrap that runs before React hydration. */
export const privateAnalyticsPath = /^\/(?:careers\/application|admin|studio|workspace|portal|(?:brief|report|read|match|careers\/(?:diagnostic|status))\/)/;

export function isPublicAnalyticsPath(pathname: string): boolean {
  return !privateAnalyticsPath.test(pathname);
}
