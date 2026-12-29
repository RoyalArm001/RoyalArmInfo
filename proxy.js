import { NextResponse } from "next/server";
import { robotsText } from "./lib/crawl";
import { publisher } from "./lib/kino/ads";
import openFilms from "./lib/kino/open-films.json";
import { applySecurityHeaders } from "./lib/security";
import { getGenSessionActor } from "./lib/gen-auth";
import { allowArmenia, allowGenWrite, genHeaders, isArmeniaRestrictedRequest, regionDenied, renderPrivacyNotice } from "./lib/gen-policy";
import privacyNotice from "./features/privacy.html";
import genAccount from "./features/gen/account.html";
import genDesktop from "./public/gen/index.html";
import genMobile from "./public/gen/mobile.html";
import genStats from "./public/gen/mobile-stats.html";
import genBackup from "./public/gen/backup.html";
import genAbout from "./public/gen/mobile-about.html";
import genAuthor from "./public/gen/mobile-author.html";
import genContact from "./public/gen/mobile-contact.html";
import genHelp from "./public/gen/mobile-help.html";

const KINO_STATIC_KEYS = new Set(openFilms.map((f) => `${f.media_type}:${f.slug}`));

function isKinoReadOnly() {
  return (
    process.env.KINO_CATALOG_ONLY === "1" ||
    process.cwd() === "/bundle" ||
    (Boolean(process.env.VERCEL) && !process.env.KINO_DB_PATH)
  );
}

