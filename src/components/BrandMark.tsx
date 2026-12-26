import { brandLogo, brandMarkWide } from "@/lib/brand-marks";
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
  const wide = brandMarkWide(name);
  const width = wide ? Math.round(size * 1.8) : size;
  return (
    <span
      className={[s.mark, hero ? s.hero : "", wide ? s.wide : ""].filter(Boolean).join(" ")}
      style={{ width, height: size }}
      aria-hidden="true"
    >
      {/* Local brand files. The name stays in the text beside the mark. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" width={width} height={size} />
    </span>
  );
}
