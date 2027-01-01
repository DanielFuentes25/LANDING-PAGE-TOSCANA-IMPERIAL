import { cacheRules, securityHeaders } from "./headers.ts";

const entries = Object.entries(securityHeaders);

export const netlifyHeaders = (): string =>
  [
    "/*",
    ...entries.map(([name, value]) => `  ${name}: ${value}`),
    "",
    "/",
    `  Cache-Control: ${cacheRules.html}`,
    "",
    "/assets/*",
    `  Cache-Control: ${cacheRules.assets}`,
    "",
  ].join("\n");

export const apacheConfig = (): string => `Options -Indexes
ErrorDocument 404 /404.html
AddType image/avif .avif
AddType image/webp .webp
AddType font/woff2 .woff2
AddType application/manifest+json .webmanifest

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteCond %{HTTPS} !=on
  RewriteCond %{HTTP:X-Forwarded-Proto} !=https
  RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
</IfModule>

<IfModule mod_headers.c>
${entries.map(([name, value]) => `  Header always set ${name} "${value}"`).join("\n")}
  Header unset X-Powered-By
  Header set Cache-Control "${cacheRules.html}"
  <FilesMatch "-[A-Za-z0-9_-]{8}\\.(js|css|woff2|avif|webp|bin)$">
    Header set Cache-Control "${cacheRules.assets}"
  </FilesMatch>
</IfModule>

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css text/javascript application/javascript application/manifest+json image/svg+xml
</IfModule>

<FilesMatch "^\\.">
  Require all denied
</FilesMatch>
`;

export const vercelConfig = (): string =>
  `${JSON.stringify(
    {
      $schema: "https://openapi.vercel.sh/vercel.json",
      framework: "vite",
      headers: [
        { source: "/(.*)", headers: entries.map(([key, value]) => ({ key, value })) },
        { source: "/assets/(.*)", headers: [{ key: "Cache-Control", value: cacheRules.assets }] },
      ],
    },
    null,
    2,
  )}\n`;
