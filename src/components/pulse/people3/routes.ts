/**
 * Where the people3 pages live while they are previews. On promotion set
 * BASE to "" and every internal link between the three pages follows.
 */
export const BASE = "/preview";

export const teamHref = (id?: string) => BASE + "/team" + (id ? "/" + id : "");
export const aboutHref = () => BASE + "/about";
export const startHref = (query = "") => "/start" + query;

/** The one primary action, worded the same everywhere. */
export const ACTION = "Start a project";
