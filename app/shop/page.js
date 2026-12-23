import ShopClient from "./ShopClient";
import { PRODUCTS } from "../../lib/shopData";

const origin = "https://shop.royalarm.uk/";
const title = "Software Downloads & Installation Guides | Software Catalog";
const description = "Browse browsers, office suites, developer tools and utilities. Compare operating systems and licenses, then follow links to the software publishers.";
const images = [origin + "assets/icon-shop-512.png"];

export const metadata = {
  metadataBase: new URL(origin),
  applicationName: "Software Catalog",
  appleWebApp: {
    capable: true,
    title: "Software Catalog",
    statusBarStyle: "black-translucent",
  },
  title,
  description,
  alternates: { canonical: origin },
  openGraph: { title, description, url: origin, siteName: "Software Catalog", type: "website", images },
  twitter: { card: "summary", title, description, images },
};

export default function ShopPage() {
  const collection = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": origin + "#website", name: "Software Catalog", url: origin },
      {
        "@type": "CollectionPage",
        name: title,
        description,
        url: origin,
        isPartOf: { "@id": origin + "#website" },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: PRODUCTS.length,
          itemListElement: PRODUCTS.map((product, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: product.title,
            url: origin + product.slug,
          })),
        },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(collection).replace(/</g, "\\u003c"),
      }} />
      <ShopClient />
    </>
  );
}
