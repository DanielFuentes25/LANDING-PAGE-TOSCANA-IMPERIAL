import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { securityHeaders } from "./security/headers.ts";

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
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
}));
