import { brand } from "@/config/brand";
import { capabilities } from "@/content/capabilities";
import { findSpecialist } from "@/content/specialists";

type JsonLdBase = {
  "@context": "https://schema.org";
  "@type": string;
};

type FAQPage = JsonLdBase & {
  "@type": "FAQPage";
  mainEntity: Array<{
    "@type": "Question";
    name: string;
    acceptedAnswer: {
      "@type": "Answer";
      text: string;
    };
  }>;
};

type BreadcrumbList = JsonLdBase & {
  "@type": "BreadcrumbList";
  itemListElement: Array<{
    "@type": "ListItem";
    position: number;
    name: string;
    item: string;
  }>;
};

export function JsonLdScript({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

/** Stable ids so every block on the site refers to the same two entities. */
export const ORGANIZATION_ID = `${brand.url}/#organization`;
export const WEBSITE_ID = `${brand.url}/#website`;

const provider = {
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: brand.legalName,
  url: brand.url,
} as const;

export function OrganizationJsonLd() {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: brand.legalName,
    alternateName: brand.name,
    url: brand.url,
    logo: `${brand.url}${brand.logo}`,
    image: `${brand.url}${brand.ogImage}`,
    description: brand.description,
    email: brand.contact.email,
    address: {
      "@type": "PostalAddress",
      addressLocality: brand.address.street,
      addressRegion: brand.address.region,
      addressCountry: brand.address.country,
    },
    contactPoint: {
      "@type": "ContactPoint",
      email: brand.contact.email,
      contactType: "customer service",
      availableLanguage: "English",
      url: `${brand.url}/contact`,
    },
    // The disciplines published on /missions. No ratings, awards or client
    // names are stated here: none is verified.
    knowsAbout: capabilities.map((c) => c.need),
    sameAs: brand.profiles,
  };
  const founder = findSpecialist("aneeb");
  if (founder) {
    data.founder = {
      "@type": "Person",
      "@id": `${brand.url}/team/${founder.id}#person`,
      name: founder.name,
      url: `${brand.url}/team/${founder.id}`,
      jobTitle: founder.role,
    };
  }
  return <JsonLdScript data={data} />;
}

/**
 * No SearchAction: site search is a dialog over /search-index.json and has
 * no results page with a query in its address. Add one only when a real
 * `/search?q=` page exists.
 */
export function WebSiteJsonLd() {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: brand.legalName,
    alternateName: brand.name,
    url: brand.url,
    description: brand.description,
    inLanguage: "en",
    publisher: { "@id": ORGANIZATION_ID },
  };
  return <JsonLdScript data={data} />;
}

/** Dollar amounts in a published price string, in the order written. */
function amountsIn(price: number | string): number[] {
  if (typeof price === "number") return [price];
  if (price === "Free") return [0];
  return [...price.matchAll(/\$?(\d[\d,]*(?:\.\d+)?)/g)].map((m) =>
    Number(m[1].replace(/,/g, "")),
  );
}

export function ServiceJsonLd(props: {
  name: string;
  description: string;
  price: number | string;
  /** Path of the page that sells the service, for example "/check". */
  path?: string;
  /** What kind of service it is, in plain words. */
  serviceType?: string;
}) {
  // One published amount is an Offer. A published band is an AggregateOffer
  // with both ends. Anything else carries no price.
  const amounts = amountsIn(props.price);
  const monthly = typeof props.price === "string" && /per month/i.test(props.price);
  const url = props.path ? `${brand.url}${props.path}` : undefined;
  const offers =
    amounts.length === 1
      ? {
          "@type": "Offer",
          price: amounts[0],
          priceCurrency: "USD",
          description: props.description,
          ...(url ? { url } : {}),
        }
      : amounts.length === 2 && amounts[0] < amounts[1]
        ? {
            "@type": "AggregateOffer",
            lowPrice: amounts[0],
            highPrice: amounts[1],
            priceCurrency: "USD",
            description: monthly
              ? `${props.price}. ${props.description}`
              : props.description,
            ...(url ? { url } : {}),
          }
        : undefined;
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: props.name,
    description: props.description,
    ...(url ? { url } : {}),
    ...(props.serviceType ? { serviceType: props.serviceType } : {}),
    provider,
    ...(offers ? { offers } : {}),
  };
  return <JsonLdScript data={data} />;
}

export function PersonJsonLd(props: {
  name: string;
  jobTitle: string;
  url: string;
  sameAs: string[];
  knowsAbout: string[];
}) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${props.url}#person`,
    name: props.name,
    jobTitle: props.jobTitle,
    url: props.url,
    worksFor: { "@id": ORGANIZATION_ID },
    knowsAbout: props.knowsAbout,
    ...(props.sameAs.length ? { sameAs: props.sameAs } : {}),
  };
  return <JsonLdScript data={data} />;
}

