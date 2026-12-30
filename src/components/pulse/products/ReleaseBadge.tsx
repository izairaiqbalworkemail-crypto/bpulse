import { releaseLabel, type ReleaseState } from "@/content/products";
import work from "../work4/w4.module.css";

export function ReleaseBadge({
  release,
  className,
  showKind = false,
}: {
  release: ReleaseState;
  className: string;
  showKind?: boolean;
}) {
  const kind =
    release === "generally-available" ? "live" : release === "early-access" ? "studio" : "beta";
  return (
    <span className={`${work.status} ${className}`} data-kind={kind}>
      <i aria-hidden="true" />
      {showKind && "Studio product · "}
      {releaseLabel[release]}
    </span>
  );
}
