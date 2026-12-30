import { headers } from "next/headers";
import { notFound } from "next/navigation";
import {
  readSessionFromCookieHeader,
  readStudioAllowlist,
} from "@/lib/security/studio-auth";

function members(value?: string) {
  const allowed = readStudioAllowlist();
  return (value || "")
    .toLowerCase()
    .split(/[,;\s]+/)
    .filter((v) => v && allowed.includes(v));
}
export function team() {
  const owners = members(process.env.CAREERS_OWNERS);
  const recruiters = [
    ...new Set([...owners, ...members(process.env.CAREERS_RECRUITERS)]),
  ];
  const reviewers = members(process.env.CAREERS_REVIEWERS).filter(
    (v) => !recruiters.includes(v)
  );
  return { owners, recruiters, reviewers };
}
export function permissions(email: string) {
  const t = team();
  return {
    email,
    owner: t.owners.includes(email),
    recruiter: t.recruiters.includes(email),
    reviewer: t.reviewers.includes(email),
  };
}
export async function staff() {
  const session = readSessionFromCookieHeader((await headers()).get("cookie"));
  if (!session) notFound();
  const user = permissions(session.email);
  if (!user.recruiter && !user.reviewer) notFound();
  return user;
}
