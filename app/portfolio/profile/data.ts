import type { WelcomeLang } from "../welcome/WelcomeHeader";

// Editable portrait slot — replace null with your photo path (e.g. "/assets/images/portrait.jpg").
export const PROFILE_PORTRAIT_SRC: string | null = null;

export const PROFILE_NAME: Record<WelcomeLang, string> = {
  hy: "Սիպան Դանիելյան",
  en: "Sipan Danielyan",
  ru: "Сипан Даниелян",
};

// Editable, concise biography without invented years, employers, or achievements.
export const PROFILE_BIO: Record<WelcomeLang, string[]> = {
  hy: [
    "Ես ՏՏ ենթակառուցվածքների և ցանցերի մասնագետ եմ ու վեբ ծրագրավորող։ Աշխատում եմ կայուն, անվտանգ և կառավարվող ցանցային ու սերվերային միջավայրերի նախագծման, կարգավորման և սպասարկման ուղղությամբ։",
    "Համադրում եմ համակարգային ադմինիստրացիան, վիրտուալիզացիան, հեռահար հասանելիության լուծումները և վեբ մշակումը՝ գործնական տեխնիկական լուծումներ ու ավտոմատացված աշխատանքային համակարգեր ստեղծելու համար։",
  ],
  en: [
    "I am an IT Infrastructure & Network Specialist and Web Developer focused on designing, configuring, and maintaining reliable, secure, and manageable network and server environments.",
    "I combine systems administration, virtualization, remote access solutions, and web development to build practical technical tools and streamlined infrastructure workflows.",
  ],
  ru: [
    "Я специалист по ИТ-инфраструктуре и сетям, а также веб-разработчик. Занимаюсь проектированием, настройкой и сопровождением надежных, защищенных и управляемых сетевых и серверных сред.",
    "Сочетаю системное администрирование, виртуализацию, решения удаленного доступа и веб-разработку для создания практичных технических инструментов и автоматизированных процессов.",
  ],
};

export const SPECIALIZATIONS = [
  "Network Infrastructure",
  "Server Administration",
  "Virtualization",
  "VPN & Remote Access",
  "Web Development",
  "IT Automation",
] as const;

export const INFO_FIELDS = {
  role: "IT Infrastructure & Network Specialist",
  development: "Web Developer",
  location: "Armenia",
  status: "ONLINE",
} as const;
