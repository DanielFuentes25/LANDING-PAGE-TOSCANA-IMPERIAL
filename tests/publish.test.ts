import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("el dominio de la página es el que publica Cloudflare", () => {
  const { routes } = JSON.parse(readFileSync("wrangler.json", "utf8")) as { routes: { pattern: string }[] };
  expect(readFileSync(".env.production", "utf8").trim()).toBe(`VITE_SITE_URL=https://${routes[0]?.pattern}`);
});
