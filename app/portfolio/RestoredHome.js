import { ArrowUpRight, BadgeCheck, Briefcase, ExternalLink, FileText, Globe, Network, Radar, Server } from "lucide-react";
import portfolioHtml from "../../index.html";
import MatrixRain from "./MatrixRain";
import SkillDepth from "./SkillDepth";
import Hero from "./Hero";
import PortfolioInteractions from "./PortfolioInteractions";
import PortfolioNavigation from "./PortfolioNavigation";
import { badges, copy, paths, platforms, roles, software } from "./profile";
import { portfolioStructuredData } from "./portfolio-seo";
import "./portfolio.css";
import "./skills-depth.css";

const SOFTWARE_ICONS = [Server, Network, Radar];

const SECTION_COPY = {
  en: {
    swKicker: "BUILT SOFTWARE & ENGINEERING TOOLS",
    swTitle: "Software I’ve Built",
    swSub: "Production monitoring, rack-mapping, and network diagnostic software built for real IT infrastructure workflows.",
    swOpen: "Open tool",
    ecoTitle: "Live Web Platforms & Ecosystem",
    expKicker: "VERIFIED CAREER & CERTIFICATIONS",
    expTitle: "Experience & Certifications",
    expSub: "Hands-on engineering roles across enterprise networks, servers, CCTV, robotics education, and cybersecurity.",
    certLabel: "Fortinet NSE 1, 2, 3 Certified in Cybersecurity",
    certCta: "Verify badges on Credly",
    cvEn: "English CV",
    cvHy: "Armenian CV",
  },
  hy: {
    swKicker: "ՄՇԱԿԱԾ ԾՐԱԳՐԵՐ ԵՎ ԳՈՐԾԻՔՆԵՐ",
    swTitle: "Իմ մշակած ծրագրերը",
    swSub: "Իրական ՏՏ ենթակառուցվածքների մոնիթորինգի, rack քարտեզագրման և ցանցային ախտորոշման գործիքներ։",
    swOpen: "Բացել գործիքը",
    ecoTitle: "Գործող վեբ հարթակներ",
    expKicker: "ՓՈՐՁ ԵՎ ՎԿԱՅԱԿԱՆՆԵՐ",
    expTitle: "Աշխատանքային փորձ և վկայականներ",
    expSub: "Գործնական փորձ կորպորատիվ ցանցերի, սերվերների, տեսահսկման, ռոբոտաշինության և կիբեռանվտանգության ոլորտներում։",
    certLabel: "Fortinet NSE 1, 2, 3 Certified in Cybersecurity",
    certCta: "Ստուգել Credly-ում",
    cvEn: "Անգլերեն CV",
    cvHy: "Հայերեն CV",
  },
  ru: {
    swKicker: "РАЗРАБОТАННЫЕ ПРОГРАММЫ И ИНСТРУМЕНТЫ",
    swTitle: "Мои программы",
    swSub: "Рабочие инструменты для мониторинга инфраструктуры, трассировки патч-панелей и диагностики сетей.",
    swOpen: "Открыть",
    ecoTitle: "Действующие веб-платформы",
    expKicker: "ОПЫТ И СЕРТИФИКАТЫ",
    expTitle: "Опыт работы и сертификаты",
    expSub: "Практический опыт в корпоративных сетях, серверах, видеонаблюдении, робототехнике и кибербезопасности.",
    certLabel: "Fortinet NSE 1, 2, 3 Certified in Cybersecurity",
    certCta: "Проверить на Credly",
    cvEn: "Резюме (EN)",
    cvHy: "Резюме (HY)",
  },
};

function getPortfolioMarkup(source) {
  const body = source.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? "";

  return body
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(
      /<!-- Add a real (?:LinkedIn|GitHub) URL before making this item visible\. -->\s*<li class="hidden">[\s\S]*?<\/li>/gi,
      ""
    )
    .replace(
      /<!-- Add a real (?:LinkedIn|GitHub) URL before making this link visible\. -->\s*<a[^>]*class="group hidden"[^>]*>[\s\S]*?<\/a>/gi,
      ""
    )
    .replace(/<!-- Contact Section -->[\s\S]*?<\/section>/i, "")
    .replace(/RoyalArm IT mobile web app/g, "IT Support mobile web app")
    .replace(/Open the separate RoyalArm IT app/g, "Open the separate IT Support app")
    .replace(/<p class="text-sm text-gray-400 mb-4">Front-End Developer<\/p>/, '<p class="text-sm text-gray-400 mb-4">IT Technician &amp; Network Engineer</p>')
    .replace(
      /(\s)(src|href)="(?![a-z][a-z0-9+.-]*:|#|\/)([^"]+)"/gi,
      '$1$2="/$3"'
    );
}

