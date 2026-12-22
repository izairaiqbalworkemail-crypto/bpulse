import "@/app/pulse-studio.css";
import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import {
  ReadingBody,
  ReadingHead,
  ReadingNext,
  ReadingSection,
} from "@/components/pulse/studio/Reading";
import { pageFrame } from "@/content/platform";
import { subProcessors } from "@/content/legal/vendors";

export const metadata: Metadata = buildMetadata({
  title: "Security",
  description: pageFrame.security,
  path: "/security",
});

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
            Public analytics runs through Umami and PostHog, and is switched off
            by configuration in this deployment. Where it is enabled, requests go
            to those two vendors and nowhere else. Public pages set no cookies of
            our own. The vendor list above is the complete list.
          </p>
        </ReadingSection>

        <ReadingSection id="in-legal" title="The same facts in /legal">
          <p className="bps-body">
            The same vendors, with regions and the Pakistan transfer position:{" "}
            <Link href="/legal/data">/legal/data</Link>. Privacy:{" "}
            <Link href="/legal/privacy-policy">/legal/privacy-policy</Link>. Cookies:{" "}
            <Link href="/legal/cookie-policy">/legal/cookie-policy</Link>. Disclosure:{" "}
            <Link href="/legal/vulnerability-disclosure">/legal/vulnerability-disclosure</Link>.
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
