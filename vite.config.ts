import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import { securityHeaders } from "./security/headers.ts";
import { seo } from "./tools/seo.ts";

export default defineConfig(({ mode, isSsrBuild }) => {
  const env = loadEnv(mode, import.meta.dirname, "VITE_");
  return {
    plugins: [react(), seo(env.VITE_SITE_URL)],
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    build: {
      target: "es2022",
      assetsInlineLimit: 0,
      copyPublicDir: !isSsrBuild,
      chunkSizeWarningLimit: 900,
      rolldownOptions: isSsrBuild ? {} : { input: ["index.html", "404.html"] },
    },
    preview: { headers: securityHeaders },
    test: {
      environment: "jsdom",
      include: ["tests/**/*.test.{ts,tsx}"],
      restoreMocks: true,
    },
  };
});
