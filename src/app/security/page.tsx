import "@/app/pulse-studio.css";
import type { Metadata } from "next";
import Link from "next/link";
import { metadataFor } from "@/content/seo-copy";
import {
  ReadingBody,
  ReadingHead,
  ReadingNext,
  ReadingSection,
} from "@/components/pulse/studio/Reading";
import { pageFrame } from "@/content/platform";
import { subProcessors } from "@/content/legal/vendors";

export const metadata: Metadata = metadataFor("/security");

const index = [
  { id: "data-handling", href: "#data-handling", label: "Data handling" },
  { id: "analytics", href: "#analytics", label: "Analytics and cookies" },
  { id: "in-legal", href: "#in-legal", label: "The same facts in /legal" },
  { id: "disclosure", href: "#disclosure", label: "Vulnerability disclosure" },
] as const;

export default function SecurityPage() {
  return (
    <div className="bp-page bps">
      <ReadingHead
        label="Security"
        title="Data handling and disclosure routes."
        trail={[{ name: "Security" }]}
        trailPath="/security"
        lede={pageFrame.security}
      />

      <ReadingBody index={index}>
        <ReadingSection id="data-handling" title="Data handling">
          <p className="bps-big-line">Named vendors. Same list as the legal register.</p>
          <ul className="bps-rows">
            {subProcessors.map((row) => (
              <li key={row.name} className="bps-row">
                <p className="bps-row-name">{row.name}</p>
                <div className="bps-row-text">
                  <p>{row.role}</p>
                  <p className="bps-row-note">{row.data}</p>
                </div>
              </li>
            ))}
          </ul>
        </ReadingSection>

        <ReadingSection id="analytics" title="Analytics and cookies">
          <p className="bps-body">
            Public analytics uses Umami Cloud and Google Analytics 4. Umami
            receives the page path and sets no cookies. Google Analytics 4
            records a page view and selected studio events: a successful
            enquiry, a project request, a tool completion, a product click,
            and a contact email click. A successful enquiry is the
            generate_lead event. Analytics storage stays denied until you
            allow analytics. After that, Google Analytics 4 may set
            measurement cookies so visits can be counted. You can choose only
            essential, allow analytics, or withdraw from the banner or from
            Analytics choices in the footer. Advertising storage stays denied
            and Google Ads is not loaded. Query strings, names, emails and
            brief text are not sent. PostHog is not loaded on public pages.
            The vendor list above is the complete list. A first-party
            attribution cookie stores the landing path and referring host for
            intake, and nothing else.
          </p>
        </ReadingSection>

        <ReadingSection id="in-legal" title="The same facts in /legal">
          <p className="bps-body">
            Read about <Link href="/legal/data">data handling and transfers</Link> or <Link href="/legal">request the studio’s terms</Link>.
          </p>
        </ReadingSection>

        <ReadingSection id="disclosure" title="Vulnerability disclosure">
          <p className="bps-body">
            Vulnerability disclosure: security@bpulse.dev · Legal owner:
            hamza@bpulse.dev.
          </p>
        </ReadingSection>
      </ReadingBody>

      <ReadingNext line="Legal & compliance">
        <Link href="/legal" className="bp-btn bp-btn-ink">
          Open the register
          <span className="bp-btn-arrow" aria-hidden="true">
            →
          </span>
        </Link>
        <Link href="/contact" className="bp-link">
          Write to the studio
        </Link>
      </ReadingNext>
    </div>
  );
}
