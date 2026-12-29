// Hand-written companions for Mission 013 routes that are not yet in the
// generated OpenAPI client. Same cookie session and error shape.

import { ApiError } from "./client";

async function postJSON(path: string, body: unknown, org?: string): Promise<void> {
  const suffix = org ? `?org=${encodeURIComponent(org)}` : "";
  const response = await fetch(`/api/v1${path}${suffix}`, {
    method: "POST",
    credentials: "include",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const problem = (await response.json().catch(() => ({}))) as { detail?: string; code?: string; title?: string; status?: number; type?: string };
    throw new ApiError(response.status, {
      title: problem.title ?? "Request failed",
      detail: problem.detail,
      code: problem.code,
    });
  }
}

export function updateProjectStatus(
  projectId: string,
  body: { stage?: string; health?: string },
  org?: string,
): Promise<void> {
  return postJSON(`/admin/projects/${encodeURIComponent(projectId)}/status`, body, org);
}

export function updateMilestone(
  projectId: string,
  milestoneId: string,
  body: { status?: string; target_at?: string },
  org?: string,
): Promise<void> {
  return postJSON(
    `/admin/projects/${encodeURIComponent(projectId)}/milestones/${encodeURIComponent(milestoneId)}`,
    body,
    org,
  );
}
