import { NextResponse } from "next/server";
import { robotsText } from "./lib/crawl";

const itHostname = "it.royalarm.uk";
const shopHostname = "shop.royalarm.uk";
const aiHostname = "ai.royalarm.uk";
const kinoHostname = "kinoarm.royalarm.uk";
const filmHostname = "film.royalarm.uk";
const armengHostname = "armeng.royalarm.uk";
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

function rewritePublicPage(request, destination) {
  const forwarded = new Headers(request.headers);
  forwarded.set("x-site-host", getHostname(request));
  forwarded.set("x-site-path", request.nextUrl.pathname);
  const response = NextResponse.rewrite(destination, {request: {headers: forwarded}});
  // Search terms, translator input and filtered catalogues are not landing pages.
  if (["q", "text", "search"].some(key => request.nextUrl.searchParams.has(key))) {
    response.headers.set("X-Robots-Tag", "noindex, follow");
  }
  return response;
}

export function proxy(request) {
  const hostname = getHostname(request);
  const pathname = request.nextUrl.pathname;
  if (pathname.startsWith("/api/kino/")) {
    const readOnly = process.env.KINO_CATALOG_ONLY === "1" || process.cwd() === "/bundle" ||
      (Boolean(process.env.VERCEL) && !process.env.KINO_DB_PATH);
    if (readOnly && pathname !== "/api/kino/catalog" && !pathname.startsWith("/api/kino/media/")) {
      return NextResponse.json({error:"Այս գործողությունը պահանջում է գրելի տվյալների բազա։"}, {status:503});
    }
    return NextResponse.next();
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
    if (pathname === "/robots.txt") {
      return createSubdomainRobotsResponse(hostname.startsWith("film.") ? filmHostname : kinoHostname);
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

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/kino/:path+",
    "/",
    "/it",
    "/it/:path*",
    "/shop",
    "/shop/:path*",
    "/ai",
    "/ai/:path*",
    "/kino",
    "/kino/:path*",
    "/film",
    "/film/:path*",
    "/armeng",
    "/armeng/:path*",
    "/specialists",
    "/request",
    "/robots.txt",
    "/sitemap.xml",
    // Rewrite page routes, while keeping shared assets and APIs on their original paths.
    "/((?!(?:_next|api|assets|css|js|i18n|cv|devicon)(?:/|$)|favicon\\.ico$|sw\\.js$|manifest\\.webmanifest$).*)",
  ],
};
