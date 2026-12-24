import {
  Activity,
  ArrowUp,
  ArrowUpRight,
  BadgeCheck,
  Briefcase,
  Cctv,
  Code2,
  ExternalLink,
  FileText,
  GraduationCap,
  Headphones,
  Mail,
  MapPin,
  Network,
  Phone,
  Radar,
  Server,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import MatrixRain from "./MatrixRain";
import Hero from "./Hero";
import PortfolioNavigation from "./PortfolioNavigation";
import PortfolioInteractions from "./PortfolioInteractions";
import {
  CREDLY_URL,
  EDUCATION,
  EXPERIENCE,
  PAGE_COPY,
  SERVICES,
  SKILL_GROUPS,
  SOFTWARE_TOOLS,
} from "./engineer-data";
import { portfolioStructuredData } from "./portfolio-seo";
import "./portfolio.css";

const SW_ICONS = { ditaknet: Activity, patch: Network, explorer: Radar };
const SKILL_ICONS = { net: ShieldCheck, srv: Server, mon: Cctv, dev: Code2 };
const SVC_ICONS = { net: Network, srv: Server, mon: Activity, cctv: Cctv, sup: Headphones, tool: Terminal };

export default function RestoredHome({ lang = "hy" }) {
  const safeLang = PAGE_COPY[lang] ? lang : "hy";
  const t = PAGE_COPY[safeLang];
  const structuredData = portfolioStructuredData(safeLang);

  return (
    <main id="main-content" className="portfolio-page official-engineer" lang={safeLang} data-no-translate="">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <MatrixRain />
      <PortfolioNavigation lang={safeLang} />
      <Hero lang={safeLang} />

      <section id="software" className="official-section" aria-labelledby="software-heading">
        <div className="official-inner">
          <p className="official-kicker">{t.softwareKicker}</p>
          <h2 id="software-heading" className="official-title">{t.softwareTitle}</h2>
          <p className="official-sub">{t.softwareSub}</p>

          <div className="official-software-grid">
            {SOFTWARE_TOOLS.map((app) => {
              const Icon = SW_ICONS[app.key] || Server;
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
                    <span className="official-sw-tag">{app.tag}</span>
                  </div>
                  <h3>{app.title}</h3>
                  <p>{app[safeLang]}</p>
                  <span className="official-sw-cta">
                    {t.softwareOpen} <ExternalLink size={12} aria-hidden="true" />
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      <section id="skills" className="official-section" aria-labelledby="skills-heading">
        <div className="official-inner">
          <p className="official-kicker">{t.skillsKicker}</p>
          <h2 id="skills-heading" className="official-title">{t.skillsTitle}</h2>
          <p className="official-sub">{t.skillsSub}</p>

          <div className="official-skills-grid">
            {SKILL_GROUPS.map((group) => {
              const Icon = SKILL_ICONS[group.key] || Server;
              const info = group[safeLang];
              return (
                <article key={group.key} className="official-skill-card">
                  <div className="official-skill-head">
                    <span className="official-sw-icon" aria-hidden="true">
                      <Icon size={20} strokeWidth={1.8} />
                    </span>
                    <h3>{info.title}</h3>
                  </div>
                  <p>{info.desc}</p>
                  <ul className="official-chips">
                    {group.items.map((chip) => (
                      <li key={chip}>{chip}</li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="experience" className="official-section" aria-labelledby="experience-heading">
        <div className="official-inner">
          <p className="official-kicker">{t.expKicker}</p>
          <h2 id="experience-heading" className="official-title">{t.expTitle}</h2>

          <div className="official-exp-list">
            {EXPERIENCE.map((item) => (
              <div key={item.company} className="official-exp-row">
                <span className="official-exp-date">
                  <Briefcase size={14} aria-hidden="true" />
                  {item.period[safeLang]}
                </span>
                <strong className="official-exp-company">{item.company}</strong>
                <span className="official-exp-role">{item.role[safeLang]}</span>
              </div>
            ))}
          </div>

          <div className="official-edu-grid">
            {EDUCATION.map((edu) => (
              <div key={edu.title} className="official-edu-item">
                <GraduationCap size={18} aria-hidden="true" />
                <div>
                  <strong>{edu.title}</strong>
                  <span>{edu[safeLang]}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="official-exp-footer">
            <a
              href={CREDLY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="official-cert-badge"
            >
              <BadgeCheck size={20} aria-hidden="true" />
              <span>{t.certText}</span>
              <strong>{t.certCta} ↗</strong>
            </a>
            <div className="official-cv-links">
              <a href="/cv/hy" hrefLang="hy" className="official-cv-btn">
                <FileText size={15} aria-hidden="true" /> {t.cvHy}
              </a>
              <a href="/cv/en" hrefLang="en" className="official-cv-btn">
                <FileText size={15} aria-hidden="true" /> {t.cvEn}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="services" className="official-section" aria-labelledby="services-heading">
        <div className="official-inner">
          <p className="official-kicker">{t.servicesKicker}</p>
          <h2 id="services-heading" className="official-title">{t.servicesTitle}</h2>
          <p className="official-sub">{t.servicesSub}</p>

          <div className="official-services-grid">
            {SERVICES.map((svc) => {
              const Icon = SVC_ICONS[svc.key] || Server;
              const info = svc[safeLang];
              return (
                <article key={svc.key} className="official-svc-card">
                  <span className="official-sw-icon" aria-hidden="true">
                    <Icon size={19} strokeWidth={1.8} />
                  </span>
                  <h3>{info.title}</h3>
                  <p>{info.desc}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="contact" className="official-section" aria-labelledby="contact-heading">
        <div className="official-inner">
          <p className="official-kicker">{t.contactKicker}</p>
          <h2 id="contact-heading" className="official-title">{t.contactTitle}</h2>
          <p className="official-sub">{t.contactSub}</p>

          <div className="official-contact-card">
            <div className="official-contact-items">
              <a href="mailto:royalarm001@gmail.com">
                <Mail size={18} aria-hidden="true" />
                <span>royalarm001@gmail.com</span>
              </a>
              <a href="tel:+37491733633">
                <Phone size={18} aria-hidden="true" />
                <span>+374 91 733633</span>
              </a>
              <span className="official-contact-loc">
                <MapPin size={18} aria-hidden="true" />
                <span>{t.city}</span>
              </span>
            </div>

            <div className="official-contact-actions">
              <a href="/service-request" className="official-primary-btn">
                {t.contactBtn} <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              <a href="https://it.royalarm.uk/" className="official-cv-btn">
                {t.contactPlatform}
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="official-footer">
        <div className="official-inner official-footer-row">
          <div>
            <strong>{t.name}</strong>
            <span>{t.footerRole}</span>
          </div>
          <a href="#home" className="official-top-link">
            {t.top} <ArrowUp size={15} aria-hidden="true" />
          </a>
        </div>
      </footer>

      <PortfolioInteractions />
    </main>
  );
}