function createKinoNotFoundResponse(isFilm) {
  const lang = isFilm ? "en" : "hy";
  const title = isFilm ? "Page not found (404)" : "Էջը չի գտնվել (404)";
  const message = isFilm
    ? "This movie or series was not found or is not available."
    : "Այս ֆիլմը կամ սերիալը հեռացված է կամ հասցեն սխալ է։";
  const cta = isFilm ? "Back to Home" : "Վերադառնալ գլխավոր էջ";
  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>${title} | KinoArm</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #09090d; color: #f5f5f7; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; padding: 24px; box-sizing: border-box; }
  main { max-width: 460px; width: 100%; background: #14141b; border: 1px solid rgba(255,255,255,.1); border-radius: 20px; padding: 36px 28px; text-align: center; box-shadow: 0 24px 60px rgba(0,0,0,.45); }
  .code { margin: 0 0 8px; color: #e50914; font-weight: 800; letter-spacing: .16em; font-size: 13px; }
  h1 { margin: 0 0 12px; font-size: 24px; line-height: 1.25; }
  p { margin: 0 0 24px; color: #a1a1aa; line-height: 1.6; font-size: 15px; }
  a { display: inline-block; background: #e50914; color: #fff; text-decoration: none; font-weight: 600; padding: 11px 22px; border-radius: 10px; font-size: 15px; }
  a:hover { background: #f40612; }
</style>
</head>
<body>
  <main>
    <p class="code">404</p>
    <h1>${title}</h1>
    <p>${message}</p>
    <a href="/">${cta}</a>
  </main>
</body>
</html>`;
  return new Response(html, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=300",
      "x-robots-tag": "noindex",
    },
  });
}

const itHostname = "it.royalarm.uk";
const shopHostname = "shop.royalarm.uk";
const aiHostname = "ai.royalarm.uk";
const kinoHostname = "kinoarm.royalarm.uk";
const filmHostname = "film.royalarm.uk";
const armengHostname = "armeng.royalarm.uk";
const genHostname = "gen.royalarm.uk";
const sysadminHostname = "sysadmin.royalarm.uk";
const portfolioHostnames = new Set([
  "royalarm.uk",
  "www.royalarm.uk",
  "royalarm.store",
  "www.royalarm.store",
]);

function getHostname(request) {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0];
  const host = forwardedHost || request.headers.get("host") || "";
  return host.trim().toLowerCase().split(":")[0];
}

function createSubdomainRobotsResponse(hostname) {
  return new Response(robotsText(hostname), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}

function isHttpsRequest(request) {
  return request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https" || request.url.startsWith("https://");
}

function rewritePublicPage(request, destination, { strictAdmin = false } = {}) {
  // Behind a TLS-terminating tunnel/proxy (x-forwarded-proto: https), Next.js 16
  // copies https: onto request.nextUrl; rewrite against the local HTTP origin so
  // internal proxying does not attempt TLS on port 3000 (EPROTO).
  if (destination.hostname === "localhost" || destination.hostname === "127.0.0.1") {
    destination.protocol = "http:";
  }
  const hostname = getHostname(request);
  const forwarded = new Headers(request.headers);
  forwarded.set("x-site-host", hostname);
  forwarded.set("x-site-path", request.nextUrl.pathname);
  const response = NextResponse.rewrite(destination, {request: {headers: forwarded}});
  applySecurityHeaders(response.headers, { isHttps: isHttpsRequest(request), hostname, strictAdmin });
  // Search terms, translator input and filtered catalogues are not landing pages.
  if (!strictAdmin && ["q", "text", "search"].some(key => request.nextUrl.searchParams.has(key))) {
    response.headers.set("X-Robots-Tag", "noindex, follow");
  }
  return response;
}

export function proxy(request) {
  const hostname = getHostname(request);
  const pathname = request.nextUrl.pathname;
  const api = /^\/api(?:\/|$)/i.test(pathname);
  const restricted = isArmeniaRestrictedRequest(hostname, pathname);
  // Enforce Armenia-only access strictly on GEN, SysAdmin, and their entrypoints/APIs.
  if (restricted && !allowArmenia(request.headers, process.env.NODE_ENV === "development")) {
    return regionDenied(api, request.method === "HEAD");
  }
  if (["/privacy", "/privacy/", "/gen/privacy.html"].includes(pathname)) {
    const headers = new Headers({ "Content-Type": "text/html; charset=utf-8" });
    if (restricted) {
      genHeaders(headers);
    } else {
      applySecurityHeaders(headers, { isHttps: isHttpsRequest(request), hostname });
      headers.set("Cache-Control", "public, max-age=300");
    }
    const html = renderPrivacyNotice(privacyNotice, process.env.ROYALARM_OPERATOR_NAME,
      process.env.ROYALARM_OPERATOR_ADDRESS, process.env.ROYALARM_PRIVACY_EMAIL);
    return new Response(request.method === "HEAD" ? null : html, {headers});
  }
  // Keep shared assets on their original URLs across all subdomains.
  if (/^\/(?:_next|assets|downloads|css|js|i18n|cv|devicon)(?:\/|$)|^\/favicon\.ico$/.test(pathname)) {
    return NextResponse.next();
  }
  if (api && !pathname.startsWith("/api/kino/")) {
    const response = NextResponse.next();
    if (/^\/api\/gen(?:\/|$)/i.test(pathname)) {
      if (!allowGenWrite(request)) {
        return NextResponse.json({ ok: false, error: "Անթույլատրելի հարցման աղբյուր։" },
          { status: 403, headers: genHeaders(new Headers()) });
      }
      genHeaders(response.headers);
    } else {
      response.headers.set("X-Content-Type-Options", "nosniff");
      response.headers.set("Referrer-Policy", "no-referrer");
      if (/^\/api\/(?:admin|v1|armeng|requests|specialist-applications)(?:\/|$)/.test(pathname)) {
        response.headers.set("Cache-Control", "private, no-store");
      }
    }
    return response;
  }
  // AdSense checks the apex domain even when only its cinema subdomains serve ads.
  if (pathname === "/ads.txt" && ["royalarm.uk", "www.royalarm.uk", kinoHostname, filmHostname].includes(hostname)) {
    return new Response(`google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`, {
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
    });
  }

  if (pathname.startsWith("/api/kino/")) {
    if (isKinoReadOnly() && pathname !== "/api/kino/catalog" && !pathname.startsWith("/api/kino/media/")) {
      return NextResponse.json({error:"Այս գործողությունը պահանջում է գրելի տվյալների բազա։"}, {status:503});
    }
    return NextResponse.next();
  }

  // Only gen.royalarm.uk rewrites /manifest.webmanifest and /sw.js into /gen/.
  if (
    (pathname === "/manifest.webmanifest" || pathname === "/sw.js") &&
    hostname !== genHostname &&
    !hostname.startsWith("gen.")
  ) {
    const res = NextResponse.next();
    if (hostname === sysadminHostname || hostname.startsWith("sysadmin.")) {
      res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    }
    return res;
  }

  // 1. Redirect /it, /shop, and /ai from main portfolio hostnames to their respective subdomains
  if (portfolioHostnames.has(hostname)) {
    if (pathname === "/it" || pathname.startsWith("/it/")) {
      const publicPath = pathname.replace(/^\/it/, "") || "/";
      return NextResponse.redirect(`https://${itHostname}${publicPath}${request.nextUrl.search}`, 308);
    }
    if (pathname === "/shop" || pathname.startsWith("/shop/")) {
      const publicPath = pathname.replace(/^\/shop/, "") || "/";
      return NextResponse.redirect(`https://${shopHostname}${publicPath}${request.nextUrl.search}`, 308);
    }
    if (pathname === "/ai" || pathname.startsWith("/ai/")) {
      const publicPath = pathname.replace(/^\/ai/, "") || "/";
      return NextResponse.redirect(`https://${aiHostname}${publicPath}${request.nextUrl.search}`, 308);
    }
    if (pathname === "/kino" || pathname.startsWith("/kino/")) {
      const publicPath = pathname.replace(/^\/kino/, "") || "/";
      return NextResponse.redirect(`https://${kinoHostname}${publicPath}${request.nextUrl.search}`, 308);
    }
    if (pathname === "/film" || pathname.startsWith("/film/")) {
      const publicPath = pathname.replace(/^\/film/, "") || "/";
      return NextResponse.redirect(`https://${filmHostname}${publicPath}${request.nextUrl.search}`, 308);
    }
    if (pathname === "/armeng" || pathname.startsWith("/armeng/")) {
      const publicPath = pathname.replace(/^\/armeng/, "") || "/";
      return NextResponse.redirect(`https://${armengHostname}${publicPath}${request.nextUrl.search}`, 308);
    }
    if (pathname === "/gen" || pathname.startsWith("/gen/")) {
      const publicPath = pathname.replace(/^\/gen/, "") || "/";
      return NextResponse.redirect(`https://${genHostname}${publicPath}${request.nextUrl.search}`, 308);
    }
  }

  // 2. Handle it.royalarm.uk subdomain
  if (hostname === itHostname) {
    if (pathname === "/it" || pathname.startsWith("/it/")) {
      // Internal rewrites can re-enter the proxy through a local reverse proxy.
      return NextResponse.next();
    }

    if (pathname === "/robots.txt") {
      return createSubdomainRobotsResponse(itHostname);
    }

    const destination = request.nextUrl.clone();
    if (pathname === "/") destination.pathname = "/it";
    if (pathname === "/specialists") destination.pathname = "/it/specialists";
    if (pathname === "/request") return NextResponse.redirect(`https://${itHostname}/#request`, 308);
    if (pathname === "/sitemap.xml") destination.pathname = "/it/sitemap.xml";

    return rewritePublicPage(request, destination);
  }

  // 3. Handle shop.royalarm.uk subdomain
  if (hostname === shopHostname) {
    if (pathname === "/shop" || pathname.startsWith("/shop/")) {
      // Internal rewrites can re-enter the proxy through a local reverse proxy.
      return NextResponse.next();
    }

    if (pathname === "/robots.txt") {
      return createSubdomainRobotsResponse(shopHostname);
    }

    const destination = request.nextUrl.clone();
    if (pathname === "/") {
      destination.pathname = "/shop";
    } else if (pathname === "/sitemap.xml") {
      destination.pathname = "/shop/sitemap.xml";
    } else if (!pathname.startsWith("/shop")) {
      // e.g. /some-product → /shop/some-product
      destination.pathname = `/shop${pathname}`;
    }

    return rewritePublicPage(request, destination);
  }

  // 4. Handle ai.royalarm.uk subdomain
  if (hostname === aiHostname || hostname.startsWith("ai.")) {
    if (pathname === "/robots.txt") {
      return createSubdomainRobotsResponse(aiHostname);
    }

    const destination = request.nextUrl.clone();
    if (pathname === "/") {
      destination.pathname = "/ai";
    } else if (!pathname.startsWith("/ai") && !pathname.startsWith("/api") && !pathname.startsWith("/_next")) {
      destination.pathname = `/ai${pathname}`;
    }

    return rewritePublicPage(request, destination);
  }

  // 5. Handle kinoarm.royalarm.uk & film.royalarm.uk (same pages, two domains)
  if (hostname === kinoHostname || hostname === filmHostname || hostname.startsWith("kinoarm.") || hostname.startsWith("film.")) {
    const isFilm = hostname.startsWith("film.");
    if (pathname === "/robots.txt") {
      return createSubdomainRobotsResponse(isFilm ? filmHostname : kinoHostname);
    }

    const detailMatch = pathname.match(/^\/(movie|series)\/([^/]+)(?:\/.*)?$/);
    if (detailMatch && isKinoReadOnly()) {
      let decodedSlug = "";
      try {
        decodedSlug = decodeURIComponent(detailMatch[2]);
      } catch {
        return createKinoNotFoundResponse(isFilm);
      }
      if (!KINO_STATIC_KEYS.has(`${detailMatch[1]}:${decodedSlug}`)) {
        return createKinoNotFoundResponse(isFilm);
      }
    }

    const destination = request.nextUrl.clone();
    if (pathname === "/") {
      destination.pathname = "/kino";
    } else if (!pathname.startsWith("/kino") && !pathname.startsWith("/api") && !pathname.startsWith("/_next")) {
      destination.pathname = `/kino${pathname}`;
    }

    return rewritePublicPage(request, destination);
  }

  // 6. Handle armeng.royalarm.uk (HayLingo English Learning App)
  if (hostname === armengHostname || hostname.startsWith("armeng.")) {
    if (pathname === "/robots.txt") {
      return createSubdomainRobotsResponse(armengHostname);
    }

    const destination = request.nextUrl.clone();
    if (pathname === "/") {
      destination.pathname = "/armeng";
    } else if (!pathname.startsWith("/armeng") && !pathname.startsWith("/api") && !pathname.startsWith("/_next")) {
      destination.pathname = `/armeng${pathname}`;
    }

    return rewritePublicPage(request, destination);
  }

  // 7. Handle gen.royalarm.uk (RoyalArmGN Family Tree — standalone static app under public/gen)
  if (hostname === genHostname || hostname.startsWith("gen.")) {
    if (pathname === "/robots.txt") {
      return new Response("User-agent: *\nDisallow: /\n", {
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "cache-control": "public, max-age=3600",
          "x-robots-tag": "noindex, nofollow",
        },
      });
    }

    // Legacy gate.html bookmark -> redirect cleanly to modern /login
    if (pathname === "/gate.html" || pathname === "/gen/gate.html") {
      return NextResponse.redirect(`https://${genHostname}/login${request.nextUrl.search}`, 302);
    }

    // Serve public informational subpages cleanly (zero private data)
    const infoMap = {
      "/mobile-about.html": genAbout,
      "/gen/mobile-about.html": genAbout,
      "/mobile-author.html": genAuthor,
      "/gen/mobile-author.html": genAuthor,
      "/mobile-contact.html": genContact,
      "/gen/mobile-contact.html": genContact,
      "/mobile-help.html": genHelp,
      "/gen/mobile-help.html": genHelp,
    };
    if (infoMap[pathname]) {
      const headers = new Headers({
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=300",
        "X-Robots-Tag": "noindex, nofollow",
      });
      applySecurityHeaders(headers, { isHttps: isHttpsRequest(request), hostname });
      genHeaders(headers);
      return new Response(request.method === "HEAD" ? null : infoMap[pathname], { headers });
    }

    // Serve the bundled documents directly (webpack asset/source in
    // next.config.mjs). A rewrite to public/gen/index.html can otherwise
    // fall through to the portfolio's not-found page behind the tunnel.
    const desktop = ["/", "/gen", "/gen/", "/index.html", "/gen/index.html"].includes(pathname);
    const share = pathname === "/share" || pathname === "/gen/share";
    const mobile = pathname === "/mobile.html" || pathname === "/gen/mobile.html";
    const login = pathname === "/login" || pathname === "/gen/login";
    const register = pathname === "/register" || pathname === "/gen/register";
    const forgot = pathname === "/forgot-password" || pathname === "/gen/forgot-password";
    const reset = pathname === "/reset-password" || pathname === "/gen/reset-password";
    const stats = pathname === "/mobile-stats.html" || pathname === "/gen/mobile-stats.html";
    const backup = pathname === "/backup.html" || pathname === "/gen/backup.html";
    if (desktop || share || mobile || login || register || forgot || reset || stats || backup) {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
      }
      const authenticated = !!getGenSessionActor(request);
      let html = genAccount;
      if (share) {
        // Token stays strictly in URL fragment (#sh1....) and is checked by /api/gen/share/tree.
        html = genDesktop;
      } else if (login) {
        html = genAccount.replace(/data-view="(?:login|register)"/, 'data-view="login"')
          .replace(/<title>(?:Գրանցում|Մուտք)/, "<title>Մուտք");
      } else if (register) {
        html = genAccount.replace(/data-view="(?:login|register)"/, 'data-view="register"')
          .replace(/<title>(?:Գրանցում|Մուտք)/, "<title>Գրանցում");
      } else if (forgot) {
        html = genAccount.replace(/data-view="(?:login|register)"/, 'data-view="forgot"')
          .replace(/<title>(?:Գրանցում|Մուտք)/, "<title>Վերականգնում");
      } else if (reset) {
        html = genAccount.replace(/data-view="(?:login|register)"/, 'data-view="reset"')
          .replace(/<title>(?:Գրանցում|Մուտք)/, "<title>Նոր գաղտնաբառ");
      } else if (authenticated && !register) {
        if (mobile) html = genMobile;
        else if (stats) html = genStats;
        else if (backup) html = genBackup;
        else html = genDesktop;
      }
      const headers = new Headers({
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "private, no-store",
        Vary: "Cookie",
        "X-Robots-Tag": "noindex, nofollow",
      });
      applySecurityHeaders(headers, { isHttps: isHttpsRequest(request), hostname });
      genHeaders(headers);
      return new Response(request.method === "HEAD" ? null : html, { headers });
    }

    if (pathname.startsWith("/gen/")) {
      const res = NextResponse.next();
      if (pathname.endsWith(".html")) genHeaders(res.headers);
      res.headers.set("X-Robots-Tag", "noindex, nofollow");
      return res;
    }

    const destination = request.nextUrl.clone();
    if (pathname === "/manifest.webmanifest") {
      destination.pathname = "/gen/manifest.webmanifest";
    } else if (pathname === "/sw.js") {
      destination.pathname = "/gen/sw.js";
    } else if (!pathname.startsWith("/api") && !pathname.startsWith("/_next")) {
      destination.pathname = `/gen${pathname}`;
    }

    const res = rewritePublicPage(request, destination);
    if (destination.pathname.endsWith(".html")) genHeaders(res.headers);
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    if (pathname === "/sw.js") {
      res.headers.set("Service-Worker-Allowed", "/gen/");
    }
    return res;
  }

  // 8. Handle sysadmin.royalarm.uk (Centralized Ecosystem Admin Control Center)
  if (hostname === sysadminHostname || hostname.startsWith("sysadmin.")) {
    if (pathname === "/robots.txt") {
      return new Response("User-agent: *\nDisallow: /\n", {
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "cache-control": "public, max-age=3600",
          "x-robots-tag": "noindex, nofollow, noarchive",
        },
      });
    }

    if (
      pathname === "/manifest.webmanifest" ||
      pathname === "/sw.js" ||
      pathname.startsWith("/assets/sysadmin/")
    ) {
      const pass = NextResponse.next();
      pass.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      return pass;
    }

    const destination = request.nextUrl.clone();
    if (!pathname.startsWith("/admin") && !pathname.startsWith("/api") && !pathname.startsWith("/_next")) {
      destination.pathname = "/admin";
    }

    return rewritePublicPage(request, destination, { strictAdmin: true });
  }

  const finalRes = NextResponse.next();
  const isAdminPath =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/api/admin/") ||
    pathname.startsWith("/api/v1/");
  applySecurityHeaders(finalRes.headers, { isHttps: isHttpsRequest(request), hostname, strictAdmin: isAdminPath });
  return finalRes;
}

export const config = { matcher: "/:path*" };
