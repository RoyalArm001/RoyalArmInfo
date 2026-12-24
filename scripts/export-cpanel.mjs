import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// Builds a standalone static HTML/CSS/JS export (out-cpanel/) compatible with
// cPanel shared hosting (Apache public_html), without altering the live
// multi-subdomain Cloudflare Workers build configuration.

const root = process.cwd();
const stage = path.join(root, ".cpanel-build");
const outDir = path.join(root, "out-cpanel");

function ensureClean(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function copy(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true });
}

ensureClean(stage);
ensureClean(outDir);

// Copy portfolio source & portrait only
copy(path.join(root, "app/portfolio"), path.join(stage, "app/portfolio"));
copy(
  path.join(root, "public/assets/images/Sipan-Danielyan-2026.jpg"),
  path.join(stage, "public/assets/images/Sipan-Danielyan-2026.jpg"),
);
copy(path.join(root, "postcss.config.mjs"), path.join(stage, "postcss.config.mjs"));
copy(path.join(root, "tsconfig.json"), path.join(stage, "tsconfig.json"));

// Standalone Tailwind config
fs.writeFileSync(
  path.join(stage, "tailwind.config.js"),
  `module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}"],
  theme: { extend: {} },
  plugins: [],
};
`,
);

// Standalone Next.js static export config
fs.writeFileSync(
  path.join(stage, "next.config.mjs"),
  `/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};
export default nextConfig;
`,
);

// Minimal lib/kino/ads stub so seo.ts imports cleanly in isolation
fs.mkdirSync(path.join(stage, "lib/kino"), { recursive: true });
fs.writeFileSync(
  path.join(stage, "lib/kino/ads.ts"),
  `export const adClient = "";\n`,
);

// Minimal standalone layout & globals
fs.writeFileSync(
  path.join(stage, "app/globals.css"),
  `@tailwind base;\n@tailwind components;\n@tailwind utilities;\nhtml, body { margin: 0; background: #05080d; color: #e5e7eb; scroll-behavior: smooth; }\n`,
);
fs.writeFileSync(
  path.join(stage, "app/layout.js"),
  `import "./globals.css";
export const metadata = {
  title: "Sipan Danielyan — IT Infrastructure & Network Specialist | Web Developer",
};
export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Armenian:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
`,
);

// Write /, /en, /hy, /ru static pages
const routes = [
  { file: "app/page.js", lang: "en", importPath: "./portfolio" },
  { file: "app/en/page.js", lang: "en", importPath: "../portfolio" },
  { file: "app/hy/page.js", lang: "hy", importPath: "../portfolio" },
  { file: "app/ru/page.js", lang: "ru", importPath: "../portfolio" },
];
for (const r of routes) {
  const full = path.join(stage, r.file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(
    full,
    `import Portfolio from "${r.importPath}/Portfolio";
import { portfolioMetadata, portfolioStructuredData } from "${r.importPath}/seo";
export const metadata = portfolioMetadata("${r.lang}");
export default function Page() {
  return <Portfolio initialLang="${r.lang}" structuredData={portfolioStructuredData("${r.lang}")} />;
}
`,
  );
}

// Reuse workspace node_modules via directory junction (Windows) or symlink
const nmTarget = path.join(root, "node_modules");
const nmLink = path.join(stage, "node_modules");
fs.symlinkSync(nmTarget, nmLink, process.platform === "win32" ? "junction" : "dir");

// Remove AdSense meta tag if empty inside copied seo.ts
const seoPath = path.join(stage, "app/portfolio/seo.ts");
const seoText = fs
  .readFileSync(seoPath, "utf8")
  .replace('    other: { "google-adsense-account": adClient },\n', "");
fs.writeFileSync(seoPath, seoText);

try {
  execSync("npx next build --webpack", { cwd: stage, stdio: "inherit" });
  copy(path.join(stage, "out"), outDir);

  // Add Apache cPanel .htaccess for clean URLs, caching, and basic headers
  fs.writeFileSync(
    path.join(outDir, ".htaccess"),
    `Options -Indexes
RewriteEngine On
RewriteCond %{HTTPS} !=on
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

<IfModule mod_headers.c>
  Header set X-Content-Type-Options "nosniff"
  Header set X-Frame-Options "SAMEORIGIN"
  Header set Referrer-Policy "strict-origin-when-cross-origin"
</IfModule>

<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType text/css "access plus 1 year"
  ExpiresByType application/javascript "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 year"
  ExpiresByType image/png "access plus 1 year"
  ExpiresByType font/woff2 "access plus 1 year"
</IfModule>
`,
  );
  console.log(`\n✓ Static cPanel export ready at: ${outDir}`);
} finally {
  // Always unlink junction/symlink before recursive cleanup so real node_modules is never touched.
  try {
    fs.unlinkSync(nmLink);
  } catch {
    // ignore if link was not created
  }
  fs.rmSync(stage, { recursive: true, force: true });
}
