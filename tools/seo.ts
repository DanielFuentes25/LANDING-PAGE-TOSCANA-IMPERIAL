import type { HtmlTagDescriptor, Plugin } from "vite";
import { contact, map, project } from "../src/content/project.ts";

const TITLE = "Toscana Imperial | Apartamentos y apartaestudios en Sincelejo";
const DESCRIPTION = `Edificio residencial en el barrio La Toscana, Sincelejo: ${project.totals.family} apartamentos familiares y ${project.totals.studios} apartaestudios para vivir o invertir. Recorre los pisos en 3D.`;

const meta = (attrs: Record<string, string>): HtmlTagDescriptor => ({ tag: "meta", attrs, injectTo: "head" });

function originOf(siteUrl: string | undefined): string {
  if (!siteUrl) return "";
  const url = URL.parse(siteUrl);
  if (url?.protocol !== "https:")
    throw new Error(`VITE_SITE_URL debe ser una dirección completa que empiece por https:// (llegó "${siteUrl}")`);
  return url.origin;
}

export function seoTags(siteUrl: string | undefined): HtmlTagDescriptor[] {
  const origin = originOf(siteUrl);
  const image = `${origin}/compartir.jpg`;
  const { place } = project;
  const building = {
    "@type": "ApartmentComplex",
    name: project.name,
    description: DESCRIPTION,
    telephone: contact.lines.map(({ e164 }) => e164),
    numberOfAccommodationUnits: project.totals.units,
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
  const site = { "@type": "WebSite", name: project.shortName, alternateName: project.name, url: `${origin}/` };
  const structured = { "@context": "https://schema.org", "@graph": origin ? [site, building] : [building] };
  return [
    { tag: "title", children: TITLE, injectTo: "head" },
    meta({ name: "description", content: DESCRIPTION }),
    meta({ name: "robots", content: "max-image-preview:large" }),
    meta({ property: "og:type", content: "website" }),
    meta({ property: "og:locale", content: "es_CO" }),
    meta({ property: "og:site_name", content: project.shortName }),
    meta({ property: "og:title", content: TITLE }),
    meta({ property: "og:description", content: DESCRIPTION }),
    meta({ property: "og:image", content: image }),
    meta({ property: "og:image:width", content: "1200" }),
    meta({ property: "og:image:height", content: "630" }),
    meta({ property: "og:image:alt", content: `Fachada de ${project.name}, imagen de referencia` }),
    meta({ name: "twitter:card", content: "summary_large_image" }),
    ...(origin
      ? [
          meta({ property: "og:url", content: `${origin}/` }),
          { tag: "link", attrs: { rel: "canonical", href: `${origin}/` }, injectTo: "head" as const },
        ]
      : []),
    {
      tag: "script",
      attrs: { type: "application/ld+json" },
      children: JSON.stringify(structured).replaceAll("<", "\\u003c"),
      injectTo: "head",
    },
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
  <url><loc>${origin}/</loc></url>
</urlset>
`,
  };
}

export const seo = (siteUrl: string | undefined): Plugin => ({
  name: "toscana-seo",
  applyToEnvironment: ({ name }) => name === "client",
  transformIndexHtml: {
    order: "pre",
    handler: (_html, { path }) => (path === "/index.html" ? seoTags(siteUrl) : []),
  },
  generateBundle() {
    for (const [fileName, source] of Object.entries(crawlerFiles(siteUrl)))
      this.emitFile({ type: "asset", fileName, source });
  },
});
