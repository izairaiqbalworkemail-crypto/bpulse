/* eslint-disable @next/next/no-img-element -- ImageResponse renders embedded image bytes outside the browser. */
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ProjectIllustration } from "@/components/pulse/work/ProjectIllustration";

type Card = {
  title: string;
  label: string;
  subtitle: string;
  art?: string;
  photo?: string;
  initials?: string;
};
export async function socialCard({
  title,
  label,
  subtitle,
  art,
  photo,
  initials,
}: Card) {
  const src = photo
    ? await readFile(join(process.cwd(), "public", photo))
    : null;
  const image = src
    ? `data:image/${photo!.endsWith("png") ? "png" : "jpeg"};base64,${src.toString("base64")}`
    : null;
  const icon = await readFile(join(process.cwd(), "public/logo.png"));
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: 1200,
        height: 630,
        background: "#f8f9fc",
        padding: 46,
        alignItems: "center",
        color: "#171923",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: 616,
          height: 530,
          paddingRight: 24,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontWeight: 700,
            fontSize: 37,
            letterSpacing: -1.6,
          }}
        >
          <img
            alt=""
            width={54}
            height={54}
            src={"data:image/png;base64," + icon.toString("base64")}
          />
          <span style={{ marginLeft: 14 }}>bpulse</span>
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 26,
            color: "#3545ee",
            marginTop: 88,
          }}
        >
          {label}
        </div>
        <div
          style={{
            display: "flex",
            fontWeight: 700,
            fontSize: title.length > 27 ? 55 : 68,
            letterSpacing: -2.8,
            lineHeight: 1.02,
            marginTop: 16,
          }}
        >
          {title}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 27,
            lineHeight: 1.34,
            color: "#4b5166",
            marginTop: 24,
          }}
        >
          {subtitle}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 22,
            marginTop: "auto",
            color: "#4b5166",
          }}
        >
          bpulse.dev
        </div>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#3545ee",
          borderRadius: 32,
          overflow: "hidden",
          height: 530,
          width: 492,
        }}
      >
        {art ? (
          <ProjectIllustration project={{ art }} width={708} height={530} />
        ) : image ? (
          <img
            src={image}
            alt=""
            height={530}
            width={492}
            style={{ objectFit: "cover", objectPosition: "50% 25%" }}
          />
        ) : (
          <span
            style={{
              fontWeight: 700,
              fontSize: 204,
              color: "white",
              letterSpacing: -12,
            }}
          >
            {initials}
          </span>
        )}
      </div>
    </div>,
    { width: 1200, height: 630 }
  );
}
