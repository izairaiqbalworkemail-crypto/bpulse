/**
 * Where the people, about and start pages live. Every internal link follows.
 */
export const BASE = "";

export const teamHref = (id?: string) =>
  BASE + "/team" + (id ? "/" + id : "");

export const startHref = (query = "") => BASE + "/start" + query;

/** The one primary action, worded the same everywhere. */
export const ACTION = "Start a project";
