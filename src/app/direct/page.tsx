import { metadataFor } from "@/content/seo-copy";
import { PeoplePage } from "@/components/pulse/team4/PeoplePage";
import { BreadcrumbJsonLd } from "@/lib/JsonLd";
import { brand } from "@/config/brand";

export const metadata = metadataFor("/direct");

type Query = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function DirectPage({ searchParams }: { searchParams: Query }) {
  const query = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query))
    if (typeof value === "string") params.set(key, value);
  const search = params.size ? "?" + params.toString() : "";

  return (
    <>
      <BreadcrumbJsonLd
        items={[{ name: "Direct", url: brand.url + "/direct" }]}
      />
      <PeoplePage search={search} variant="direct" />
    </>
  );
}
