export default function sitemap() {
  const base = "https://www.royalarm.uk";
  const languages = { en: base + "/cv/en", hy: base + "/cv/hy" };
  return [
    {
      url: base + "/",
      images: [base + "/assets/images/Sipan-Danielyan-2026.jpg"],
    },
    { url: base + "/service-request" },
    { url: base + "/shopblog" },
    ...Object.values(languages).map(url => ({ url, alternates: { languages } })),
  ];
}
