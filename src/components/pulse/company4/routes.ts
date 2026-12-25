import { bookingUrl } from "@/content/booking";

/**
 * Where the company4 pages live while they are previews. On promotion set
 * BASE to "" and every link between the two pages follows.
 */
export const BASE = "";

export const contactHref = (way?: "call" | "message" | "email") =>
  BASE + "/contact" + (way ? `?way=${way}#reach` : "");

/** The scheduling link when the owner has set one, the call request form otherwise. */
export const callHref = bookingUrl ?? contactHref("call");
export const callIsExternal = bookingUrl !== null;
export const teamHref = (id?: string) => "/team" + (id ? "/" + id : "");
