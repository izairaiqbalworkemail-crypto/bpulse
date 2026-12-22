import Link from "next/link";
import { brand } from "@/config/brand";
import { Logo } from "@/components/Logo";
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
              <Logo />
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
