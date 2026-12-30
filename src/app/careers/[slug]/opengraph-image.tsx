import { ImageResponse } from "next/og";
import { findOpening } from "@/lib/careers/registry";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const role = await findOpening((await params).slug);
  if (!role) return new Response(null, { status: 404 });
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        width: "100%",
        height: "100%",
        background: "#191916",
        color: "white",
        fontSize: 38,
      }}
    >
      <div style={{ borderLeft: "14px solid #ff4928", paddingLeft: 24 }}>
        Breakthrough Pulse / Careers
      </div>
      <div
        style={{
          fontSize: role.title.length > 50 ? 58 : 88,
          letterSpacing: -4,
        }}
      >
        {role.title}
      </div>
      <div style={{ color: "#ff866a" }}>
        {role.location + " · " + role.band}
      </div>
    </div>,
    size
  );
}
