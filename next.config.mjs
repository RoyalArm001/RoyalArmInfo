/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Use exact tunnel hostnames for development; production uses next start.
  allowedDevOrigins: [
    "royalarm.uk",
    "www.royalarm.uk",
    "it.royalarm.uk",
    "shop.royalarm.uk",
    "ai.royalarm.uk",
    "kinoarm.royalarm.uk",
    "film.royalarm.uk",
    "armeng.royalarm.uk",
    "gen.royalarm.uk",
    "sysadmin.royalarm.uk",
    "royalarm.store",
    "www.royalarm.store",
    ...(process.env.DEV_TUNNEL_HOSTS || "").split(",").map((host) => host.trim()).filter(Boolean),
  ],
  serverExternalPackages: ["web-push", "mongodb"],
  webpack(config) {
    config.module.rules.push({
      test: /\.html$/,
      type: "asset/source",
    });
    return config;
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
      {
        source: "/gen/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/gen/" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      {
        source: "/admin",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "no-store, private" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "no-store, private" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/api/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "no-store, private" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/api/v1/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "no-store, private" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=(self), microphone=(self), payment=()" },
        ],
      },
      {
        source: "/api/armeng/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, private" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        source: "/api/ai/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, private" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        source: "/api/gen/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, private" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      ...["en", "hy"].map((lang) => ({
        source: `/cv/Sipan-Danielyan-CV-${lang.toUpperCase()}.pdf`,
        destination: `/cv/${lang}`,
        permanent: true,
      })),
      {
        source: "/pages/portfolio-1.html",
        destination: "/",
        permanent: true,
      },
      {
        source: "/app",
        destination: "https://it.royalarm.uk/",
        permanent: true,
      },
      {
        source: "/store",
        destination: "https://shop.royalarm.uk/",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
