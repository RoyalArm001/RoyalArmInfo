import type { WelcomeLang } from "../welcome/WelcomeHeader";

// Connected existing professional portrait asset (zero invented media).
export const PROFILE_PORTRAIT_SRC: string | null = "/assets/images/Sipan-Danielyan-2026.jpg";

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

// Technical keywords highlighted in turquoise inside the typewriter biography.
export const PROFILE_HIGHLIGHT_TERMS: string[] = [
  "ՏՏ ենթակառուցվածքների",
  "ցանցերի",
  "վեբ ծրագրավորող",
  "ցանցային",
  "սերվերային",
  "համակարգային ադմինիստրացիան",
  "վիրտուալիզացիան",
  "հեռահար հասանելիության",
  "վեբ մշակումը",
  "ավտոմատացված",
  "IT Infrastructure",
  "Network Specialist",
  "Web Developer",
  "systems administration",
  "virtualization",
  "remote access",
  "web development",
  "ИТ-инфраструктуре",
  "сетям",
  "веб-разработчик",
  "системное администрирование",
  "виртуализацию",
  "удаленного доступа",
  "веб-разработку",
];

export type InfoCardIcon = "network" | "server" | "layers" | "code" | "shield";

export interface ProfileInfoCard {
  id: string;
  icon: InfoCardIcon;
  title: Record<WelcomeLang, string>;
  subtitle: Record<WelcomeLang, string>;
}

export const PROFILE_INFO_CARDS: ProfileInfoCard[] = [
  {
    id: "networking",
    icon: "network",
    title: {
      hy: "Ցանցային ենթակառուցվածք",
      en: "Networking",
      ru: "Сетевая инфраструктура",
    },
    subtitle: {
      hy: "VLAN · Routing · Switching · MikroTik · UniFi",
      en: "VLAN · Routing · Switching · MikroTik · UniFi",
      ru: "VLAN · Маршрутизация · MikroTik · UniFi",
    },
  },
  {
    id: "sysadmin",
    icon: "server",
    title: {
      hy: "Համակարգային ադմինիստրացիա",
      en: "System Administration",
      ru: "Системное администрирование",
    },
    subtitle: {
      hy: "Linux · Windows Server · Active Directory",
      en: "Linux · Windows Server · Active Directory",
      ru: "Linux · Windows Server · Active Directory",
    },
  },
  {
    id: "virtualization",
    icon: "layers",
    title: {
      hy: "Վիրտուալիզացիա",
      en: "Virtualization",
      ru: "Виртуализация",
    },
    subtitle: {
      hy: "Proxmox · TrueNAS · Docker Containers",
      en: "Proxmox · TrueNAS · Docker Containers",
      ru: "Proxmox · TrueNAS · Docker-контейнеры",
    },
  },
  {
    id: "webdev",
    icon: "code",
    title: {
      hy: "Վեբ ծրագրավորում",
      en: "Web Development",
      ru: "Веб-разработка",
    },
    subtitle: {
      hy: "TypeScript · Next.js · PHP · MySQL · REST API",
      en: "TypeScript · Next.js · PHP · MySQL · REST API",
      ru: "TypeScript · Next.js · PHP · MySQL · REST API",
    },
  },
  {
    id: "security",
    icon: "shield",
    title: {
      hy: "VPN և անվտանգություն",
      en: "VPN & Security",
      ru: "VPN и безопасность",
    },
    subtitle: {
      hy: "Firewall · Tailscale · Remote Access · Cloudflare",
      en: "Firewall · Tailscale · Remote Access · Cloudflare",
      ru: "Firewall · Tailscale · Удаленный доступ · Cloudflare",
    },
  },
];

export const PROFILE_UI: Record<
  WelcomeLang,
  {
    whoAmI: string;
    coreDomains: string;
    roleLine: string;
    location: string;
    status: string;
    activeBadge: string;
    subject: string;
    sectionAria: string;
    domainsAria: string;
  }
> = {
  hy: {
    whoAmI: "ԻՄ ՄԱՍԻՆ",
    coreDomains: "ՀԻՄՆԱԿԱՆ ՈԼՈՐՏՆԵՐ",
    roleLine: "ՏՏ ենթակառուցվածքների և ցանցերի մասնագետ · Վեբ ծրագրավորող",
    location: "Հայաստան",
    status: "ԱԿՏԻՎ",
    activeBadge: "ԱԿՏԻՎ",
    subject: "Ս. ԴԱՆԻԵԼՅԱՆ",
    sectionAria: "Անձնական պրոֆիլ",
    domainsAria: "Մասնագիտական ոլորտներ",
  },
  en: {
    whoAmI: "WHO_AM_I",
    coreDomains: "CORE_DOMAINS",
    roleLine: "IT Infrastructure & Network Specialist · Web Developer",
    location: "Armenia",
    status: "ONLINE",
    activeBadge: "ACTIVE",
    subject: "S. DANIELYAN",
    sectionAria: "Personal profile",
    domainsAria: "Professional domains",
  },
  ru: {
    whoAmI: "ОБО МНЕ",
    coreDomains: "КЛЮЧЕВЫЕ НАПРАВЛЕНИЯ",
    roleLine: "Специалист по ИТ-инфраструктуре и сетям · Веб-разработчик",
    location: "Армения",
    status: "ОНЛАЙН",
    activeBadge: "АКТИВЕН",
    subject: "С. ДАНИЕЛЯН",
    sectionAria: "Личный профиль",
    domainsAria: "Профессиональные направления",
  },
};

export const INFO_FIELDS = {
  role: "IT Infrastructure & Network Specialist",
  development: "Web Developer",
  location: "Armenia",
  status: "ONLINE",
} as const;
