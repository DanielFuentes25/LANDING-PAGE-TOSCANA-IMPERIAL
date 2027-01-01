import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "@/app/App.tsx";
import { type Page, pageAt, type PagePath, pages } from "@/content/pages.ts";
import { amenities, interiors, location, project, units } from "@/content/project.ts";
import { assertAllowed, FORBIDDEN, readableText } from "../tools/content-rules.ts";
import { crawlerFiles, headTags } from "../tools/seo.ts";

const SITE = "https://ejemplo.co";
const rendered = new Map(
  pages.map((page) => {
    const html = renderToString(<App path={page.path} />);
    return [page.path, { html, document: new DOMParser().parseFromString(html, "text/html") }];
  }),
);
const htmlOf = (path: PagePath): string => rendered.get(path)!.html;
const documentOf = (path: PagePath): Document => rendered.get(path)!.document;
const textOf = (path: PagePath): string => documentOf(path).querySelector("main")!.textContent;
const headOf = (page: Page, site?: string): Document =>
  new DOMParser().parseFromString(headTags(page, site).join(""), "text/html");
const structuredDataOf = (page: Page): { "@type": string }[] =>
  (JSON.parse(headOf(page, SITE).querySelector("script")!.textContent) as { "@graph": { "@type": string }[] })[
    "@graph"
  ];

describe("direcciones", () => {
  it.each([
    ["/", "/"],
    ["/index.html", "/"],
    ["/apartamentos", "/apartamentos/"],
    ["/apartamentos/index.html", "/apartamentos/"],
    ["/barrio-la-toscana/", "/barrio-la-toscana/"],
    ["/no-existe", "/"],
  ])("%s abre %s", (typed, opened) => {
    expect(pageAt(typed).path).toBe(opened);
  });
});

