import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { directionsLink, mapEmbedLink, phoneLink, whatsappLink } from "@/shared/lib/links.ts";
import { contentSecurityPolicy, metaPolicy, securityHeaders } from "../security/headers.ts";
import { apacheConfig, netlifyHeaders, vercelConfig } from "../security/hosting.ts";

describe("cabeceras de seguridad", () => {
  it("bloquea todo por defecto y no abre excepciones peligrosas", () => {
    expect(contentSecurityPolicy).toMatch(/^default-src 'none'/);
    expect(contentSecurityPolicy).not.toMatch(/unsafe-|\*|data:|http:/);
    expect(contentSecurityPolicy).toContain("frame-ancestors 'none'");
    expect(contentSecurityPolicy).toContain("require-trusted-types-for 'script'");
  });

  it("no pone en la etiqueta <meta> lo que el navegador ignora ahí", () => {
    expect(metaPolicy).not.toContain("frame-ancestors");
    expect(metaPolicy).not.toContain('"');
  });

  it("llegan completas a cada hosting", () => {
    for (const [name, value] of Object.entries(securityHeaders)) {
      expect(netlifyHeaders()).toContain(`${name}: ${value}`);
      expect(apacheConfig()).toContain(`${name} "${value}"`);
      expect(JSON.parse(vercelConfig()).headers[0].headers).toContainEqual({ key: name, value });
    }
  });

  it("vercel.json está al día con la política", () => {
    expect(readFileSync("vercel.json", "utf8").replaceAll("\r\n", "\n")).toBe(vercelConfig());
  });
});

describe("enlaces", () => {
  it("codifica el mensaje de WhatsApp", () => {
    const link = new URL(whatsappLink("+57 302 252 3160", "Tipo 1 & 2 #hola?x=1"));
    expect(link.origin + link.pathname).toBe("https://wa.me/573022523160");
    expect([...link.searchParams]).toEqual([["text", "Tipo 1 & 2 #hola?x=1"]]);
  });

  it("arma los enlaces de llamada y mapa", () => {
    expect(phoneLink("+57 302 252 3160")).toBe("tel:+573022523160");
    expect(new URL(mapEmbedLink(9.3, -75.3)).origin).toBe("https://www.google.com");
    expect(new URL(directionsLink(9.3, -75.3)).searchParams.get("destination")).toBe("9.3,-75.3");
  });
});
