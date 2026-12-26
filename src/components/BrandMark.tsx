import { brandLogo } from "@/lib/brand-marks";
import s from "./brand-mark.module.css";

/** A technology's brand mark. Decorative: the name stays in the text beside it. */
export function BrandMark({
  name,
  size = 22,
  hero = false,
}: {
  name: string;
  size?: number;
  hero?: boolean;
}) {
  const src = brandLogo(name);
  if (!src) return null;
  return (
    <span
      className={hero ? `${s.mark} ${s.hero}` : s.mark}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* Local brand SVGs and one PNG. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" width={size} height={size} />
    </span>
  );
}
