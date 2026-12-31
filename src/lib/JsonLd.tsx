import { brand } from "@/config/brand";
import { capabilities } from "@/content/capabilities";
import {
  ORGANIZATION_ID,
  WEBSITE_ID,
  personEntityId,
  productEntityId,
  verifiedSameAs,
  worksForStudio,
} from "@/content/entities";
import { products } from "@/content/products";
import { findSpecialist } from "@/content/specialists";
import type { Specialist } from "@/content/types";
import { portraitSource } from "@/components/pulse/Portrait";

export { ORGANIZATION_ID, WEBSITE_ID };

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

const absolute = (url: string) =>
  url.startsWith("http") ? url : `${brand.url}${url === "/" ? "" : url}`;

const provider = {
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: brand.legalName,
  url: brand.url,
} as const;

function personImage(person: Specialist) {
  const src = portraitSource(person);
  return src ? absolute(src) : undefined;
}

/** The Person node reused by Organization, ProfilePage, Article and credits. */
export function personNode(person: Specialist): Record<string, unknown> {
  const image = personImage(person);
  const sameAs = verifiedSameAs(person);
  return {
    "@type": "Person",
    "@id": personEntityId(person.id),
    name: person.name,
    jobTitle: person.role,
    url: `${brand.url}/team/${person.id}`,
    description: person.bio,
    knowsAbout: person.focus,
    ...(image ? { image } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    ...(worksForStudio(person.id) ? { worksFor: { "@id": ORGANIZATION_ID } } : {}),
  };
}

function personRef(id: string) {
  const person = findSpecialist(id);
  if (!person) {
    return { "@type": "Person", "@id": personEntityId(id), url: `${brand.url}/team/${id}` };
  }
  return {
    "@type": "Person",
    "@id": personEntityId(person.id),
    name: person.name,
    url: `${brand.url}/team/${person.id}`,
  };
}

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
    brand: products.map((product) => ({
      "@type": "Brand",
      "@id": productEntityId(product.slug),
      name: product.name,
      url: product.site.available ? product.site.href : `${brand.url}/products/${product.slug}`,
    })),
  };
  const founder = findSpecialist("aneeb");
  if (founder) {
    data.founder = personNode(founder);
    data.employee = personRef(founder.id);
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
  price: number | string | ReadonlyArray<{ name: string; body: string; from: number | null }>;
  /** Path of the page that sells the service, for example "/check". */
  path?: string;
  /** What kind of service it is, in plain words. */
  serviceType?: string;
}) {
  // One published amount is an Offer. A published band is an AggregateOffer
  // with both ends. Anything else carries no price.
  const amounts = typeof props.price === "object" ? [] : amountsIn(props.price);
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
  // A starting price is a minimum. Custom work has no published amount.
  const catalog = typeof props.price === "object" && {
    "@type": "OfferCatalog",
    name: props.name,
    itemListElement: props.price.map(({ name, body, from }) => ({
      "@type": "Offer",
      itemOffered: { "@type": "Service", name, description: body },
      ...(from === null ? {} : {
        priceSpecification: {
          "@type": "PriceSpecification",
          priceCurrency: "USD",
          ...(from === 0 ? { price: 0 } : { minPrice: from }),
        },
      }),
    })),
  };
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: props.name,
    description: props.description,
    ...(url ? { url } : {}),
    ...(props.serviceType ? { serviceType: props.serviceType } : {}),
    provider,
    ...(catalog ? { hasOfferCatalog: catalog } : {}),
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
  const id = props.url.split("/team/")[1];
  const person = id ? findSpecialist(id) : undefined;
  if (person) return <JsonLdScript data={{ "@context": "https://schema.org", ...personNode(person) }} />;
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${props.url}#person`,
    name: props.name,
    jobTitle: props.jobTitle,
    url: props.url,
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
  personId?: string;
}) {
  const slug = props.personId ?? props.url.split("/team/")[1];
  const person = slug ? findSpecialist(slug) : undefined;
  const image = person ? personImage(person) : undefined;
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": person ? `${props.url}#profile` : props.url,
    name: props.name,
    description: person?.bio ?? props.description,
    url: props.url,
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
    ...(image ? { image } : { image: `${props.url}/opengraph-image` }),
    mainEntity: person
      ? personNode(person)
      : {
          "@type": "Person",
          "@id": `${props.url}#person`,
          name: props.name,
          jobTitle: props.jobTitle,
          url: props.url,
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
  authorId?: string | null;
  image?: string;
  section?: string;
}) {
  const url = absolute(props.path);
  const author = props.authorId ? findSpecialist(props.authorId) : undefined;
  return (
    <JsonLdScript
      data={{
        "@context": "https://schema.org",
        "@type": "Article",
        "@id": `${url}#article`,
        headline: props.name,
        description: props.description,
        url,
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        inLanguage: "en",
        datePublished: props.datePublished,
        dateModified: props.dateModified,
        author: props.authorId === null
          ? { "@id": ORGANIZATION_ID }
          : author
          ? personRef(author.id)
          : {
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
        "@id": `${url}#project`,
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
          ? { contributor: props.contributorIds.map(personRef) }
          : {}),
      }}
    />
  );
}

/** A studio-owned product. Studies never use this type. */
export function SoftwareApplicationJsonLd(props: {
  slug: string;
  name: string;
  description: string;
  url: string;
  applicationCategory: string;
  operatingSystem: string;
  image?: string;
  screenshot?: string[];
  authorId?: string;
  offers?: { price: number; priceCurrency: string; description?: string };
  license?: string;
  codeRepository?: string;
}) {
  return (
    <JsonLdScript
      data={{
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "@id": productEntityId(props.slug),
        name: props.name,
        description: props.description,
        url: props.url,
        applicationCategory: props.applicationCategory,
        operatingSystem: props.operatingSystem,
        publisher: { "@id": ORGANIZATION_ID },
        creator: { "@id": ORGANIZATION_ID },
        ...(props.authorId ? { author: personRef(props.authorId) } : {}),
        ...(props.image ? { image: absolute(props.image) } : {}),
        ...(props.screenshot?.length
          ? { screenshot: props.screenshot.map(absolute) }
          : {}),
        ...(props.offers
          ? {
              offers: {
                "@type": "Offer",
                price: props.offers.price,
                priceCurrency: props.offers.priceCurrency,
                ...(props.offers.description ? { description: props.offers.description } : {}),
                url: props.url,
              },
            }
          : {}),
        ...(props.license ? { license: props.license } : {}),
        ...(props.codeRepository ? { codeRepository: props.codeRepository } : {}),
        isPartOf: { "@id": WEBSITE_ID },
      }}
    />
  );
}

/** A free tool published on this site. */
export function WebApplicationJsonLd(props: {
  slug: string;
  name: string;
  description: string;
  path: string;
}) {
  const url = absolute(props.path);
  return (
    <JsonLdScript
      data={{
        "@context": "https://schema.org",
        "@type": "WebApplication",
        "@id": `${url}#app`,
        name: props.name,
        description: props.description,
        url,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        publisher: { "@id": ORGANIZATION_ID },
        creator: { "@id": ORGANIZATION_ID },
        offers: {
          "@type": "Offer",
          price: 0,
          priceCurrency: "USD",
        },
        isPartOf: { "@id": WEBSITE_ID },
      }}
    />
  );
}
