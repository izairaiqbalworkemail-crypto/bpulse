/**
 * The post-conversion confirmation address. The id is the submission UUID
 * returned by a successful enquiry, never a client-generated guess.
 */
export function thankYouPath(id: string): string {
  return `/thank-you?id=${encodeURIComponent(id)}`;
}