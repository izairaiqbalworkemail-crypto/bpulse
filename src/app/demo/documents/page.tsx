import type { Metadata } from "next";
import {buildMetadata} from "@/lib/seo";
import { documents, changeOrders, scopeVersions } from "@/content/demo";
import { LetterLedger } from "@/components/letter/LetterLedger";

export const metadata: Metadata = buildMetadata({
  title: "The platform. Documents",
  description:
    "Dated documents with signature status. Sample files for the project workspace.",
  path: "/demo/documents",
});

export default function DemoDocumentsPage(){
 return (<section className="grid-container py-16 md:py-20">
  <h2>Project documents</h2>
  <p className="bp-lede">Download a sample file or review how the scope changed during this demonstration project.</p>
  <div className="bp-demo-docs">{documents.map(doc=><a key={doc.slug} href={doc.href} download><strong>{doc.name}</strong><span>{doc.dated} · {doc.status}</span><span>Sample file ↓</span></a>)}</div>
      {/* Version history */}
      <h3 className="mt-16 font-plex-mono text-[13px] uppercase tracking-[0.14em] text-quill/60">
        Versions
      </h3>
      <div className="mt-4">
        <LetterLedger
          lines={[
            ...scopeVersions.map((version) => ({
              id: `v-${version.version}`,
              kicker: `v${version.version}`,
              title: version.dated,
              body: version.summary,
            })),
            ...changeOrders.map((order) => ({
              id: order.id,
              kicker: order.id,
              title: `${order.price} · signed ${order.signed}`,
              body: order.request,
            })),
          ]}
        />
      </div>
    </section>
  );
}