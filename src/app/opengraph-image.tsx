import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { brand } from "@/config/brand";
import { seoCopy } from "@/content/seo-copy";

export const alt = seoCopy["/"].title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function paper(path: string) {
  const file = await readFile(join(process.cwd(), "public", path));
  return "data:image/png;base64," + file.toString("base64");
}

export default async function SocialImage() {
  const [logo, cover] = await Promise.all([
    paper(brand.logo),
    paper(brand.cover),
  ]);
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        background: "#fff",
        color: "#151938",
        width: "100%",
        height: "100%",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          padding: "44px 64px 0",
        }}
      >
        <img
          src={logo}
          alt=""
          width={72}
          height={72}
          style={{ borderRadius: 17 }}
        />
        <div
          style={{
            display: "flex",
            fontSize: 54,
            fontWeight: 700,
            letterSpacing: -3,
            marginLeft: 16,
          }}
        >
          {brand.name}
        </div>
        <div
          style={{
            display: "flex",
            marginLeft: "auto",
            fontSize: 27,
            color: "#434c6c",
          }}
        >
          {brand.legalName} · {brand.address.street}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 78,
          fontWeight: 700,
          letterSpacing: -4,
          margin: "25px 64px 0",
        }}
      >
        Product engineering<span style={{ color: "#f46245" }}>.</span>
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 38,
          marginLeft: 64,
          color: "#414d71",
        }}
      >
        AI, web and mobile
      </div>
      <img
        src={cover}
        alt=""
        width={1200}
        height={300}
        style={{ position: "absolute", bottom: 0, left: 0 }}
      />
    </div>,
    size
  );
}