describe.each(pages)("página $path", (page) => {
  const { path } = page;

  it.each(FORBIDDEN)("no menciona $name", ({ pattern }) => {
    expect(readableText(htmlOf(path))).not.toMatch(pattern);
    expect(headTags(page, SITE).join("")).not.toMatch(pattern);
  });

  it("escribe las áreas con coma decimal", () => {
    expect(textOf(path)).not.toMatch(/\d\.\d{2} ?m²/);
  });

  it("tiene un solo título principal y secciones con nombre", () => {
    const document = documentOf(path);
    expect(document.querySelectorAll("h1")).toHaveLength(1);
    for (const section of document.querySelectorAll("section, article")) {
      const id = section.getAttribute("aria-labelledby");
      expect(id && document.getElementById(id), section.id).toBeTruthy();
    }
  });

  it("no repite identificadores", () => {
    const ids = [...documentOf(path).querySelectorAll("[id]")].map(({ id }) => id);
    expect(ids).toEqual([...new Set(ids)]);
  });

  it("describe todas las imágenes, salvo las que ilustran un enlace que ya dice a dónde lleva", () => {
    for (const image of documentOf(path).querySelectorAll("img")) {
      const link = image.closest("a");
      expect(image.alt || link?.querySelector("h3")?.textContent, image.src).toBeTruthy();
    }
  });

  it("no deja enlaces rotos ni enlaces externos inseguros", () => {
    const links = [...documentOf(path).querySelectorAll("a")].map((link) => ({
      href: link.getAttribute("href") ?? "",
      rel: link.rel,
    }));
    const outer = links.filter(({ href }) => href.startsWith("https://"));
    const inner = links.filter(({ href }) => /^[/#]/.test(href));
    const others = links.filter((link) => !inner.includes(link) && !outer.includes(link));
    const broken = inner.filter(({ href }) => {
      const { pathname, hash } = new URL(href, SITE + path);
      const target = pages.find((candidate) => candidate.path === pathname);
      return !target || (hash && !documentOf(target.path).getElementById(hash.slice(1)));
    });
    expect(broken).toEqual([]);
    expect(outer.filter(({ rel }) => rel !== "noopener noreferrer")).toEqual([]);
    expect(new Set(others.map(({ href }) => href))).toEqual(new Set(["tel:+573022523160", "tel:+573016487564"]));
  });

  it("solo ofrece llamar desde la ventana que deja escoger el número", () => {
    const calls = [...documentOf(path).querySelectorAll('a[href^="tel:"]')];
    expect(calls).toHaveLength(2);
    for (const call of calls) expect(call.closest("dialog")?.id).toBe("llamar");
  });

  it("no lleva estilos ni código en línea, que la política de seguridad bloquea", () => {
    expect(htmlOf(path)).not.toMatch(/\sstyle=|\son[a-z]+=|<style|<script/);
  });

  it("ofrece los dos números por WhatsApp en el contacto y en el pie de página", () => {
    const document = documentOf(path);
    const chats = (place: string): string[][] =>
      [...document.querySelectorAll<HTMLAnchorElement>(`${place} a[href^="https://wa.me/"]`)].map((link) => [
        link.textContent,
        new URL(link.href).pathname,
      ]);
    expect(chats("#contacto dl")).toEqual([
      ["302 252 3160", "/573022523160"],
      ["301 648 7564", "/573016487564"],
    ]);
    expect([...document.querySelectorAll("#contacto dt")].map((term) => term.textContent)).toEqual([
      "WhatsApp",
      "WhatsApp",
    ]);
    expect(chats("footer")).toEqual([
      ["WhatsApp: 302 252 3160", "/573022523160"],
      ["WhatsApp: 301 648 7564", "/573016487564"],
    ]);
  });

  it("lleva desde el pie de página a cada piso, del último nivel al lobby", () => {
    const floors = [...documentOf(path).querySelectorAll('footer [aria-labelledby="pie-pisos"] a')];
    const home = path === "/" ? "" : "/";
    expect(floors.map((link) => [link.firstElementChild?.textContent, link.getAttribute("href")])).toEqual([
      ["8", `${home}#piso-8`],
      ["6–7", `${home}#pisos-6-y-7`],
      ["2–5", `${home}#pisos-2-a-5`],
      ["L", `${home}#lobby`],
    ]);
  });

  it("se señala en el menú, salvo el inicio", () => {
    const current = [...documentOf(path).querySelectorAll('header [aria-current="page"]')].map((link) =>
      link.getAttribute("href"),
    );
    expect(new Set(current)).toEqual(new Set(path === "/" ? [] : [path]));
  });

  it("usa el dominio definitivo cuando se conoce", () => {
    const { head } = headOf(page, `${SITE}/`);
    expect(head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(SITE + path);
    expect(head.querySelector('meta[property="og:url"]')?.getAttribute("content")).toBe(SITE + path);
    expect(head.querySelector('meta[property="og:image"]')?.getAttribute("content")).toBe(`${SITE}/compartir.jpg`);
    expect(headOf(page).querySelector('link[rel="canonical"]')).toBeNull();
  });
});

describe("lo que las páginas no pueden decir", () => {
  it.each([
    ["en un texto", "<p>Desde $123.456.789</p>"],
    ["partido en etiquetas", "<p>$<!-- -->123.456.789</p>"],
    ["en la descripción de una imagen", '<img alt="Apartamento de 123.456.789">'],
    ["en un mensaje de WhatsApp", `<a href="https://wa.me/57?text=${encodeURIComponent("Vale $123.456.789")}">`],
  ])("detecta un precio %s", (_, fragment) => {
    expect(() => assertAllowed(fragment)).toThrow("La página no puede mencionar");
  });
});

describe("lo que las páginas deben decir", () => {
  const AREAS = {
    "/": ["115", "99,82", "28,86", "39,76", "39,33"],
    "/apartamentos/": ["115", "99,82"],
    "/apartaestudios/": ["28,86", "39,76", "39,33"],
  } as const;

  it.each(Object.entries(AREAS))("%s muestra sus áreas", (path, areas) => {
    for (const area of areas) expect(textOf(path as PagePath)).toContain(area);
  });

  it("aclara que cada apartaestudio va sin parqueadero", () => {
    const studios = Object.values(units).filter((unit) => unit.kind === "apartaestudio");
    expect(studios).toHaveLength(3);
    for (const unit of studios) expect(unit.note).toBe("No incluye parqueadero");
    expect(amenities.find(({ name }) => name === "Parqueadero privado")?.detail).toContain(
      "apartaestudios no incluyen",
    );
    const sheets = [...documentOf("/apartaestudios/").querySelectorAll("#planos article")];
    expect(sheets).toHaveLength(3);
    for (const sheet of sheets) expect(sheet.querySelector("dl")?.textContent).toContain("ParqueaderoNo incluye");
  });

  it("ubica cada unidad en sus pisos", () => {
    const floors = (path: PagePath): (string | undefined)[] =>
      [...documentOf(path).querySelectorAll("#planos dl")].map(
        (list) =>
          [...list.children].find((row) => row.firstElementChild?.textContent === "Pisos")?.lastElementChild
            ?.textContent,
      );
    expect(floors("/apartamentos/")).toEqual(["2 a 5", "2 a 8"]);
    expect(floors("/apartaestudios/")).toEqual(["6 y 7", "6 y 7", "6 y 7"]);
  });

  it("marca todas las fotos como imagen de referencia", () => {
    const count = (path: PagePath): number => htmlOf(path).match(/Im[aá]gen(es)? de referencia/g)?.length ?? 0;
    const photos = interiors.family.length + interiors.studios.length + amenities.filter(({ photo }) => photo).length;
    expect(count("/")).toBeGreaterThanOrEqual(photos + 3);
    expect(count("/apartamentos/")).toBeGreaterThanOrEqual(interiors.family.length + 4);
    expect(count("/apartaestudios/")).toBeGreaterThanOrEqual(interiors.studios.length + 5);
    for (const path of ["/", "/barrio-la-toscana/"] as const) expect(htmlOf(path)).toContain(location.aerial.caption);
  });

  it("suma 17 unidades", () => {
    expect(project.totals.family + project.totals.studios).toBe(project.totals.units);
  });

  it("aísla el mapa de Google", () => {
    for (const path of ["/", "/barrio-la-toscana/"] as const) {
      const map = documentOf(path).querySelector("iframe")!;
      expect(map.src).toMatch(/^https:\/\/www\.google\.com\/maps\/embed\?pb=.*9\.306463,-75\.382747/);
      expect(map.getAttribute("sandbox")).toBe(
        "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox",
      );
    }
  });
});

describe("datos para buscadores y redes", () => {
  it("da a cada página su propio título y su propia descripción, sin que Google los corte", () => {
    expect(new Set(pages.map(({ title }) => title)).size).toBe(pages.length);
    expect(new Set(pages.map(({ description }) => description)).size).toBe(pages.length);
    for (const { title, description } of pages) {
      expect(title.length, title).toBeLessThanOrEqual(60);
      expect(description.length, description).toBeLessThanOrEqual(165);
    }
  });

  it("describe el edificio en el inicio y la ruta en las demás", () => {
    for (const page of pages)
      expect(structuredDataOf(page).map((item) => item["@type"])).toEqual(
        page.path === "/" ? ["WebSite", "ApartmentComplex"] : ["BreadcrumbList"],
      );
  });

  it("le entrega a Google el mapa del sitio con todas las páginas", () => {
    const files = crawlerFiles(SITE);
    expect(files["robots.txt"]).toContain(`Sitemap: ${SITE}/sitemap.xml`);
    expect(files["sitemap.xml"]?.match(/<loc>[^<]+/g)).toEqual(pages.map(({ path }) => `<loc>${SITE}${path}`));
    expect(crawlerFiles(undefined)).toEqual({ "robots.txt": "User-agent: *\nAllow: /\n" });
  });

  it("rechaza un dominio mal escrito", () => {
    for (const url of ["ejemplo.co", "http://ejemplo.co"]) expect(() => headTags(pages[0]!, url)).toThrow("https://");
  });
});
