import { cache } from 'react';
import Link from 'next/link';
import React from 'react';

export const revalidate = 3600;

const posts = cache(async () => {
  try {
    const response = await fetch("https://royalarm010.blogspot.com/feeds/posts/default?alt=json&max-results=10", {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return [];
    const data = await response.json();
    return data.feed.entry ?? [];
  } catch {
    return [];
  }
});

export async function generateMetadata() {
  const title = "Software Tutorials & Updates | Software Blog";
  const description = "Explore tutorials and notes on development tools, software setup and configuration.";
  const url = "https://www.royalarm.uk/shopblog";
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: (await posts()).length ? undefined : { index: false, follow: true },
    openGraph: { title, description, url, type: "website", siteName: "Software Blog", images: ["/assets/icon-shop-512.png"] },
  };
}

export default async function BlogShopPage() {
  const entries = await posts();
  if (!entries.length) {
    return (
      <div className="shop-blog-page" style={{ padding: '2rem', textAlign: 'center' }}>
        <h1>Shop Blog</h1>
        <a href="https://royalarm010.blogspot.com/">Read the blog</a>
      </div>
    );
  }


  return (
    <section className="shop-blog-page" style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '2.5rem', marginBottom: '1.5rem', textAlign: 'center' }}>Shop Blog</h1>
      <div className="posts" style={{ display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        {entries.map((post) => {
          const title = post.title?.$t ?? 'Untitled';
          const link = post.link?.find((l) => l.rel === 'alternate')?.href ?? '#';
          const content = post.content?.$t ?? '';
          const preview = content.replace(/<[^>]*>/g, '').slice(0, 150) + '...';
          const imgMatch = content.match(/<img[^>]+src="([^"]+)"/);
          const imgSrc = imgMatch ? imgMatch[1] : null;
          return (
            <article key={link} style={{ border: '1px solid var(--contentL)', borderRadius: '12px', overflow: 'hidden', background: 'var(--contentB)', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
              {imgSrc && (
                <img loading="lazy" src={imgSrc} alt={title} width={400} height={250} style={{ objectFit: 'cover', width: '100%', height: '200px' }} />
              )}
              <div style={{ padding: '1rem' }}>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{title}</h2>
                <p style={{ marginBottom: '1rem', color: 'var(--bodyCa)' }}>{preview}</p>
                <Link href={link} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--linkC)', textDecoration: 'underline' }}>Read more →</Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
