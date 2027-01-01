import { renderToString } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { App } from "@/app/App.tsx";
import { amenities, interiors, location, project, units } from "@/content/project.ts";
import { assertAllowed, FORBIDDEN, readableText } from "../tools/content-rules.ts";
import { crawlerFiles, seoTags } from "../tools/seo.ts";

let html = "";
let page: Document;
beforeAll(() => {
  html = renderToString(<App />);
  page = new DOMParser().parseFromString(html, "text/html");
});

describe("lo que la página no puede decir", () => {
  it.each(FORBIDDEN)("no menciona $name", ({ pattern }) => {
    expect(readableText(html)).not.toMatch(pattern);
    expect(JSON.stringify(seoTags("https://ejemplo.co"))).not.toMatch(pattern);
  });

  it.each([
    ["en un texto", "<p>Desde $123.456.789</p>"],
    ["partido en etiquetas", "<p>$<!-- -->123.456.789</p>"],
    ["en la descripción de una imagen", '<img alt="Apartamento de 123.456.789">'],
    ["en un mensaje de WhatsApp", `<a href="https://wa.me/57?text=${encodeURIComponent("Vale $123.456.789")}">`],
  ])("detecta un precio %s", (_, fragment) => {
    expect(() => assertAllowed(fragment)).toThrow("La página no puede mencionar");
  });
});

describe("lo que la página debe decir", () => {
  it("muestra las cinco áreas con coma decimal", () => {
    for (const area of ["115", "99,82", "28,86", "39,76", "39,33"]) expect(page.body.textContent).toContain(area);
    expect(page.body.textContent).not.toMatch(/\d\.\d{2} ?m²/);
  });

  it("aclara que cada apartaestudio va sin parqueadero", () => {
    const studios = Object.values(units).filter((unit) => unit.kind === "apartaestudio");
    expect(studios).toHaveLength(3);
    for (const unit of studios) expect(unit.note).toBe("No incluye parqueadero");
    expect(amenities.find(({ name }) => name === "Parqueadero privado")?.detail).toContain(
      "apartaestudios no incluyen",
    );
  });

  it("marca todas las fotos como imagen de referencia", () => {
    const photos = interiors.family.length + interiors.studios.length + amenities.filter(({ photo }) => photo).length;
    expect(html.match(/Im[aá]gen(es)? de referencia/g)?.length).toBeGreaterThanOrEqual(photos + 3);
    expect(html).toContain(location.aerial.caption);
  });

  it("suma 17 unidades", () => {
    expect(project.totals.family + project.totals.studios).toBe(project.totals.units);
  });
});

describe("datos para buscadores y redes", () => {
  it("usa el dominio definitivo cuando se conoce", () => {
    const tags = JSON.stringify(seoTags("https://ejemplo.co/"));
    expect(tags).toContain('"rel":"canonical","href":"https://ejemplo.co/"');
    expect(tags).toContain('"og:image","content":"https://ejemplo.co/compartir.jpg"');
    expect(JSON.stringify(seoTags(undefined))).not.toContain("canonical");
  });

  it("le entrega a Google el mapa del sitio", () => {
    const files = crawlerFiles("https://ejemplo.co");
    expect(files["robots.txt"]).toContain("Sitemap: https://ejemplo.co/sitemap.xml");
    expect(files["sitemap.xml"]).toContain("<loc>https://ejemplo.co/</loc>");
    expect(crawlerFiles(undefined)).toEqual({ "robots.txt": "User-agent: *\nAllow: /\n" });
  });

  it("rechaza un dominio mal escrito", () => {
    for (const url of ["ejemplo.co", "http://ejemplo.co"]) expect(() => seoTags(url)).toThrow("https://");
  });
});

describe("pie de página", () => {
  it("lista los pisos del último nivel al lobby y lleva a cada uno", () => {
    const floors = [...page.querySelectorAll('footer [aria-labelledby="pie-pisos"] a')];
    expect(floors.map((link) => [link.firstElementChild?.textContent, link.getAttribute("href")])).toEqual([
      ["8", "#piso-8"],
      ["6–7", "#pisos-6-y-7"],
      ["2–5", "#pisos-2-a-5"],
      ["L", "#lobby"],
    ]);
  });
});

describe("estructura del HTML", () => {
  it("tiene un solo título principal y secciones con nombre", () => {
    expect(page.querySelectorAll("h1")).toHaveLength(1);
    for (const section of page.querySelectorAll("section, article")) {
      const id = section.getAttribute("aria-labelledby");
      expect(id && page.getElementById(id), section.id).toBeTruthy();
    }
  });

  it("describe todas las imágenes", () => {
    for (const image of page.querySelectorAll("img"))
      expect(image.getAttribute("alt"), image.getAttribute("src") ?? "").toBeTruthy();
  });

  it("no deja enlaces internos rotos ni enlaces externos inseguros", () => {
    const links = [...page.querySelectorAll("a")].map((link) => ({
      href: link.getAttribute("href") ?? "",
      rel: link.rel,
    }));
    const inner = links.filter(({ href }) => href.startsWith("#"));
    const outer = links.filter(({ href }) => href.startsWith("https://"));
    const others = links.filter((link) => !inner.includes(link) && !outer.includes(link));
    expect(inner.filter(({ href }) => !page.getElementById(href.slice(1)))).toEqual([]);
    expect(outer.filter(({ rel }) => rel !== "noopener noreferrer")).toEqual([]);
    expect(new Set(others.map(({ href }) => href))).toEqual(new Set(["tel:+573022523160", "tel:+573016487564"]));
  });

  it("ofrece los dos números por WhatsApp en el contacto y en el pie de página", () => {
    const chats = (place: string): string[][] =>
      [...page.querySelectorAll<HTMLAnchorElement>(`${place} a[href^="https://wa.me/"]`)].map((link) => [
        link.textContent,
        new URL(link.href).pathname,
      ]);
    expect(chats("#contacto dl")).toEqual([
      ["302 252 3160", "/573022523160"],
      ["301 648 7564", "/573016487564"],
    ]);
    expect([...page.querySelectorAll("#contacto dt")].map((term) => term.textContent)).toEqual([
      "WhatsApp",
      "WhatsApp",
    ]);
    expect(chats("footer")).toEqual([
      ["WhatsApp: 302 252 3160", "/573022523160"],
      ["WhatsApp: 301 648 7564", "/573016487564"],
    ]);
  });

  it("solo ofrece llamar desde la ventana que deja escoger el número", () => {
    const calls = [...page.querySelectorAll('a[href^="tel:"]')];
    expect(calls).toHaveLength(2);
    for (const call of calls) expect(call.closest("dialog")?.id).toBe("llamar");
  });

  it("no lleva estilos ni código en línea, que la política de seguridad bloquea", () => {
    expect(html).not.toMatch(/\sstyle=|\son[a-z]+=|<style|<script/);
  });

  it("aísla el mapa de Google", () => {
    const map = page.querySelector("iframe")!;
    expect(map.src).toMatch(/^https:\/\/www\.google\.com\/maps\/embed\?pb=.*9\.306463,-75\.382747/);
    expect(map.getAttribute("sandbox")).toBe(
      "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox",
    );
  });
});
