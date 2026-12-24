import { notFound } from "next/navigation";
import english from "../en.json";
import armenian from "../hy.json";
import PageTranslation from "../../PageTranslation";
import PrintButton from "../PrintButton";
import "../cv.css";

const resumes = { en: english, hy: armenian };

export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(resumes).map((lang) => ({ lang }));
}

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!Object.hasOwn(resumes, lang)) notFound();
  const title = lang === "hy" ? "Սիփան Դանիելյան | ՏՏ տեխնիկ · CV" : "Sipan Danielyan | IT Technician · CV";
  const description = lang === "hy"
    ? "Սիփան Դանիելյանի աշխատանքային փորձը Mota-Engil-ում, ցանցային ճարտարագիտության հմտություններն ու Fortinet-ի հավաստագրերը։"
    : "Sipan Danielyan’s CV, including IT technician experience at Mota-Engil, network engineering, and Fortinet cybersecurity credentials.";
  const url = `/cv/${lang}`;
  return {
    title, description,
    alternates: { canonical: url, languages: { en: "/cv/en", hy: "/cv/hy" } },
    openGraph: { type: "profile", title, description, url, images: ["/assets/images/Sipan-Danielyan-2026.jpg"], locale: lang === "hy" ? "hy_AM" : "en_US" },
    twitter: { card: "summary", title, description, images: ["/assets/images/Sipan-Danielyan-2026.jpg"] },
  };
}

export default async function Resume({ params }) {
  const { lang } = await params;
  if (!Object.hasOwn(resumes, lang)) notFound();
  const { name, location, sections } = resumes[lang];
  const hy = lang === "hy";
  return (
    <main id="main-content" className="resume-sheet" lang={lang}>
      <PageTranslation fixedLanguage={lang} />
      <nav className="resume-tools" aria-label={hy ? "CV-ի գործիքներ" : "CV tools"}>
        <a href={hy ? "/hy#resume" : "/#resume"}>{hy ? "← Պորտֆոլիո" : "← Portfolio"}</a>
        <a href={hy ? "/cv/en" : "/cv/hy"} lang={hy ? "en" : "hy"}>{hy ? "English" : "Հայերեն"}</a>
        <PrintButton>{hy ? "Արտահանել PDF" : "Export PDF"}</PrintButton>
      </nav>
      <header>
        <img className="resume-portrait" src="/assets/images/Sipan-Danielyan-2026.jpg" alt="" width="566" height="775" />
        <div className="resume-intro">
          <h1>{name}</h1>
          <p>{hy ? "ՏՏ տեխնիկ · Ցանցային ինժեներ" : "IT Technician · Network Engineer"}</p>
          <p>{location}</p>
          <p><a href="mailto:RoyalArm001@gmail.com">RoyalArm001@gmail.com</a> · <a href="tel:+37491733633">+374 91 733633</a></p>
        </div>
      </header>
      <div className="resume-body">
        <nav className="resume-index" aria-label={hy ? "CV-ի բաժիններ" : "CV sections"}>
          {sections.map(({ title }, index) => <a key={title} href={`#section-${index + 1}`}>{title}</a>)}
        </nav>
        <div className="resume-sections">
          {sections.map(({ title, entries, profileLink }, index) => (
            <section key={title} id={`section-${index + 1}`}>
              <h2>{title}</h2>
              <ul>{entries.map(([subject, detail, href]) => (
                <li key={subject || detail}>
                  {href ? (
                    <a href={href}><strong>{subject}</strong><span>{href}</span></a>
                  ) : subject && <strong>{subject}</strong>}
                  {detail && <span>{detail}</span>}
                </li>
              ))}</ul>
              {profileLink && <a href={profileLink.href} rel="me">{profileLink.label}</a>}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
