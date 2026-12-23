import { PRODUCTS } from "../../lib/shopData";

export const revalidate = 3600;

export default function sitemap() {
  const origin = "https://shop.royalarm.uk/";
  const products = [...new Map(PRODUCTS.map(product => [product.slug, product])).values()];
  return [
    { url: origin, images: [origin + "assets/icon-shop-512.png"] },
    ...products.sort((a, b) => a.slug.localeCompare(b.slug)).map(product => ({
      url: origin + product.slug,
      lastModified: Number.isFinite(Date.parse(product.updatedAt)) ? new Date(product.updatedAt) : undefined,
    })),
  ];
}