/** A public specialist profile. Person stays the main entity. */
export function ProfilePageJsonLd(props: {
  name: string;
  jobTitle: string;
  url: string;
  sameAs: string[];
  knowsAbout: string[];
  description: string;
}) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    name: props.name,
    description: props.description,
    url: props.url,
    isPartOf: { "@id": WEBSITE_ID },
    mainEntity: {
      "@type": "Person",
      "@id": `${props.url}#person`,
      name: props.name,
      jobTitle: props.jobTitle,
      url: props.url,
      worksFor: { "@id": ORGANIZATION_ID },
      knowsAbout: props.knowsAbout,
      ...(props.sameAs.length ? { sameAs: props.sameAs } : {}),
    },
  };
  return <JsonLdScript data={data} />;
}

export function FAQPageJsonLd({
  items,
}: {
  items: Array<{ question: string; answer: string }>;
}) {
  const data: FAQPage = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
  return <JsonLdScript data={data} />;
}

export function BreadcrumbJsonLd({
  items,
}: {
  items: Array<{ name: string; url: string }>;
}) {
  // A breadcrumb needs a root. Every trail starts at the homepage, whether or
  // not the caller wrote it, so no page emits a one-item list.
  const trail =
    items[0]?.url === brand.url
      ? items
      : [{ name: "Home", url: brand.url }, ...items];
  const data: BreadcrumbList = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
  return <JsonLdScript data={data} />;
}

type ListEntry = { name: string; url: string; description?: string };

const absolute = (url: string) =>
  url.startsWith("http") ? url : `${brand.url}${url === "/" ? "" : url}`;

const itemList = (items: ListEntry[]) => ({
  "@type": "ItemList",
  numberOfItems: items.length,
  itemListElement: items.map((item, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: item.name,
    url: absolute(item.url),
    ...(item.description ? { description: item.description } : {}),
  })),
});

/** A plain list of pages, for an index that is part of a larger page. */
export function ItemListJsonLd(props: { name?: string; items: ListEntry[] }) {
  return (
    <JsonLdScript
      data={{
        "@context": "https://schema.org",
        ...itemList(props.items),
        ...(props.name ? { name: props.name } : {}),
      }}
    />
  );
}

/**
 * An index page and the pages it lists: /work, /missions, /industries,
 * /technologies, /team. List only what the page shows.
 */
export function CollectionPageJsonLd(props: {
  name: string;
  description: string;
  path: string;
  items: ListEntry[];
}) {
  return (
    <JsonLdScript
      data={{
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: props.name,
        description: props.description,
        url: absolute(props.path),
        inLanguage: "en",
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: itemList(props.items),
      }}
    />
  );
}

/** A page that is not a list: About, Contact, Pricing and so on. */
export function WebPageJsonLd(props: {
  name: string;
  description: string;
  path: string;
  type?: "WebPage" | "AboutPage" | "ContactPage";
}) {
  return (
    <JsonLdScript
      data={{
        "@context": "https://schema.org",
        "@type": props.type ?? "WebPage",
        name: props.name,
        description: props.description,
        url: absolute(props.path),
        inLanguage: "en",
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": ORGANIZATION_ID },
      }}
    />
  );
}

/**
 * A project page. A study describes an engineering pattern, so the studio is
 * named as the publisher of the write-up and never as the maker of the
 * product. `creator` is set only for the studio's own projects. People appear
 * only when the project entry carries a written contribution for them.
 */
export function ArticleJsonLd(props: {
  name: string;
  description: string;
  path: string;
  datePublished: string;
  dateModified: string;
  authorName: string;
  authorUrl: string;
  image?: string;
  section?: string;
}) {
  const url = absolute(props.path);
  return (
    <JsonLdScript
      data={{
        "@context": "https://schema.org",
        "@type": "Article",
        headline: props.name,
        description: props.description,
        url,
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        inLanguage: "en",
        datePublished: props.datePublished,
        dateModified: props.dateModified,
        author: {
          "@type": "Person",
          name: props.authorName,
          url: props.authorUrl,
        },
        publisher: { "@id": ORGANIZATION_ID },
        isPartOf: { "@id": WEBSITE_ID },
        ...(props.image ? { image: absolute(props.image) } : {}),
        ...(props.section ? { articleSection: props.section } : {}),
      }}
    />
  );
}

export function ProjectStudyJsonLd(props: {
  name: string;
  description: string;
  path: string;
  /** "Engineering study", "Studio project" and so on. */
  genre: string;
  /** True only for the studio's own projects. */
  studioOwned: boolean;
  industry?: string;
  technologies?: string[];
  image?: string;
  /** Person ids with a written contribution on the project entry. */
  contributorIds?: string[];
}) {
  const url = absolute(props.path);
  return (
    <JsonLdScript
      data={{
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        name: props.name,
        description: props.description,
        url,
        genre: props.genre,
        inLanguage: "en",
        isPartOf: { "@id": WEBSITE_ID },
        publisher: { "@id": ORGANIZATION_ID },
        ...(props.studioOwned ? { creator: { "@id": ORGANIZATION_ID } } : {}),
        ...(props.industry ? { about: props.industry } : {}),
        ...(props.technologies?.length ? { keywords: props.technologies.join(", ") } : {}),
        ...(props.image ? { image: absolute(props.image) } : {}),
        ...(props.contributorIds?.length
          ? {
              contributor: props.contributorIds.map((id) => ({
                "@type": "Person",
                url: `${brand.url}/team/${id}`,
              })),
            }
          : {}),
      }}
    />
  );
}
