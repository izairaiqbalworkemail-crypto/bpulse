import type { EnquiryOrigin } from "./origin";

/** Called only on submit. The API resolves these IDs against the public register. */
export function currentOrigin(): EnquiryOrigin {
  const params = new URLSearchParams(window.location.search);
  const result: EnquiryOrigin = {};
  for (const key of ["person", "project", "capability", "mission"] as const) {
    const values = params.getAll(key);
    if (values.length === 1) result[key] = values[0];
  }
  return result;
}
