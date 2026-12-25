import Image from "next/image";
import s from "./Browser.module.css";

/** A real 1440 by 900 capture inside browser chrome drawn in code. */
export function Browser({
  host,
  src,
  alt,
  sizes,
  lead = false,
  dark = false,
  className,
}: {
  host: string;
  src: string;
  alt: string;
  sizes: string;
  /** The one image the first screen waits for. */
  lead?: boolean;
  dark?: boolean;
  className?: string;
}) {
  return (
    <span className={[s.browser, dark ? s.dark : "", className ?? ""].join(" ").trim()}>
      <span className={s.bar} aria-hidden>
        <i />
        <i />
        <i />
        <b>{host}</b>
      </span>
      <Image
        src={src}
        alt={alt}
        width={1440}
        height={900}
        sizes={sizes}
        preload={lead}
        fetchPriority={lead ? "high" : undefined}
        loading={lead ? "eager" : "lazy"}
      />
    </span>
  );
}

/** The top of a real phone capture inside a drawn handset. */
export function Phone({ src, alt, sizes, className }: { src: string; alt: string; sizes: string; className?: string }) {
  return (
    <span className={className ? `${s.phone} ${className}` : s.phone}>
      <span className={s.screen}>
        <Image src={src} alt={alt} width={780} height={1688} sizes={sizes} />
      </span>
    </span>
  );
}
