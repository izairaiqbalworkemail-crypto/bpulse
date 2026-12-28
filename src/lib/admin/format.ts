/**
 * Small, pure formatters shared by the operations pages.
 *
 * They are deliberately explicit about absence: a missing date is "not set",
 * never today, and a missing number is "not counted", never zero.
 */

export function displayDate(value: string | Date | null | undefined): string {
  if (!value) return "not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "not set";
  return date.toISOString().slice(0, 10);
}

export function displayDateTime(value: string | Date | null | undefined): string {
  if (!value) return "not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "not set";
  return `${date.toISOString().slice(0, 10)} ${date.toISOString().slice(11, 16)}`;
}

/** "just now", "12m ago", "3h ago", "2d ago", then a date. */
export function timeAgo(value: string | null | undefined, now: Date = new Date()): string {
  if (!value) return "unknown";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "unknown";
  const seconds = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 14) return `${days}d ago`;
  return displayDate(value);
}

export function initialsOf(value: string | null | undefined): string {
  if (!value) return "?";
  const trimmed = value.trim();
  if (!trimmed) return "?";
  // A name with words: the initials of its first two words.
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length > 1) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  // A handle or an email: the first two letters of the first token.
  const [head] = trimmed.split(/[@._-]+/).filter(Boolean);
  return (head ?? trimmed).slice(0, 2).toUpperCase();
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** A count that may be unknown, so it never reads as a real zero. */
export function countLabel(value: number | null, empty = "not counted"): string {
  return value === null ? empty : String(value);
}
