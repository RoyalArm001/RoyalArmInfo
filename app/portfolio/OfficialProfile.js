import { ArrowDown, ArrowUpRight, ArrowUp, MapPin, FileText, Network, Server, Cctv, CodeXml, Mail, Phone, BadgeCheck } from "lucide-react";
import { copy, software, platforms, roles, portrait, badges, paths } from "./profile";
import { profileGraph } from "./seo";
import ProfileNav from "./ProfileNav";
import Diagram from "./Diagram";
import "./profile.css";

const skills = [
  [Network, "MikroTik · FortiGate · UniFi · Aruba · VLAN · VPN"],
  [Server, "Windows Server · Active Directory · Linux · Proxmox VE · TrueNAS · Nextcloud"],
  [Cctv, "Zabbix · Hikvision · Dahua · Nagios · Netdata"],
  [CodeXml, "C# · .NET · JavaScript · Next.js · Docker"],
];

export default function Profile({ lang }) {
  const t = copy[lang];
  const index = Object.keys(paths).indexOf(lang);
  const cv = lang === "hy" ? "/cv/hy" : "/cv/en";
  return (
    <div className="sd portfolio-page" data-profile-page lang={lang}>
      <span id="home" aria-hidden="true" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profileGraph(lang)).replace(/</g, "\\u003c") }} />
      <ProfileNav lang={lang} labels={t.nav} languageLabel={t.lang} />
      <main id="main-content" className="sd-wrap">
        <section className="sd-hero" id="about">
          <div className="sd-intro">
            <div className="sd-location"><MapPin size={15} />{t.city}</div>
            <h1>{t.name.split(" ")[0]} <br />{t.name.split(" ")[1]}<span>.</span></h1>
            <p className="sd-role">{t.role}</p>
            <p className="sd-copy">{t.intro}</p>
            <div className="sd-actions">
              <a className="sd-button" href="#projects">{t.view}<ArrowDown size={18} /></a>
              <a className="sd-button sd-outline" href={cv}><FileText size={17} />{t.cv}</a>
            </div>
          </div>
          <figure className="sd-photo">
            <svg viewBox="0 0 540 510" className="sd-traces" fill="none" aria-hidden="true">
              <g stroke="currentColor" strokeWidth="1.2">
                <path d="M6 180h46l66-66h220L439 13h68M21 200h44l66-66h195L427 33h88"/>
                <path d="M18 435h58l43-43h265l75-75h70M8 459h81l45-45h260l75-75h45"/>
                <path d="M362 488h90l64-64v-26M10 300h35l62 62"/>
              </g>
              {[[6,180],[21,200],[507,13],[515,33],[18,435],[8,459],[529,317],[514,339],[516,398],[10,300]].map(([x,y]) =>
                <circle key={x} fill="currentColor" cx={x} cy={y} r="3.3" />)}
            </svg>
            <img src={portrait} width="566" height="775" fetchPriority="high" alt={t.name} />
          </figure>
        </section>

        <section id="projects" className="sd-section">
          <h2><span>01</span>{t.tools}</h2>
          <div className="sd-cards">
            {software.map((app, i) => <a className="sd-card" key={app.url} href={app.url}>
              <Diagram variant={i} />
              <div><h3>{app.title}<ArrowUpRight size={21} /></h3><p>{app[lang]}</p></div>
            </a>)}
          </div>
          <h3 className="sd-sub">{t.sites}</h3>
          <div className="sd-links">
            {platforms.map(([name, host, ...labels]) =>
              <a href={"https://" + (name === "KinoArm" && lang === "en" ? "film.royalarm.uk/" : host)} key={host}>
                <div><strong>{name}</strong><p>{labels[index]}</p></div><ArrowUpRight size={18} />
              </a>)}
          </div>
        </section>

        <section id="resume" className="sd-section">
          <h2><span>02</span>{t.exp}</h2>
          {roles.map(([company, start, end, ...positions]) =>
            <div className="sd-row" key={company}>
              <span>{start} – {end || t.present}</span>
              <h3>{company}</h3><p>{positions[index]}</p>
            </div>)}
          <div className="sd-actions">
            {["hy","en"].map(l => <a key={l} href={"/cv/"+l} className="sd-button sd-outline" hrefLang={l}><FileText size={17} />CV · {l === "en" ? "English" : "Հայերեն"}</a>)}
          </div>
        </section>

        <section id="skills" className="sd-section">
          <h2><span>03</span>{t.skills}</h2>
          <div className="sd-skills">
            {skills.map(([Icon, text], i) => <div key={text}>
              <Icon size={27} strokeWidth={1.6} />
              <div><h3>{t.areas[i]}</h3><p>{text}</p></div>
            </div>)}
          </div>
          <a href={badges} className="sd-badge"><BadgeCheck size={22} /> Fortinet NSE 1, 2, 3 <span>{t.cert} ↗</span></a>
        </section>

        <section id="contact" className="sd-section">
          <span id="services" />
          <h2><span>04</span>{t.contact}</h2>
          <div className="sd-contact">
            <a href="mailto:royalarm001@gmail.com"><Mail size={20} />royalarm001@gmail.com</a>
            <a href="tel:+37491733633"><Phone size={20} />+374 91 733633</a>
            <a className="sd-button" href="/service-request">{t.service}<ArrowUpRight size={18} /></a>
          </div>
        </section>
      </main>
      <footer className="sd-wrap"><span>© {t.name}</span><a href="#home">{t.top} <ArrowUp size={15}/></a></footer>
    </div>
  );
}