export default function RestoredHome({ lang = "en" }) {
  const safeLang = lang === "hy" || lang === "ru" ? lang : "en";
  const langIndex = Object.keys(paths).indexOf(safeLang);
  const t = copy[safeLang];
  const sc = SECTION_COPY[safeLang];
  const markup = getPortfolioMarkup(portfolioHtml);
  const [, content] = markup.split(/<!-- Hero Section -->[\s\S]*?<!-- About Me Section -->/);
  const [beforeResume, fromResume] = content.split(/<!-- Projects Section -->/);
  const structuredData = portfolioStructuredData(safeLang);

  return (
    <main id="main-content" className="portfolio-page" lang={safeLang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <MatrixRain />
      <PortfolioNavigation />
      <Hero />

      {/* Built Software & Engineering Ecosystem (SSR, native design tokens) */}
      <section id="software" className="official-section" aria-labelledby="software-heading">
        <div className="official-inner">
          <p className="official-kicker">{sc.swKicker}</p>
          <h2 id="software-heading" className="official-title">{sc.swTitle}</h2>
          <p className="official-sub">{sc.swSub}</p>

          <div className="official-software-grid">
            {software.map((app, i) => {
              const Icon = SOFTWARE_ICONS[i] || Server;
              return (
                <a
                  key={app.url}
                  href={app.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="official-sw-card"
                >
                  <div className="official-sw-head">
                    <span className="official-sw-icon" aria-hidden="true">
                      <Icon size={20} strokeWidth={1.8} />
                    </span>
                    <ArrowUpRight size={18} className="official-sw-arrow" aria-hidden="true" />
                  </div>
                  <h3>{app.title}</h3>
                  <p>{app[safeLang] || app.en}</p>
                  <span className="official-sw-cta">
                    {sc.swOpen} <ExternalLink size={12} aria-hidden="true" />
                  </span>
                </a>
              );
            })}
          </div>

          <h3 className="official-eco-title">
            <Globe size={16} aria-hidden="true" /> {sc.ecoTitle}
          </h3>
          <div className="official-platforms-grid">
            {platforms.map(([name, host, ...labels]) => {
              const href = "https://" + (name === "KinoArm" && safeLang === "en" ? "film.royalarm.uk/" : host);
              return (
                <a key={host} href={href} className="official-platform-link">
                  <div>
                    <strong>{name}</strong>
                    <span>{labels[langIndex] || labels[0]}</span>
                  </div>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              );
            })}
          </div>
        </div>
      </section>

      <div className="portfolio-markup" dangerouslySetInnerHTML={{ __html: beforeResume }} />

      {/* Verified Work Experience Timeline & Fortinet Certifications */}
      <section id="experience" className="official-section" aria-labelledby="experience-heading">
        <div className="official-inner">
          <p className="official-kicker">{sc.expKicker}</p>
          <h2 id="experience-heading" className="official-title">{sc.expTitle}</h2>
          <p className="official-sub">{sc.expSub}</p>

          <div className="official-exp-list">
            {roles.map(([company, start, end, ...positions]) => (
              <div key={company} className="official-exp-row">
                <span className="official-exp-date">
                  <Briefcase size={14} aria-hidden="true" />
                  {start} – {end || t.present}
                </span>
                <strong className="official-exp-company">{company}</strong>
                <span className="official-exp-role">{positions[langIndex] || positions[0]}</span>
              </div>
            ))}
          </div>

          <div className="official-exp-footer">
            <a
              href={badges}
              target="_blank"
              rel="noopener noreferrer"
              className="official-cert-badge"
            >
              <BadgeCheck size={20} aria-hidden="true" />
              <span>{sc.certLabel}</span>
              <strong>{sc.certCta} ↗</strong>
            </a>
            <div className="official-cv-links">
              <a href="/cv/en" hrefLang="en" className="official-cv-btn">
                <FileText size={15} aria-hidden="true" /> {sc.cvEn}
              </a>
              <a href="/cv/hy" hrefLang="hy" className="official-cv-btn">
                <FileText size={15} aria-hidden="true" /> {sc.cvHy}
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="portfolio-markup" dangerouslySetInnerHTML={{ __html: `<!-- Projects Section -->${fromResume}` }} />

      <SkillDepth />
      <PortfolioInteractions />
    </main>
  );
}
