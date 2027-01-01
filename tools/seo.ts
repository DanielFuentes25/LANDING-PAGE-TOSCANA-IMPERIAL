import { type Page, pages } from "../src/content/pages.ts";
import { contact, map, project } from "../src/content/project.ts";

const GOOGLE_VERIFICATION = "iPT1UWkxZ3NaoeKtKBiwCWm7amMK0tPDtqtwfPtQusc";

const ENTITIES: Record<string, string> = { "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" };
const escape = (text: string): string => text.replace(/[&"<>]/g, (mark) => ENTITIES[mark]!);

const tag = (name: string, attributes: Record<string, string>): string =>
  `<${name} ${Object.entries(attributes)
    .map(([key, value]) => `${key}="${escape(value)}"`)
    .join(" ")} />`;

function originOf(siteUrl: string | undefined): string {
  if (!siteUrl) return "";
  const url = URL.parse(siteUrl);
  if (url?.protocol !== "https:")
    throw new Error(`VITE_SITE_URL debe ser una dirección completa que empiece por https:// (llegó "${siteUrl}")`);
  return url.origin;
}

function building(origin: string, image: string, description: string): object {
  const { name, totals, place } = project;
  return {
    "@type": "ApartmentComplex",
    name,
    description,
    telephone: contact.lines.map(({ e164 }) => e164),
    numberOfAccommodationUnits: totals.units,
    address: {
      "@type": "PostalAddress",
      addressLocality: place.city,
      addressRegion: place.department,
      addressCountry: "CO",
    },
    geo: { "@type": "GeoCoordinates", latitude: map.latitude, longitude: map.longitude },
    hasMap: map.link,
    ...(origin && { url: `${origin}/`, image }),
  };
}

function structuredData(page: Page, origin: string, image: string): object[] {
  const home = pages[0]!;
  if (page === home) {
    const site = { "@type": "WebSite", name: project.shortName, alternateName: project.name, url: `${origin}/` };
    return [...(origin ? [site] : []), building(origin, image, page.description)];
  }
  if (!origin) return [];
  const itemListElement = [home, page].map(({ name, path }, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: `${origin}${path}`,
  }));
  return [{ "@type": "BreadcrumbList", itemListElement }];
}

export function headTags(page: Page, siteUrl: string | undefined): string[] {
  const origin = originOf(siteUrl);
  const { title, description, path } = page;
  const image = `${origin}/compartir.jpg`;
  const graph = structuredData(page, origin, image);
  return [
    `<title>${escape(title)}</title>`,
    tag("meta", { name: "description", content: description }),
    tag("meta", { name: "robots", content: "max-image-preview:large" }),
    tag("meta", { property: "og:type", content: "website" }),
    tag("meta", { property: "og:locale", content: "es_CO" }),
    tag("meta", { property: "og:site_name", content: project.shortName }),
    tag("meta", { property: "og:title", content: title }),
    tag("meta", { property: "og:description", content: description }),
    tag("meta", { property: "og:image", content: image }),
    tag("meta", { property: "og:image:width", content: "1200" }),
    tag("meta", { property: "og:image:height", content: "630" }),
    tag("meta", { property: "og:image:alt", content: `Fachada de ${project.name}, imagen de referencia` }),
    tag("meta", { name: "twitter:card", content: "summary_large_image" }),
    ...(origin
      ? [
          tag("meta", { property: "og:url", content: `${origin}${path}` }),
          tag("meta", { name: "google-site-verification", content: GOOGLE_VERIFICATION }),
          tag("link", { rel: "canonical", href: `${origin}${path}` }),
        ]
      : []),
    ...(graph.length > 0
      ? [
          `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replaceAll("<", "\\u003c")}</script>`,
        ]
      : []),
  ];
}

export function crawlerFiles(siteUrl: string | undefined): Record<string, string> {
  const origin = originOf(siteUrl);
  const robots = "User-agent: *\nAllow: /\n";
  if (!origin) return { "robots.txt": robots };
  return {
    "robots.txt": `${robots}\nSitemap: ${origin}/sitemap.xml\n`,
    "sitemap.xml": `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(({ path }) => `  <url><loc>${origin}${path}</loc></url>`).join("\n")}
</urlset>
`,
  };
}
