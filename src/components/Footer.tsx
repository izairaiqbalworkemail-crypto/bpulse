import Link from "next/link";
import { brand } from "@/config/brand";
import { Logo } from "@/components/Logo";
import { addressLine, edition } from "@/config/site";
import { ArrowIcon } from "@/components/pulse/nav/icons";
import { footerLegal, footerLinks } from "@/components/pulse/nav/model";
import { productPath, products } from "@/content/products";
import { AnalyticsChoices } from "@/components/analytics/AnalyticsChoices";

const copyrightYear = edition.date.split(" ").pop() ?? "";

/**
 * The footer. One closing component: the name and what the studio is, the
 * way to begin, one row of the pages that matter and the legal line.
 * Projects, people and technologies are reached through their own pages.
 */
export function Footer() {
  return (
    <footer className="bp-footer">
      <div className="bp-shell">
        <div className="bp-ft-top">
          <div>
            <p className="bp-ft-word">
              <Logo />
              {brand.name}
            </p>
            <p className="bp-ft-line">
              An independent engineering studio building <em>AI, web and mobile products.</em>
            </p>
          </div>
          <div className="bp-ft-act">
            <Link href="/start" className="bp-ft-cta">
              Start a project
              <i aria-hidden="true">
                <ArrowIcon />
              </i>
            </Link>
            <a href={`mailto:${brand.contact.email}`} className="bp-ft-mail">
              {brand.contact.email}
            </a>
          </div>
        </div>

        <nav aria-label="Footer" className="bp-ft-links">
          <a href="/workspace">Client sign in</a>
          {footerLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
          {products.map((product) => (
            <Link key={product.slug} href={productPath(product.slug)}>
              {product.name}
            </Link>
          ))}
        </nav>

        <div className="bp-ft-base">
          <p>
            © {copyrightYear} {brand.legalName} · {addressLine}
          </p>
          <nav aria-label="Legal" className="bp-ft-legal">
            {footerLegal.map((link) => (
              <Link key={link.href} href={link.href}>
                {link.label}
              </Link>
            ))}
            <AnalyticsChoices />
          </nav>
        </div>
      </div>
    </footer>
  );
}
