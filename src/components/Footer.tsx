import Link from "next/link";
import { brand } from "@/config/brand";
import { addressLine, edition } from "@/config/site";

const copyrightYear = edition.date.split(" ").pop() ?? "";

const primary = [
  { label: "Work", href: "/work" },
  { label: "People", href: "/team" },
  { label: "Capabilities", href: "/missions" },
  { label: "Products", href: "/products" },
  { label: "Start a project", href: "/start" },
] as const;

const secondary = [
  { label: "Pricing", href: "/pricing" },
  { label: "How it works", href: "/how-it-works" },
  { label: "About", href: "/about" },
  { label: "The standard", href: "/standard" },
  { label: "Careers", href: "/careers" },
  { label: "Contact", href: "/contact" },
  { label: "Security", href: "/security" },
  { label: "Legal", href: "/legal" },
  { label: "Privacy", href: "/legal/privacy-policy" },
  { label: "Terms", href: "/legal/terms" },
] as const;

/**
 * The footer. It ends the page instead of indexing the site: the name, five
 * places to go, one address to write to. Everything else is in the menu.
 */
export function Footer() {
  return (
    <footer className="bp-footer">
      <div className="bp-shell">
        <div className="bp-footer-top">
          <div className="bp-footer-brand">
            <p className="bp-footer-word">
              <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
                <path
                  fill="currentColor"
                  d="M27.9996 12.8743A12.4 12.4 0 1 1 21.1619 4.7255L18.8099 9.8627A6.75 6.75 0 1 0 22.532 14.2985Z"
                />
                <path
                  fill="var(--bp-coral)"
                  d="M21.8214 5.0514A12.4 12.4 0 0 1 27.7931 12.1682L22.4196 13.9141A6.75 6.75 0 0 0 19.1689 10.0401Z"
                />
              </svg>
              {brand.name}
            </p>
            <p>An independent engineering studio building AI, web and mobile products.</p>
          </div>
          <nav aria-label="Footer" className="bp-footer-primary">
            {primary.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="bp-footer-contact">
            <a href={`mailto:${brand.contact.email}`} className="bp-footer-mail">
              {brand.contact.email}
            </a>
            <p>{addressLine}</p>
          </div>
        </div>

        <div className="bp-footer-base">
          <p>
            © {copyrightYear} {brand.legalName}
          </p>
          <nav aria-label="More" className="bp-footer-secondary">
            {secondary.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
