import type {
  ContactChannel,
  Lang,
  Localized,
  ProjectCategoryId,
  ProjectItem,
  SectionId,
  ServiceItem,
  SkillGroup,
  TopologyDevice,
  TopologyLink,
} from "./types";

export const BASE_URL = "https://www.royalarm.uk";
export const PORTRAIT = "/assets/images/Sipan-Danielyan-2026.jpg";

// Editable profile constants — update contact placeholders when ready.
export const PROFILE = {
  fullName: "Sipan Danielyan",
  displayName: {
    hy: "ՍԻՊԱՆ ԴԱՆԻԵԼՅԱՆ",
    en: "SIPAN DANIELYAN",
    ru: "СИПАН ДАНИЕЛЯН",
  } satisfies Localized,
  monogram: "SD",
  location: {
    hy: "Հայաստան",
    en: "Armenia",
    ru: "Армения",
  } satisfies Localized,
  role: {
    hy: "ՏՏ ենթակառուցվածքի և ցանցերի մասնագետ | Վեբ ծրագրավորող",
    en: "IT Infrastructure & Network Specialist | Web Developer",
    ru: "Специалист по ИТ-инфраструктуре и сетям | Веб-разработчик",
  } satisfies Localized,
  cvUrls: {
    hy: "/cv/hy",
    en: "/cv/en",
    ru: "/cv/en",
  } satisfies Record<Lang, string>,
  email: "royalarm001@gmail.com",
  github: "https://github.com/RoyalArm001",
  linkedinPlaceholder: "https://www.linkedin.com/in/your-profile",
  telegramPlaceholder: "https://t.me/your_username",
};

export const ROUTE_PATHS: Record<Lang, string> = {
  en: "/",
  hy: "/hy",
  ru: "/ru",
};

export const HREFLANG_MAP: Record<string, string> = {
  en: BASE_URL + "/en",
  hy: BASE_URL + "/hy",
  ru: BASE_URL + "/ru",
  "x-default": BASE_URL + "/",
};

export const NAV_ITEMS: { id: SectionId; label: string; aria: Localized }[] = [
  { id: "home", label: "01_HOME", aria: { hy: "Գլխավոր", en: "Home", ru: "Главная" } },
  { id: "about", label: "02_ABOUT", aria: { hy: "Մասին", en: "About", ru: "О себе" } },
  { id: "projects", label: "03_PROJECTS", aria: { hy: "Նախագծեր", en: "Projects", ru: "Проекты" } },
  {
    id: "infrastructure",
    label: "04_INFRASTRUCTURE",
    aria: { hy: "Ենթակառուցվածք", en: "Infrastructure", ru: "Инфраструктура" },
  },
  { id: "stack", label: "05_STACK", aria: { hy: "Հմտություններ", en: "Stack", ru: "Стек" } },
  { id: "contact", label: "06_CONTACT", aria: { hy: "Կապ", en: "Contact", ru: "Контакты" } },
];

export const PROJECT_CATEGORIES: { id: ProjectCategoryId; label: Localized }[] = [
  { id: "all", label: { hy: "Բոլորը", en: "All", ru: "Все" } },
  {
    id: "network-infrastructure",
    label: { hy: "Ցանցային ենթակառուցվածք", en: "Network Infrastructure", ru: "Сетевая инфраструктура" },
  },
  {
    id: "enterprise-it",
    label: { hy: "Կորպորատիվ ՏՏ համակարգեր", en: "Enterprise IT Systems", ru: "Корпоративные ИТ-системы" },
  },
  {
    id: "virtualization",
    label: { hy: "Սերվերների վիրտուալիզացիա", en: "Server Virtualization", ru: "Виртуализация серверов" },
  },
  {
    id: "vpn-remote",
    label: { hy: "VPN և հեռակա մուտք", en: "VPN & Remote Access", ru: "VPN и удалённый доступ" },
  },
  {
    id: "web-development",
    label: { hy: "Վեբ մշակում", en: "Web Development", ru: "Веб-разработка" },
  },
  {
    id: "network-automation",
    label: { hy: "Ցանցի ավտոմատացում", en: "Network Automation", ru: "Автоматизация сетей" },
  },
  {
    id: "cloud-infrastructure",
    label: { hy: "Ամպային ենթակառուցվածք", en: "Cloud Infrastructure", ru: "Облачная инфраструктура" },
  },
  {
    id: "it-security",
    label: { hy: "ՏՏ անվտանգություն", en: "IT Security", ru: "ИТ-безопасность" },
  },
];

// Editable case-study templates — replace placeholders with real project details.
export const PROJECTS: ProjectItem[] = [
  {
    id: "network-infrastructure-template",
    code: "PRJ-01",
    category: "network-infrastructure",
    blueprint: "topology",
    statusLabel: { hy: "ԽՄԲԱԳՐՎՈՂ ՇԱԲԼՈՆ", en: "EDITABLE TEMPLATE", ru: "ШАБЛОН ДЛЯ РЕДАКТИРОВАНИЯ" },
    title: {
      hy: "Բազմա-VLAN ցանցային ճարտարապետություն",
      en: "Segmented Multi-VLAN Network Blueprint",
      ru: "Сегментированная multi-VLAN архитектура",
    },
    summary: {
      hy: "Տեղապահ նախագծի նկարագրություն՝ գրասենյակային LAN/Wi-Fi սեգմենտավորում, VLAN-եր, trunk միացումներ և կառավարման մուտքի բաժանում։",
      en: "Editable case-study placeholder covering office LAN/Wi-Fi segmentation, VLAN planning, trunk ports, and isolated management traffic.",
      ru: "Редактируемый шаблон кейса: сегментация офисного LAN/Wi-Fi, планирование VLAN, транковые порты и изоляция сети управления.",
    },
    stack: ["MikroTik", "UniFi", "VLAN", "Routing & Switching"],
    caseStudy: {
      scope: {
        hy: "[Տեղապահ] Նշեք իրական խնդիրը, հասանելի օբյեկտի կառուցվածքը և ցանցի սեգմենտների պահանջները։",
        en: "[Placeholder] Describe the real environment, traffic isolation goals, and operational requirements.",
        ru: "[Шаблон] Опишите реальную задачу, требования к изоляции трафика и структуру площадки.",
      },
      architecture: {
        hy: "[Տեղապահ] Ավելացրեք երթուղավորման, VLAN ID-ների, uplink-ների և անխափանության սխեմայի մանրամասները։",
        en: "[Placeholder] Document the routing model, VLAN layout, uplink trunks, and redundancy design.",
        ru: "[Шаблон] Добавьте схему маршрутизации, VLAN ID, uplink-каналы и модель резервирования.",
      },
      components: {
        hy: ["Երթուղիչ / միջնացանցային gateway", "Կառավարվող L2/L3 կոմուտատորներ", "UniFi Wi-Fi հասանելիության կետեր"],
        en: ["Core router / inter-VLAN gateway", "Managed L2/L3 switches", "UniFi wireless access layer"],
        ru: ["Центральный маршрутизатор / шлюз", "Управляемые коммутаторы L2/L3", "Беспроводная сеть UniFi"],
      },
      deliverables: {
        hy: ["IP և VLAN փաստաթղթավորում", "Սարքերի կոնֆիգուրացիայի պահուստային պատճեններ", "Դիտարկման և սպասարկման ուղեցույց"],
        en: ["IP & VLAN addressing map", "Configuration backups", "Handover runbook"],
        ru: ["План адресации IP и VLAN", "Резервные копии конфигураций", "Инструкция по обслуживанию"],
      },
    },
  },
  {
    id: "enterprise-it-template",
    code: "PRJ-02",
    category: "enterprise-it",
    blueprint: "rack",
    statusLabel: { hy: "ԽՄԲԱԳՐՎՈՂ ՇԱԲԼՈՆ", en: "EDITABLE TEMPLATE", ru: "ШАБЛОН ДЛЯ РЕДАКТИРОВАНИЯ" },
    title: {
      hy: "Կորպորատիվ դոմեյն և ծառայությունների միջավայր",
      en: "Enterprise Directory & Workstation Standards",
      ru: "Корпоративный домен и стандарты рабочих мест",
    },
    summary: {
      hy: "Տեղապահ նախագիծ՝ Windows Server, Active Directory, Group Policy, DNS/DHCP կազմակերպում և աշխատակայանների միասնական կառավարում։",
      en: "Editable placeholder for Windows Server, Active Directory, Group Policy baselines, DNS/DHCP coordination, and workstation onboarding.",
      ru: "Шаблон кейса: Windows Server, Active Directory, политики GPO, координация DNS/DHCP и стандартизация рабочих станций.",
    },
    stack: ["Windows Server", "Active Directory", "Linux", "TCP/IP"],
    caseStudy: {
      scope: {
        hy: "[Տեղապահ] Լրացրեք թիմի/բաժինների իրական մուտքային իրավունքների և աշխատակայանների կառավարման պահանջները։",
        en: "[Placeholder] Outline actual directory structure goals, access roles, and administrative workflows.",
        ru: "[Шаблон] Укажите реальную структуру подразделений, права доступа и административные задачи.",
      },
      architecture: {
        hy: "[Տեղապահ] Նկարագրեք OU ծառը, անվտանգության խմբերը, DNS/DHCP կարգավորումները և պահուստային պլանը։",
        en: "[Placeholder] Detail the OU hierarchy, security groups, DNS/DHCP layout, and recovery workflow.",
        ru: "[Шаблон] Опишите иерархию OU, группы безопасности, DNS/DHCP и план восстановления.",
      },
      components: {
        hy: ["Active Directory և DNS/DHCP", "Group Policy հիմնական քաղաքականություններ", "Փաստաթղթավորված մուտքի դերեր"],
        en: ["Active Directory & DNS/DHCP", "Group Policy baselines", "Role-based access groups"],
        ru: ["Active Directory и DNS/DHCP", "Базовые политики Group Policy", "Ролевые группы доступа"],
      },
      deliverables: {
        hy: ["OU և քաղաքականությունների ցուցակ", "Օգտատիրոջ ընդունման/անջատման չեկլիստ", "Սպասարկման գրանցամատյան"],
        en: ["OU & policy inventory", "Onboarding/offboarding checklist", "Maintenance notes"],
        ru: ["Реестр OU и политик", "Чек-лист подключения/отключения", "Журнал обслуживания"],
      },
    },
  },
  {
    id: "virtualization-template",
    code: "PRJ-03",
    category: "virtualization",
    blueprint: "cluster",
    statusLabel: { hy: "ԽՄԲԱԳՐՎՈՂ ՇԱԲԼՈՆ", en: "EDITABLE TEMPLATE", ru: "ШАБЛОН ДЛЯ РЕДАКТИРОВАНИЯ" },
    title: {
      hy: "Proxmox և TrueNAS վիրտուալիզացիոն հարթակ",
      en: "Proxmox & TrueNAS Virtualization Stack",
      ru: "Платформа виртуализации Proxmox и TrueNAS",
    },
    summary: {
      hy: "Տեղապահ նախագիծ՝ VM/LXC կոնսոլիդացիա, ZFS պահոցներ, snapshot-եր և վերականգնման փորձարկումների կազմակերպում։",
      en: "Editable placeholder for consolidating workloads onto Proxmox VE with TrueNAS ZFS datasets, snapshots, and structured backups.",
      ru: "Шаблон кейса: консолидация сервисов в Proxmox VE с хранилищем TrueNAS (ZFS), снимками и резервным копированием.",
    },
    stack: ["Proxmox", "TrueNAS", "Linux", "Docker"],
    caseStudy: {
      scope: {
        hy: "[Տեղապահ] Նշեք վիրտուալ մեքենաների քանակի կամ ռեսուրսների իրական սահմանափակումները (առանց հորինված թվերի)։",
        en: "[Placeholder] Insert real workload consolidation goals and storage reliability requirements.",
        ru: "[Шаблон] Добавьте реальные цели консолидации нагрузок и требования к надёжности хранения.",
      },
      architecture: {
        hy: "[Տեղապահ] Նկարագրեք compute հանգույցները, պահոցային dataset-երը, VLAN bridge-երը և snapshot գրաֆիկը։",
        en: "[Placeholder] Document hypervisor bridges, storage datasets, replication paths, and snapshot schedules.",
        ru: "[Шаблон] Опишите мосты гипервизора, датасеты СХД, репликацию и расписание снимков.",
      },
      components: {
        hy: ["Proxmox VM / LXC ծառայություններ", "TrueNAS ZFS pool և share-եր", "Backup և restore թեստավորում"],
        en: ["Proxmox VM / LXC guests", "TrueNAS ZFS pools & shares", "Scheduled backup verification"],
        ru: ["Гостевые VM / LXC в Proxmox", "Пулы ZFS и шары TrueNAS", "Проверка резервного копирования"],
      },
      deliverables: {
        hy: ["Ռեսուրսների քարտեզ", "Վերականգնման ընթացակարգ", "Թարմացումների պլան"],
        en: ["Resource map", "Disaster recovery procedure", "Patching schedule"],
        ru: ["Карта ресурсов", "Порядок восстановления", "График обновлений"],
      },
    },
  },
  {
    id: "vpn-remote-template",
    code: "PRJ-04",
    category: "vpn-remote",
    blueprint: "tunnel",
    statusLabel: { hy: "ԽՄԲԱԳՐՎՈՂ ՇԱԲԼՈՆ", en: "EDITABLE TEMPLATE", ru: "ШАБЛОН ДЛЯ РЕДАКТИРОВАНИЯ" },
    title: {
      hy: "Անվտանգ հեռակա մուտք և Tailscale/VPN mesh",
      en: "Zero-Exposure VPN & Tailscale Remote Access",
      ru: "Защищённый удалённый доступ VPN и Tailscale",
    },
    summary: {
      hy: "Տեղապահ նախագիծ՝ վարչական պորտերը հանրային ինտերնետից փակելու և վերահսկվող VPN/Tailscale հեռակա մուտքի սխեմա։",
      en: "Editable placeholder for replacing open management ports with encrypted VPN tunnels and identity-scoped Tailscale ACLs.",
      ru: "Шаблон кейса: отказ от открытых портов управления в пользу шифрованных VPN-туннелей и ACL в Tailscale.",
    },
    stack: ["VPN", "Tailscale", "MikroTik", "Linux"],
    caseStudy: {
      scope: {
        hy: "[Տեղապահ] Նկարագրեք հեռակա կառավարման իրական սցենարները և մասնագետների մուտքի սահմանները։",
        en: "[Placeholder] Specify who needs remote access, to which internal subnets, and under what policy.",
        ru: "[Шаблон] Укажите реальные сценарии удалённого доступа и границы разрешённых подсетей.",
      },
      architecture: {
        hy: "[Տեղապահ] Ներառեք site-to-site թունելների, subnet router-ների և ACL կանոնների կառուցվածքը։",
        en: "[Placeholder] Add details on tunnel topology, subnet routers, split-DNS, and access control lists.",
        ru: "[Шаблон] Опишите топологию туннелей, subnet-роутеры, split-DNS и правила ACL.",
      },
      components: {
        hy: ["Կոդավորված VPN gateway / mesh", "Առանձին management VLAN", "Մուտքի գրանցամատյաններ"],
        en: ["Encrypted VPN gateway / mesh", "Isolated management VLAN", "Access audit logs"],
        ru: ["Шифрованный VPN-шлюз / mesh", "Изолированный management VLAN", "Журналы доступа"],
      },
      deliverables: {
        hy: ["ACL կանոնների ցուցակ", "Սարքերի միացման ուղեցույց", "Անջատման ընթացակարգ"],
        en: ["ACL policy table", "Client onboarding guide", "Key revocation steps"],
        ru: ["Таблица политик ACL", "Инструкция подключения клиентов", "Порядок отзыва ключей"],
      },
    },
  },
  {
    id: "web-development-template",
    code: "PRJ-05",
    category: "web-development",
    blueprint: "dashboard",
    statusLabel: { hy: "ԽՄԲԱԳՐՎՈՂ ՇԱԲԼՈՆ", en: "EDITABLE TEMPLATE", ru: "ШАБЛОН ДЛЯ РЕДАКТИРОВАНИЯ" },
    title: {
      hy: "Ներքին ՏՏ վեբ վահանակ և API ծառայություն",
      en: "Internal IT Operations Web Portal & REST API",
      ru: "Внутренний веб-портал и REST API для ИТ",
    },
    summary: {
      hy: "Տեղապահ նախագիծ՝ TypeScript, REST API և MySQL տվյալների բազայով ներքին գրանցման, կարգավիճակի և փաստաթղթավորման հարթակ։",
      en: "Editable placeholder for a responsive web portal backed by REST endpoints and MySQL for structured operational workflows.",
      ru: "Шаблон кейса: адаптивный веб-портал с REST API и MySQL для структурированных рабочих процессов ИТ.",
    },
    stack: ["TypeScript", "JavaScript", "PHP", "MySQL", "REST API"],
    caseStudy: {
      scope: {
        hy: "[Տեղապահ] Նշեք իրական ներքին վեբ գործիքը, օգտատերերի դերերը և ինտեգրումները։",
        en: "[Placeholder] Replace with actual portal goals, user roles, and external/internal API integrations.",
        ru: "[Шаблон] Замените на реальные цели портала, роли пользователей и интеграции API.",
      },
      architecture: {
        hy: "[Տեղապահ] Նկարագրեք frontend-ը, REST API շերտը, բազայի աղյուսակները և տեղադրման հոսքը։",
        en: "[Placeholder] Detail the frontend architecture, API schema, relational database tables, and deployment flow.",
        ru: "[Шаблон] Опишите архитектуру фронтенда, схему API, таблицы БД и процесс публикации.",
      },
      components: {
        hy: ["Ադապտիվ UI վահանակ", "Պաշտպանված REST endpoint-եր", "MySQL տվյալների պահպանում"],
        en: ["Responsive UI workspace", "Authenticated REST endpoints", "MySQL relational schema"],
        ru: ["Адаптивный интерфейс", "Защищённые REST-эндпоинты", "Реляционная схема MySQL"],
      },
      deliverables: {
        hy: ["Կոդի repository (Git)", "API փաստաթղթավորում", "Տեղադրման ուղեցույց"],
        en: ["Git repository & structure", "API endpoint notes", "Deployment guide"],
        ru: ["Git-репозиторий", "Документация эндпоинтов", "Руководство по деплою"],
      },
    },
  },
  {
    id: "network-automation-template",
    code: "PRJ-06",
    category: "network-automation",
    blueprint: "pipeline",
    statusLabel: { hy: "ԽՄԲԱԳՐՎՈՂ ՇԱԲԼՈՆ", en: "EDITABLE TEMPLATE", ru: "ШАБЛОН ДЛЯ РЕДАКТИРОВАНИЯ" },
    title: {
      hy: "Կոնֆիգուրացիայի պահուստավորում և սկրիպտավորում",
      en: "Config Backup & Network Check Automation",
      ru: "Автоматизация бэкапов и проверок сети",
    },
    summary: {
      hy: "Տեղապահ նախագիծ՝ Python սկրիպտներով սարքերի հասանելիության ստուգում, կոնֆիգների հավաքագրում և փոփոխությունների հետևում։",
      en: "Editable placeholder for Python-based reachability checks, configuration export scripts, and Git-tracked infrastructure records.",
      ru: "Шаблон кейса: Python-скрипты проверки доступности узлов, выгрузки конфигураций и контроля изменений через Git.",
    },
    stack: ["Python", "Linux", "Git / GitHub", "REST API"],
    caseStudy: {
      scope: {
        hy: "[Տեղապահ] Լրացրեք, թե որ կրկնվող ցանցային առաջադրանքներն են ավտոմատացվել։",
        en: "[Placeholder] Describe which repetitive checks, exports, or alerts are automated in practice.",
        ru: "[Шаблон] Опишите, какие повторяющиеся проверки, выгрузки или уведомления автоматизированы.",
      },
      architecture: {
        hy: "[Տեղապահ] Նշեք գործարկման գրաֆիկը, տվյալների պահպանումը և սխալների մասին ծանուցման տրամաբանությունը։",
        en: "[Placeholder] Document scheduling, secret handling, artifact storage, and error reporting.",
        ru: "[Шаблон] Укажите расписание запуска, работу с секретами, хранение результатов и логирование ошибок.",
      },
      components: {
        hy: ["Python CLI / scheduler սկրիպտներ", "Git պատմության կառավարում", "Անվտանգ credential պահոց"],
        en: ["Python CLI / scheduled jobs", "Git-versioned outputs", "Environment-scoped secrets"],
        ru: ["Python CLI / плановые задания", "Версионирование в Git", "Секреты в окружении"],
      },
      deliverables: {
        hy: ["Ավտոմատացման սկրիպտներ", "Օգտագործման README", "Գործարկման օրինակներ"],
        en: ["Automation scripts", "Usage README", "Sample dry-run outputs"],
        ru: ["Скрипты автоматизации", "README по запуску", "Примеры тестового вывода"],
      },
    },
  },
  {
    id: "cloud-infrastructure-template",
    code: "PRJ-07",
    category: "cloud-infrastructure",
    blueprint: "edge",
    statusLabel: { hy: "ԽՄԲԱԳՐՎՈՂ ՇԱԲԼՈՆ", en: "EDITABLE TEMPLATE", ru: "ШАБЛОН ДЛЯ РЕДАКТИРОВАНИЯ" },
    title: {
      hy: "Cloudflare Edge, DNS և հանրային ծառայությունների շերտ",
      en: "Cloudflare Edge Routing, DNS & Tunnel Layer",
      ru: "Уровень Cloudflare Edge, DNS и защищённого туннеля",
    },
    summary: {
      hy: "Տեղապահ նախագիծ՝ DNS կառավարում, HTTPS/TLS պաշտպանություն, կեշավորման կանոններ և origin սերվերի պաշտպանված միացում։",
      en: "Editable placeholder for edge DNS management, TLS policies, caching rules, and protecting origin services behind Cloudflare.",
      ru: "Шаблон кейса: управление DNS, TLS-политики, правила кеширования и защита origin-сервера за Cloudflare.",
    },
    stack: ["Cloudflare", "Docker", "Linux", "Git / GitHub"],
    caseStudy: {
      scope: {
        hy: "[Տեղապահ] Լրացրեք հանրային հոսթինգի իրական դոմեյնները և հասանելիության պահանջները։",
        en: "[Placeholder] Outline the real domains, origin hosts, and edge routing goals.",
        ru: "[Шаблон] Добавьте реальные домены, origin-серверы и задачи маршрутизации на edge.",
      },
      architecture: {
        hy: "[Տեղապահ] Նկարագրեք DNS գրառումները, cache rule-երը, WAF սահմանումները և deployment հոսքը։",
        en: "[Placeholder] Document DNS layout, caching rules, TLS mode, and origin hardening.",
        ru: "[Шаблон] Опишите структуру DNS, правила кеша, режим TLS и защиту origin.",
      },
      components: {
        hy: ["Cloudflare DNS և TLS", "Կեշի և rate-limit կանոններ", "Docker / origin ծառայություններ"],
        en: ["Cloudflare DNS & TLS", "Caching & rate-limit rules", "Containerized origin services"],
        ru: ["Cloudflare DNS и TLS", "Правила кеша и ограничений", "Origin-сервисы в Docker"],
      },
      deliverables: {
        hy: ["DNS գրանցամատյան", "WAF / Cache կարգավորումների ցուցակ", "Deploy ուղեցույց"],
        en: ["DNS inventory", "Edge rule summary", "Deployment checklist"],
        ru: ["Реестр DNS", "Сводка edge-правил", "Чек-лист публикации"],
      },
    },
  },
  {
    id: "it-security-template",
    code: "PRJ-08",
    category: "it-security",
    blueprint: "shield",
    statusLabel: { hy: "ԽՄԲԱԳՐՎՈՂ ՇԱԲԼՈՆ", en: "EDITABLE TEMPLATE", ru: "ШАБЛОН ДЛЯ РЕДАКТИРОВАНИЯ" },
    title: {
      hy: "Պերիմետրի ամրապնդում և firewall քաղաքականություն",
      en: "Perimeter Hardening & Firewall Policy Baseline",
      ru: "Укрепление периметра и политики межсетевого экрана",
    },
    summary: {
      hy: "Տեղապահ նախագիծ՝ նվազագույն իրավունքների կանոններ, WAN/LAN ֆիլտրացիա, գրանցամատյանների ստուգում և սպառնալիքների մակերեսի նվազեցում։",
      en: "Editable placeholder for least-privilege firewall rules, management surface reduction, logging baselines, and routine audits.",
      ru: "Шаблон кейса: политики наименьших привилегий, сокращение поверхности атаки, логирование и регулярный аудит правил.",
    },
    stack: ["MikroTik", "OpenWrt", "VPN", "Linux"],
    caseStudy: {
      scope: {
        hy: "[Տեղապահ] Նկարագրեք ենթակառուցվածքի իրական ռիսկերը և անվտանգության գերակայությունները։",
        en: "[Placeholder] State the real hardening targets, exposed services, and audit scope.",
        ru: "[Шаблон] Укажите реальные цели укрепления, открытые сервисы и границы аудита.",
      },
      architecture: {
        hy: "[Տեղապահ] Ներառեք ingress/egress կանոնների շերտերը, management հասանելիությունը և logging ուղղությունը։",
        en: "[Placeholder] Detail ingress/egress zoning, management restrictions, and log retention plan.",
        ru: "[Шаблон] Опишите зонирование ingress/egress, ограничения доступа и схему журналирования.",
      },
      components: {
        hy: ["Default-deny firewall կանոններ", "Հյուրերի և IoT ցանցերի մեկուսացում", "Անվտանգության ստուգաթերթեր"],
        en: ["Default-deny firewall policies", "Guest & IoT isolation", "Periodic review checklists"],
        ru: ["Политики default-deny", "Изоляция гостевой и IoT сетей", "Чек-листы проверки"],
      },
      deliverables: {
        hy: ["Firewall կանոնների մատրիցա", "Հայտնաբերված ռիսկերի ամփոփում", "Ուղղումների առաջնահերթություններ"],
        en: ["Firewall rule matrix", "Risk review template", "Hardening action plan"],
        ru: ["Матрица правил firewall", "Шаблон обзора рисков", "План исправлений"],
      },
    },
  },
];

// Demonstration topology — explicitly NOT a live production network.
export const TOPOLOGY_DEVICES: TopologyDevice[] = [
  {
    id: "internet",
    label: "Internet / ISP",
    sublabel: { hy: "WAN մուտք", en: "Upstream WAN", ru: "Канал WAN" },
    zone: { hy: "Արտաքին / Edge", en: "External / Edge", ru: "Внешний / Edge" },
    icon: "globe",
    position: { x: 0, y: 195 },
    tier: "edge",
    protocols: ["IPv4 / IPv6", "DHCP / Static WAN", "DNS"],
    description: {
      hy: "Դեմո տոպոլոգիայի արտաքին կապի մուտքային կետը, որը միացնում է ցանցը պրովայդերի գծի հետ։",
      en: "Simulated upstream ISP handoff entering the perimeter edge before filtering and routing.",
      ru: "Демонстрационная точка входа провайдера перед фильтрацией и маршрутизацией на периметре.",
    },
    responsibilities: {
      hy: ["Արտաքին IP հասցեի ստացում", "Ուղեգծում դեպի Cloudflare և պերիմետր", "Կապի հասանելիության ստուգում"],
      en: ["Public uplink delivery", "Entry path toward edge proxy & perimeter", "Uplink reachability monitoring target"],
      ru: ["Подача внешнего канала", "Передача трафика к edge и периметру", "Точка проверки доступности"],
    },
    securityNotes: {
      hy: "Ոչ մի ներքին ծառայություն ուղղակիորեն չի բացվում դեպի ISP գիծ՝ առանց firewall կամ edge շերտի։",
      en: "No internal host is exposed directly on the ISP link without edge or firewall mediation.",
      ru: "Внутренние узлы не публикуются напрямую в канал провайдера без защиты периметра.",
    },
  },
  {
    id: "cloudflare",
    label: "Cloudflare",
    sublabel: { hy: "DNS / TLS / Edge", en: "DNS / TLS / Edge", ru: "DNS / TLS / Edge" },
    zone: { hy: "Արտաքին / Edge", en: "External / Edge", ru: "Внешний / Edge" },
    icon: "cloud",
    position: { x: 265, y: 40 },
    tier: "edge",
    protocols: ["HTTPS / TLS", "WAF", "Edge Cache"],
    description: {
      hy: "Հանրային վեբ դիմումների համար edge պաշտպանության, DNS կառավարման և կեշավորման ցուցադրական շերտ։",
      en: "Illustrative edge layer providing authoritative DNS, TLS termination, filtering, and caching for web apps.",
      ru: "Демонстрационный edge-слой для DNS, TLS, фильтрации и кеширования публичных веб-сервисов.",
    },
    responsibilities: {
      hy: ["DNS կառավարում և պաշտպանություն", "HTTPS / TLS վկայագրերի ապահովում", "Web տրաֆիկի կեշավորում և ֆիլտրացիա"],
      en: ["Authoritative DNS routing", "TLS edge termination", "Request filtering & caching"],
      ru: ["Управление DNS-записями", "Терминация TLS", "Фильтрация и кеширование запросов"],
    },
    securityNotes: {
      hy: "Origin սերվերների իրական IP-ները պետք է թաքցված մնան edge շերտի հետևում։",
      en: "Origin addresses stay shielded behind edge rules or encrypted outbound tunnels.",
      ru: "Адреса origin-серверов скрываются за правилами edge или защищённым туннелем.",
    },
  },
  {
    id: "firewall",
    label: "Firewall",
    sublabel: { hy: "Պերիմետրի ֆիլտր", en: "Perimeter Policy", ru: "Политики периметра" },
    zone: { hy: "Անվտանգության շերտ", en: "Security Zone", ru: "Зона безопасности" },
    icon: "shield",
    position: { x: 265, y: 195 },
    tier: "security",
    protocols: ["Stateful Inspection", "NAT", "ACL"],
    description: {
      hy: "Տրաֆիկի մուտքային և ելքային ստուգման հիմնական շերտը՝ default-deny տրամաբանությամբ։",
      en: "Illustrative packet-filtering boundary applying stateful inspection and explicit allow rules.",
      ru: "Демонстрационная граница пакетной фильтрации с проверкой состояний и явными правилами доступа.",
    },
    responsibilities: {
      hy: ["Մուտքային/ելքային հոսքերի վերահսկում", "Դրամի/VLAN զոնաների բաժանում", "Անցանկալի սկանավորումների արգելափակում"],
      en: ["Zone-to-zone policy enforcement", "NAT and egress filtering", "Logging denied traffic"],
      ru: ["Контроль потоков между зонами", "NAT и фильтрация исходящего трафика", "Логирование блокировок"],
    },
    securityNotes: {
      hy: "Կառավարման պորտերը (SSH/HTTPS) սահմանափակվում են միայն management VLAN-ով կամ VPN-ով։",
      en: "Admin interfaces are restricted strictly to management VLANs or authenticated VPN tunnels.",
      ru: "Интерфейсы управления ограничены management VLAN или VPN-доступом.",
    },
  },
  {
    id: "fortinet",
    label: "Fortinet",
    sublabel: { hy: "NGFW / Անվտանգություն", en: "NGFW / Security", ru: "NGFW / Защита" },
    zone: { hy: "Անվտանգության շերտ", en: "Security Zone", ru: "Зона безопасности" },
    icon: "flame",
    position: { x: 265, y: 345 },
    tier: "security",
    protocols: ["NGFW", "IPsec", "IPS / App Control"],
    description: {
      hy: "Կորպորատիվ մակարդակի security gateway-ի ցուցադրական հանգույց՝ զոնավորման և IPsec կապերի համար։",
      en: "Illustrative next-generation firewall node modeling security profiles, VLAN policies, and IPsec links.",
      ru: "Демонстрационный узел межсетевого экрана нового поколения для зонирования и IPsec-связей.",
    },
    responsibilities: {
      hy: ["Հավելվածային ֆիլտրացիա և զոնաներ", "Site-to-site IPsec կապեր", "Անվտանգության իրադարձությունների գրանցում"],
      en: ["Security profiles & zoning", "Site-to-site IPsec endpoints", "Event & policy logging"],
      ru: ["Профили безопасности и зоны", "Точки site-to-site IPsec", "Логирование событий"],
    },
    securityNotes: {
      hy: "Կրկնվող պոլիսների կանոնավոր աուդիտ և նվազագույն իրավունքների սկզբունք։",
      en: "Policies follow least-privilege scoping with scheduled review and config backups.",
      ru: "Применяется принцип минимальных привилегий и резервное копирование конфигураций.",
    },
  },
  {
    id: "mikrotik",
    label: "MikroTik",
    sublabel: { hy: "Core Router / VLAN", en: "Core Router / VLAN", ru: "Роутер / VLAN" },
    zone: { hy: "Միջուկային ցանց", en: "Core Routing", ru: "Ядро сети" },
    icon: "router",
    position: { x: 545, y: 195 },
    tier: "core",
    protocols: ["OSPF / Static", "802.1Q VLAN", "WireGuard"],
    description: {
      hy: "Կենտրոնական երթուղիչը՝ միջ-VLAN ուղեգծման, հերթերի, NAT-ի և ներքին VPN թունելների համար։",
      en: "Illustrative core router handling inter-VLAN gateways, routing tables, bandwidth queues, and VPN links.",
      ru: "Демонстрационный центральный маршрутизатор: шлюзы VLAN, маршрутизация, очереди и VPN.",
    },
    responsibilities: {
      hy: ["Inter-VLAN երթուղավորում և DHCP", "Հոսքերի բաշխում և failover", "Սարքերի կառավարման հստակ սահմանում"],
      en: ["Inter-VLAN gateway & DHCP pools", "Multi-WAN routing / policy tables", "WireGuard peer termination"],
      ru: ["Шлюзы VLAN и пулы DHCP", "Маршрутизация и failover", "Терминация WireGuard"],
    },
    securityNotes: {
      hy: "Winbox/SSH ծառայությունները սահմանափակված են հատուկ հասցեների ցուցակով։",
      en: "Winbox/SSH access disabled on WAN and scoped via interface and address lists.",
      ru: "Доступ Winbox/SSH отключён на WAN и ограничен списками интерфейсов и адресов.",
    },
  },
  {
    id: "vpn",
    label: "VPN / Tailscale",
    sublabel: { hy: "Կոդավորված մուտք", en: "Encrypted Mesh", ru: "Шифрованный доступ" },
    zone: { hy: "Միջուկային ցանց", en: "Core Routing", ru: "Ядро сети" },
    icon: "lock",
    position: { x: 545, y: 40 },
    tier: "security",
    protocols: ["WireGuard", "Tailscale ACL", "Subnet Router"],
    description: {
      hy: "Անվտանգ հեռակա մուտքի ցուցադրական շերտ՝ վարչական համակարգերի և ներքին սերվերների հետ աշխատելու համար։",
      en: "Illustrative overlay VPN layer enabling authenticated remote admin access without public port forwards.",
      ru: "Демонстрационный VPN-слой для защищённого удалённого администрирования без проброса портов.",
    },
    responsibilities: {
      hy: ["Հեռակա մասնագետների նույնականացում", "ACL-ով սահմանափակված subnet հասանելիություն", "Գաղտնի կառավարման կապուղի"],
      en: ["Identity-verified peer access", "Least-privilege subnet ACLs", "Encrypted out-of-band admin path"],
      ru: ["Идентификация удалённых узлов", "Доступ к подсетям по ACL", "Шифрованный канал управления"],
    },
    securityNotes: {
      hy: "Բանալիների պարբերական ստուգում և հին սարքերի անհապաղ չեղարկում։",
      en: "Device keys are reviewed regularly and revoked immediately upon role change.",
      ru: "Ключи устройств регулярно проверяются и оперативно отзываются при необходимости.",
    },
  },
  {
    id: "switches",
    label: "Network Switches",
    sublabel: { hy: "L2/L3 Trunk & PoE+", en: "L2/L3 Trunk & PoE+", ru: "Коммутаторы L2/L3" },
    zone: { hy: "Միջուկ և բաշխում", en: "Switching Layer", ru: "Уровень коммутации" },
    icon: "network",
    position: { x: 830, y: 195 },
    tier: "core",
    protocols: ["802.1Q", "LACP", "STP / RSTP", "PoE+"],
    description: {
      hy: "Կառավարվող կոմուտատորների շերտը՝ բաժանելով սերվերները, Wi-Fi կետերը, աշխատակայաններն ու կառավարման ցանցը։",
      en: "Illustrative managed switching fabric carrying tagged VLAN trunks, link aggregation, and PoE power.",
      ru: "Демонстрационный уровень управляемой коммутации: транки VLAN, агрегация каналов и питание PoE+.",
    },
    responsibilities: {
      hy: ["Trunk և access պորտերի կառավարում", "LACP կապեր դեպի սերվերային հանգույցներ", "PoE սնուցում AP-ների համար"],
      en: ["Tagged trunk & access VLAN assignments", "LACP uplinks to compute nodes", "PoE+ delivery for access points"],
      ru: ["Назначение trunk и access портов", "LACP-каналы к серверам", "Питание PoE+ для точек доступа"],
    },
    securityNotes: {
      hy: "Չօգտագործվող պորտերի անջատում և VLAN 1-ի չօգտագործում օգտատիրոջ տրաֆիկի համար։",
      en: "Unused edge ports stay disabled; user traffic avoids default native VLAN 1.",
      ru: "Неиспользуемые порты отключаются; пользовательский трафик не идёт через VLAN 1.",
    },
  },
  {
    id: "unifi",
    label: "UniFi",
    sublabel: { hy: "Wi-Fi & Controller", en: "Wi-Fi & Controller", ru: "Wi-Fi контроллер" },
    zone: { hy: "Հասանելիության շերտ", en: "Access Layer", ru: "Уровень доступа" },
    icon: "wifi",
    position: { x: 830, y: 350 },
    tier: "endpoint",
    protocols: ["Wi-Fi 6", "WPA3 / WPA2", "SSID-to-VLAN"],
    description: {
      hy: "Անլար ցանցի ցուցադրական ենթաշերտ՝ առանձին կորպորատիվ, հյուրերի և IoT SSID-ներով։",
      en: "Illustrative wireless access controller and AP fleet separating corporate, guest, and IoT SSIDs.",
      ru: "Демонстрационная беспроводная сеть с разделением корпоративных, гостевых и IoT SSID.",
    },
    responsibilities: {
      hy: ["SSID → VLAN կապակցում", "Ալիքների և ծածկույթի կառավարում", "Հյուրերի ցանցի մեկուսացում"],
      en: ["SSID-to-VLAN mapping", "RF channel & roaming tuning", "Client isolation on guest Wi-Fi"],
      ru: ["Привязка SSID к VLAN", "Настройка каналов и роуминга", "Изоляция клиентов в гостевом Wi-Fi"],
    },
    securityNotes: {
      hy: "Հյուրերի SSID-ն չունի հասանելիություն ներքին սերվերներին և կառավարման ինտերֆեյսին։",
      en: "Guest SSIDs block RFC1918 internal subnets and admin interfaces completely.",
      ru: "Гостевые SSID полностью изолированы от внутренних подсетей и управления.",
    },
  },
  {
    id: "proxmox",
    label: "Proxmox",
    sublabel: { hy: "Hypervisor / VM & LXC", en: "Hypervisor / VM & LXC", ru: "Гипервизор VM/LXC" },
    zone: { hy: "Սերվերներ և պահոցներ", en: "Compute & Storage", ru: "Серверы и СХД" },
    icon: "server",
    position: { x: 1120, y: 70 },
    tier: "compute",
    protocols: ["KVM", "LXC", "VLAN Bridge", "API"],
    description: {
      hy: "Վիրտուալիզացիայի ցուցադրական հանգույց՝ ներքին ծառայությունների, թեստային լաբերի և կոնտեյներների համար։",
      en: "Illustrative virtualization host running isolated VMs and containers on VLAN-aware bridges.",
      ru: "Демонстрационный гипервизор для изолированных VM и контейнеров на VLAN-aware мостах.",
    },
    responsibilities: {
      hy: ["Վիրտուալ մեքենաների և LXC-ների աշխատանք", "Ռեսուրսների բաշխում և snapshot-եր", "Փաստաթղթավորված թեստային լաբեր"],
      en: ["Workload hosting (VMs / LXC)", "Resource isolation & snapshots", "Lab and staging environments"],
      ru: ["Запуск VM и LXC", "Изоляция ресурсов и снимки", "Тестовые стенды"],
    },
    securityNotes: {
      hy: "Վեբ վահանակը հասանելի է միայն ներքին management ցանցից կամ VPN-ով։",
      en: "Proxmox UI stays private on the management subnet with 2FA enabled.",
      ru: "Веб-интерфейс Proxmox доступен только из сети управления с двухфакторной аутентификацией.",
    },
  },
  {
    id: "truenas",
    label: "TrueNAS",
    sublabel: { hy: "ZFS Storage / NAS", en: "ZFS Storage / NAS", ru: "Хранилище ZFS" },
    zone: { hy: "Սերվերներ և պահոցներ", en: "Compute & Storage", ru: "Серверы и СХД" },
    icon: "database",
    position: { x: 1120, y: 215 },
    tier: "compute",
    protocols: ["ZFS", "SMB / NFS", "Snapshots"],
    description: {
      hy: "Կենտրոնական պահոցային հանգույց՝ ZFS ամբողջականության ստուգմամբ և կանոնավոր snapshot քաղաքականությամբ։",
      en: "Illustrative NAS/SAN layer providing ZFS datasets, integrity scrubs, and shared storage pools.",
      ru: "Демонстрационное сетевое хранилище с пулами ZFS, проверкой целостности и снимками.",
    },
    responsibilities: {
      hy: ["Ֆայլային և VM պահոցային ծառայություն", "ZFS scrub և snapshot գրաֆիկ", "Օգտատերերի իրավունքների բաժանում"],
      en: ["Dataset & share management", "Automated ZFS scrubs & snapshots", "Scoped ACL permissions"],
      ru: ["Управление датасетами и шарами", "Автоматический scrub и снимки ZFS", "Разграничение прав ACL"],
    },
    securityNotes: {
      hy: "Snapshot-երը չեն փոխարինում արտաքին պահուստավորմանը․ կապակցվում է Backup համակարգին։",
      en: "Local snapshots complement—but never replace—separate off-site backup copies.",
      ru: "Локальные снимки дополняют, но не заменяют отдельные внешние резервные копии.",
    },
  },
  {
    id: "backup",
    label: "Backup Systems",
    sublabel: { hy: "3-2-1 Պահուստավորում", en: "3-2-1 Recovery Target", ru: "Резервные копии" },
    zone: { hy: "Սերվերներ և պահոցներ", en: "Compute & Storage", ru: "Серверы и СХД" },
    icon: "archive",
    position: { x: 1410, y: 142 },
    tier: "compute",
    protocols: ["Encrypted Backup", "Versioning", "Restore Tests"],
    description: {
      hy: "Վերականգնման շերտի ցուցադրական հանգույց՝ գաղտնագրված և տարբերակավորված պահուստային պատճենների համար։",
      en: "Illustrative recovery repository following versioned, encrypted, off-host backup practices.",
      ru: "Демонстрационный узел резервного копирования с шифрованием, версионированием и проверкой восстановления.",
    },
    responsibilities: {
      hy: ["VM-ների և կոնֆիգների պատճենում", "Տարբերակների պահպանման ժամկետներ", "Պարբերական restore ստուգումներ"],
      en: ["Scheduled VM & config snapshots", "Retention policy enforcement", "Periodic test restores"],
      ru: ["Плановое копирование VM и конфигов", "Политики хранения версий", "Регулярная проверка восстановления"],
    },
    securityNotes: {
      hy: "Պահուստային պահոցը ունի առանձին մուտքի հավատարմագրեր՝ ransomware ռիսկը նվազեցնելու համար։",
      en: "Isolated backup credentials protect recovery sets against lateral compromise.",
      ru: "Отдельные учётные данные защищают копии от компрометации основной среды.",
    },
  },
  {
    id: "endpoints",
    label: "End Devices",
    sublabel: { hy: "Աշխատակայաններ", en: "Workstations & Users", ru: "Рабочие станции" },
    zone: { hy: "Հասանելիության շերտ", en: "Access Layer", ru: "Уровень доступа" },
    icon: "monitor",
    position: { x: 1120, y: 350 },
    tier: "endpoint",
    protocols: ["DHCP", "DNS", "802.1X / WPA3"],
    description: {
      hy: "Վերջնական սարքերի ցուցադրական խումբ՝ համակարգիչներ, աշխատակայաններ և բջջային սարքեր։",
      en: "Illustrative user endpoints consuming isolated VLAN resources, Wi-Fi, and internal services.",
      ru: "Демонстрационная группа конечных устройств, подключаемых через изолированные VLAN и Wi-Fi.",
    },
    responsibilities: {
      hy: ["Հավելվածների և ֆայլերի մուտք", "Կանոնավոր թարմացումներ", "Սահմանափակված ցանցային հասանելիություն"],
      en: ["Controlled access to internal apps", "OS & endpoint patch hygiene", "Least-privilege network egress"],
      ru: ["Контролируемый доступ к сервисам", "Своевременные обновления ОС", "Ограниченный сетевой доступ"],
    },
    securityNotes: {
      hy: "Աշխատակայանները չունեն ուղղակի մուտք սերվերների կառավարման ինտերֆեյսներին։",
      en: "Endpoints cannot directly reach hypervisor or switch management interfaces.",
      ru: "Рабочие станции не имеют прямого доступа к интерфейсам управления серверов и коммутаторов.",
    },
  },
];

export const TOPOLOGY_LINKS: TopologyLink[] = [
  { id: "e-isp-cf", source: "internet", target: "cloudflare", label: "DNS / HTTPS", durationSec: 3.1, highlight: true },
  { id: "e-isp-fw", source: "internet", target: "firewall", label: "WAN", durationSec: 2.6, highlight: true },
  { id: "e-cf-fw", source: "cloudflare", target: "firewall", label: "TLS Proxy", durationSec: 3.4 },
  { id: "e-fw-forti", source: "firewall", target: "fortinet", label: "Inspection", durationSec: 2.9 },
  { id: "e-fw-mt", source: "firewall", target: "mikrotik", label: "Filtered WAN", durationSec: 2.4, highlight: true },
  { id: "e-forti-mt", source: "fortinet", target: "mikrotik", label: "Policy / IPsec", durationSec: 3.2 },
  { id: "e-vpn-mt", source: "vpn", target: "mikrotik", label: "WireGuard", durationSec: 2.8, highlight: true },
  { id: "e-mt-sw", source: "mikrotik", target: "switches", label: "802.1Q Trunk", durationSec: 2.3, highlight: true },
  { id: "e-sw-unifi", source: "switches", target: "unifi", label: "PoE+ / VLAN", durationSec: 3.0 },
  { id: "e-sw-pve", source: "switches", target: "proxmox", label: "VLAN Bridge", durationSec: 2.5, highlight: true },
  { id: "e-sw-nas", source: "switches", target: "truenas", label: "Storage VLAN", durationSec: 2.7 },
  { id: "e-pve-nas", source: "proxmox", target: "truenas", label: "NFS / SMB", durationSec: 3.3 },
  { id: "e-pve-bkp", source: "proxmox", target: "backup", label: "VM Backup", durationSec: 3.6 },
  { id: "e-nas-bkp", source: "truenas", target: "backup", label: "ZFS Replication", durationSec: 3.8 },
  { id: "e-unifi-end", source: "unifi", target: "endpoints", label: "Wi-Fi 6", durationSec: 2.6 },
  { id: "e-sw-end", source: "switches", target: "endpoints", label: "LAN Access", durationSec: 2.9 },
];

// Exact skill categories & items requested — zero invented percentages.
export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: "networking",
    code: "NET_01",
    title: { hy: "Ցանցեր", en: "Networking", ru: "Сети" },
    description: {
      hy: "Երթուղավորում, կոմուտացիա, VLAN սեգմենտավորում, VPN և խնդիրների ախտորոշում։",
      en: "Routing, switching, VLAN segmentation, encrypted VPN links, and fault isolation.",
      ru: "Маршрутизация, коммутация, сегментация VLAN, VPN и диагностика неисправностей.",
    },
    items: [
      "MikroTik",
      "UniFi",
      "OpenWrt",
      "VLAN",
      "Routing & Switching",
      "VPN",
      "TCP/IP",
      "Network Troubleshooting",
    ],
  },
  {
    id: "systems",
    code: "SYS_02",
    title: { hy: "Համակարգեր և ենթակառուցվածք", en: "Systems & Infrastructure", ru: "Системы и инфраструктура" },
    description: {
      hy: "Սերվերների կառավարում, վիրտուալիզացիա, պահոցներ, կոնտեյներներ և հեռակա ցանցեր։",
      en: "Server administration, virtualization, ZFS storage, containers, and overlay networks.",
      ru: "Администрирование серверов, виртуализация, СХД ZFS, контейнеры и overlay-сети.",
    },
    items: [
      "Linux",
      "Windows Server",
      "Active Directory",
      "Proxmox",
      "TrueNAS",
      "Docker",
      "Cloudflare",
      "Tailscale",
    ],
  },
  {
    id: "development",
    code: "DEV_03",
    title: { hy: "Ծրագրավորում", en: "Development", ru: "Разработка" },
    description: {
      hy: "Վեբ հավելվածներ, ավտոմատացման սկրիպտներ, տվյալների բազաներ և API ինտեգրումներ։",
      en: "Web applications, operational scripts, relational databases, and REST APIs.",
      ru: "Веб-приложения, скрипты автоматизации, реляционные БД и интеграции REST API.",
    },
    items: [
      "HTML / CSS",
      "JavaScript",
      "TypeScript",
      "Python",
      "PHP",
      "MySQL",
      "Git / GitHub",
      "REST API",
    ],
  },
];

export const SERVICES: ServiceItem[] = [
  {
    id: "design",
    code: "SVC_01",
    icon: "network",
    title: {
      hy: "ՏՏ ենթակառուցվածքի նախագծում",
      en: "IT Infrastructure Design",
      ru: "Проектирование ИТ-инфраструктуры",
    },
    description: {
      hy: "Ցանցային և սերվերային ճարտարապետության պլանավորում՝ հստակ փաստաթղթավորմամբ և աճի պաշարով։",
      en: "Structured planning of network, server, and storage layouts with clean documentation.",
      ru: "Проектирование сетевой и серверной архитектуры с понятной документацией.",
    },
  },
  {
    id: "net-config",
    code: "SVC_02",
    icon: "sliders",
    title: {
      hy: "Ցանցերի կարգավորում",
      en: "Network Configuration",
      ru: "Настройка сетей",
    },
    description: {
      hy: "MikroTik, UniFi, OpenWrt, VLAN, երթուղավորում, կոմուտացիա և Wi-Fi օպտիմալացում։",
      en: "MikroTik, UniFi, OpenWrt, VLAN trunks, routing, switching, and wireless tuning.",
      ru: "MikroTik, UniFi, OpenWrt, VLAN, маршрутизация, коммутация и настройка Wi-Fi.",
    },
  },
  {
    id: "server-admin",
    code: "SVC_03",
    icon: "server",
    title: {
      hy: "Սերվերների ադմինիստրացում",
      en: "Server Administration",
      ru: "Администрирование серверов",
    },
    description: {
      hy: "Linux, Windows Server, Active Directory, Proxmox և TrueNAS սպասարկում ու պահուստավորում։",
      en: "Day-to-day maintenance for Linux, Windows Server, Active Directory, Proxmox, and TrueNAS.",
      ru: "Поддержка Linux, Windows Server, Active Directory, Proxmox и TrueNAS.",
    },
  },
  {
    id: "security",
    code: "SVC_04",
    icon: "shield",
    title: {
      hy: "Ցանցային անվտանգություն",
      en: "Network Security",
      ru: "Сетевая безопасность",
    },
    description: {
      hy: "Firewall քաղաքականություններ, սեգմենտավորում, մակերեսի կրճատում և կանխարգելիչ ստուգումներ։",
      en: "Firewall baselines, VLAN isolation, exposure reduction, and policy reviews.",
      ru: "Политики firewall, изоляция VLAN, снижение поверхности атаки и аудит правил.",
    },
  },
  {
    id: "remote-access",
    code: "SVC_05",
    icon: "lock",
    title: {
      hy: "Հեռակա մուտքի լուծումներ",
      en: "Remote Access Solutions",
      ru: "Решения удалённого доступа",
    },
    description: {
      hy: "Անվտանգ VPN թունելներ և Tailscale mesh հասանելիություն՝ առանց բաց կառավարման պորտերի։",
      en: "Encrypted VPN tunnels and Tailscale mesh setups without exposing admin ports publicly.",
      ru: "Шифрованные VPN-туннели и Tailscale mesh без публикации портов управления.",
    },
  },
  {
    id: "web-dev",
    code: "SVC_06",
    icon: "code",
    title: {
      hy: "Վեբ ծրագրավորում",
      en: "Web Development",
      ru: "Веб-разработка",
    },
    description: {
      hy: "Ժամանակակից վեբ կայքեր, վահանակներ և REST API համակարգեր TypeScript, PHP և MySQL-ով։",
      en: "Responsive web interfaces, dashboards, and REST APIs built with TypeScript, PHP, and MySQL.",
      ru: "Адаптивные веб-интерфейсы, панели и REST API на TypeScript, PHP и MySQL.",
    },
  },
  {
    id: "automation",
    code: "SVC_07",
    icon: "terminal",
    title: {
      hy: "ՏՏ ավտոմատացում",
      en: "IT Automation",
      ru: "ИТ-автоматизация",
    },
    description: {
      hy: "Python սկրիպտներ՝ ստուգումների, հավաքագրման և կրկնվող աշխատանքների ավտոմատացման համար։",
      en: "Python utilities for config exports, health checks, and repeatable operational workflows.",
      ru: "Python-скрипты для выгрузки конфигураций, проверок и типовых операций.",
    },
  },
  {
    id: "consulting",
    code: "SVC_08",
    icon: "compass",
    title: {
      hy: "Տեխնիկական խորհրդատվություն",
      en: "Technical Consulting",
      ru: "Технический консалтинг",
    },
    description: {
      hy: "Սարքավորումների ընտրություն, աուդիտ և ենթակառուցվածքի բարելավման հստակ քայլերի պլան։",
      en: "Practical architecture reviews, hardware planning, and clear remediation roadmaps.",
      ru: "Обзор архитектуры, подбор оборудования и план практических улучшений.",
    },
  },
];

export const CONTACT_CHANNELS: ContactChannel[] = [
  {
    id: "email",
    label: "EMAIL",
    value: PROFILE.email,
    href: `mailto:${PROFILE.email}`,
    isPlaceholder: false,
    note: { hy: "Անմիջական հաղորդագրություն", en: "Direct correspondence", ru: "Прямое обращение" },
  },
  {
    id: "github",
    label: "GITHUB",
    value: "github.com/RoyalArm001",
    href: PROFILE.github,
    isPlaceholder: false,
    note: { hy: "Կոդ և repository-ներ", en: "Source repositories", ru: "Репозитории и код" },
  },
  {
    id: "linkedin",
    label: "LINKEDIN",
    value: "linkedin.com/in/your-profile",
    href: PROFILE.linkedinPlaceholder,
    isPlaceholder: true,
    note: { hy: "Խմբագրվող տեղապահ", en: "Editable placeholder", ru: "Шаблон для замены" },
  },
  {
    id: "telegram",
    label: "TELEGRAM",
    value: "@your_username",
    href: PROFILE.telegramPlaceholder,
    isPlaceholder: true,
    note: { hy: "Խմբագրվող տեղապահ", en: "Editable placeholder", ru: "Шаблон для замены" },
  },
];

export const UI_COPY = {
  hy: {
    seoTitle: "Սիպան Դանիելյան — ՏՏ ենթակառուցվածքի և ցանցերի մասնագետ | Վեբ ծրագրավորող",
    seoDesc:
      "Սիպան Դանիելյանի պաշտոնական պորտֆոլիոն՝ ՏՏ ենթակառուցվածքի և ցանցերի մասնագետ և վեբ ծրագրավորող Հայաստանում։ MikroTik, UniFi, Proxmox, TrueNAS, VPN, Cloudflare և վեբ մշակում։",
    heroInit: "$ init sipan-danielyan.profile --region=AM --mode=portfolio",
    heroLines: [
      "Կառուցում ենք ցանցեր։",
      "Պաշտպանում համակարգեր։",
      "Մշակում լուծումներ։",
    ],
    heroSummary:
      "Մաքուր, հուսալի և փաստաթղթավորված ՏՏ ենթակառուցվածք, անվտանգ ցանցային սեգմենտավորում և ժամանակակից վեբ գործիքներ։",
    btnWork: "Դիտել աշխատանքները",
    btnCv: "Ներբեռնել CV",
    portraitBadge: "SYS_PORTRAIT // AM",
    statusLabel: "ԿԱՐԳԱՎԻՃԱԿ",
    statusValue: "ՀԱՍԱՆԵԼԻ",
    locationLabel: "ԳՏՆՎԵԼՈՒ ՎԱՅՐ",
    focusLabel: "ՈՒՂՂՈՒԹՅՈՒՆՆԵՐ",
    focusValue: "ՑԱՆՑ · ՍԵՐՎԵՐ · ՎԵԲ",
    langLabel: "ԼԵԶՈՒՆԵՐ",
    langValue: "HY · EN · RU",
    telemetryStrip: [
      { k: "01 // NETWORK", v: "MikroTik · UniFi · OpenWrt · VLAN" },
      { k: "02 // SYSTEMS", v: "Linux · Proxmox · TrueNAS · AD" },
      { k: "03 // SECURITY", v: "Firewall · VPN · Tailscale · Edge" },
      { k: "04 // WEB / API", v: "TypeScript · Python · PHP · MySQL" },
    ],
    aboutKicker: "02_ABOUT // ԸՆԴՀԱՆՈՒՐ ԱԿՆԱՐԿ",
    aboutTitle: "Ենթակառուցվածք, որը մտածված է շահագործման համար",
    aboutBody:
      "Աշխատում եմ ցանցային ճարտարապետության, սերվերային միջավայրերի, անվտանգ հեռակա մուտքի և վեբ ծրագրավորման խաչմերուկում։ Իմ մոտեցումը հիմնված է պարզ տոպոլոգիայի, հստակ փաստաթղթավորման և հեշտ վերականգնվող համակարգերի վրա։",
    aboutPillars: [
      {
        code: "P-01",
        title: "Կառուցվածքային նախագծում",
        text: "Հստակ VLAN քարտեզներ, անվանումների ստանդարտներ և սպասարկելի կոնֆիգուրացիաներ։",
      },
      {
        code: "P-02",
        title: "Անվտանգություն ըստ լռելյայն",
        text: "Սահմանափակված մուտքեր, առանձնացված կառավարման ցանց և կանոնավոր backup պրակտիկա։",
      },
      {
        code: "P-03",
        title: "Գործնական վեբ գործիքներ",
        text: "Թեթև ինտերֆեյսներ և API-ներ, որոնք պարզեցնում են ամենօրյա ՏՏ գործառնությունները։",
      },
    ],
    aboutNote:
      "Նշում․ կայքում բացակայում են հորինված վիճակագրությունները, հաճախորդներն ու վկայականները։ Նախագծերի և կոնտակտների տեղապահները պատրաստ են խմբագրման։",
    projectsKicker: "03_PROJECTS // ԸՆՏՐՎԱԾ ՈՒՂՂՈՒԹՅՈՒՆՆԵՐ",
    projectsTitle: "Նախագծերի շաբլոններ և case study-ներ",
    projectsSub:
      "Բոլոր քարտերը ներկայացված են որպես խմբագրվող շաբլոններ՝ մինչև իրական նախագծերի տվյալների լրացումը։",
    openCase: "Բացել case study",
    caseScope: "ԽՆԴԻՐ / ՇՐՋԱՆԱԿ",
    caseArch: "ՃԱՐՏԱՐԱՊԵՏՈՒԹՅՈՒՆ",
    caseComp: "ՀԻՄՆԱԿԱՆ ԲԱՂԱԴՐԻՉՆԵՐ",
    caseDeliv: "ԱՐԴՅՈՒՆՔՆԵՐ / ՓԱՍՏԱԹՂԹԵՐ",
    closeLabel: "Փակել",
    infraKicker: "04_INFRASTRUCTURE // ԻՆՏԵՐԱԿՏԻՎ ՏՈՊՈԼՈԳԻԱ",
    infraTitle: "Ցանցային տոպոլոգիայի ցուցադրություն",
    infraBanner: "ՑՈՒՑԱԴՐԱԿԱՆ ՏՈՊՈԼՈԳԻԱ · ՈՉ ԻՐԱԿԱՆ ԱՐՏԱԴՐԱԿԱՆ ՑԱՆՑ",
    infraHint: "Սեղմեք ցանկացած սարքի վրա՝ աջ վահանակում նրա տեխնիկական նկարագրությունը տեսնելու համար։",
    infraPause: "Կանգնեցնել փաթեթները",
    infraPlay: "Միացնել փաթեթները",
    infraReset: "Վերակայել դիտումը",
    inspectorZone: "ԶՈՆԱ",
    inspectorProtocols: "ՊՐՈՏՈԿՈԼՆԵՐ",
    inspectorRole: "ԳՈՐԾԱՌՈՒՅԹՆԵՐ",
    inspectorSecurity: "ԱՆՎՏԱՆԳՈՒԹՅԱՆ ՆՇՈՒՄ",
    inspectorLinks: "ՄԻԱՑՎԱԾ ՀԱՆԳՈՒՅՑՆԵՐ",
    stackKicker: "05_STACK // ՀՄՏՈՒԹՅՈՒՆՆԵՐ ԵՎ ԾԱՌԱՅՈՒԹՅՈՒՆՆԵՐ",
    stackTitle: "Տեխնիկական հմտություններ",
    stackSub: "Առանց հորինված տոկոսների՝ միայն տեխնոլոգիաների հստակ խմբավորում։",
    servicesTitle: "Ծառայություններ",
    terminalKicker: "INTERACTIVE_SHELL // ԱՆՎՏԱՆԳ ՍԻՄՈՒԼՅԱՑԻԱ",
    terminalTitle: "Ինտերակտիվ տերմինալ",
    terminalNote: "Անվտանգ client-side սիմուլյացիա․ իրական համակարգային հրամաններ չեն կատարվում։",
    terminalPlaceholder: "Գրեք հրաման (օրինակ՝ help)...",
    contactKicker: "06_CONTACT // ԿԱՊԻ ԱԼԻՔՆԵՐ",
    contactHeading: "Ready to build what matters._",
    contactSub:
      "Հասանելի է ՏՏ ենթակառուցվածքի, ցանցերի, սերվերների և վեբ լուծումների քննարկման համար։ Չտրամադրված հղումները նշված են որպես խմբագրվող տեղապահներ։",
    copyBtn: "Պատճենել",
    copiedBtn: "Պատճենված է",
    formTitle: "Ուղարկել հաղորդագրություն",
    formName: "Անուն",
    formEmail: "Էլ. փոստ",
    formTopic: "Թեմա",
    formMessage: "Հաղորդագրություն",
    formSubmit: "Ուղարկել",
    formSending: "Ուղարկվում է...",
    formSent: "Հաղորդագրությունը պահպանվեց։",
    formMailtoFallback: "Ստատիկ ռեժիմ․ բացվել է էլ. փոստի սևագիրը ձեր սարքում։",
    formError: "Խնդրում ենք լրացնել անունը, էլ. փոստը և հաղորդագրությունը։",
    footerCopy: "Սիպան Դանիելյան · ՏՏ ենթակառուցվածք, ցանցեր և վեբ մշակում",
    backToTop: "Վերև",
    menuAria: "Բացել կամ փակել ընտրացանկը",
  },
  en: {
    seoTitle: "Sipan Danielyan — IT Infrastructure & Network Specialist | Web Developer",
    seoDesc:
      "Personal technical portfolio of Sipan Danielyan — IT Infrastructure & Network Specialist and Web Developer based in Armenia. MikroTik, UniFi, Proxmox, TrueNAS, VPN, Cloudflare, and web development.",
    heroInit: "$ init sipan-danielyan.profile --region=AM --mode=portfolio",
    heroLines: [
      "Building Networks.",
      "Securing Systems.",
      "Developing Solutions.",
    ],
    heroSummary:
      "Structured IT infrastructure, segmented networking, resilient server environments, and clean web engineering designed for real-world maintainability.",
    btnWork: "View My Work",
    btnCv: "Download CV",
    portraitBadge: "SYS_PORTRAIT // AM",
    statusLabel: "STATUS",
    statusValue: "ONLINE",
    locationLabel: "LOCATION",
    focusLabel: "DOMAINS",
    focusValue: "NET · SYS · WEB",
    langLabel: "LANGUAGES",
    langValue: "HY · EN · RU",
    telemetryStrip: [
      { k: "01 // NETWORK", v: "MikroTik · UniFi · OpenWrt · VLAN" },
      { k: "02 // SYSTEMS", v: "Linux · Proxmox · TrueNAS · AD" },
      { k: "03 // SECURITY", v: "Firewall · VPN · Tailscale · Edge" },
      { k: "04 // WEB / API", v: "TypeScript · Python · PHP · MySQL" },
    ],
    aboutKicker: "02_ABOUT // ENGINEERING OVERVIEW",
    aboutTitle: "Infrastructure built to stay legible and reliable",
    aboutBody:
      "I work across network architecture, server administration, secure remote access, and web development. My focus is clear topology design, disciplined documentation, and pragmatic tooling that reduces friction for day-to-day operations.",
    aboutPillars: [
      {
        code: "P-01",
        title: "Structured Architecture",
        text: "Clean VLAN layouts, consistent naming conventions, and maintainable configs.",
      },
      {
        code: "P-02",
        title: "Security by Default",
        text: "Least-privilege policies, isolated management paths, and verified backup practices.",
      },
      {
        code: "P-03",
        title: "Focused Web Tooling",
        text: "Lightweight dashboards, portals, and REST APIs tailored to operational workflows.",
      },
    ],
    aboutNote:
      "Transparency note: no invented clients, statistics, certifications, or percentages appear on this site. Project and contact placeholders are clearly flagged for editing.",
    projectsKicker: "03_PROJECTS // SELECTED DOMAINS",
    projectsTitle: "Selected Project Templates & Case Studies",
    projectsSub:
      "Editable blueprint cards across eight core disciplines until real project details and screenshots are supplied.",
    openCase: "Inspect Case Study",
    caseScope: "SCOPE / CONTEXT",
    caseArch: "ARCHITECTURE NOTES",
    caseComp: "KEY COMPONENTS",
    caseDeliv: "DELIVERABLES",
    closeLabel: "Close",
    infraKicker: "04_INFRASTRUCTURE // INTERACTIVE TOPOLOGY",
    infraTitle: "Interactive Network Topology",
    infraBanner: "DEMONSTRATION TOPOLOGY · ILLUSTRATIVE ONLY — NOT A LIVE PRODUCTION NETWORK",
    infraHint: "Click any device node to inspect its role, protocols, and security notes in the side panel.",
    infraPause: "Pause Packets",
    infraPlay: "Resume Packets",
    infraReset: "Reset View",
    inspectorZone: "ZONE",
    inspectorProtocols: "PROTOCOLS",
    inspectorRole: "RESPONSIBILITIES",
    inspectorSecurity: "SECURITY POSTURE",
    inspectorLinks: "CONNECTED NODES",
    stackKicker: "05_STACK // SKILLS & SERVICES",
    stackTitle: "Technical Skills",
    stackSub: "Core technologies organized by domain — no invented proficiency percentages.",
    servicesTitle: "Services",
    terminalKicker: "INTERACTIVE_SHELL // SAFE SIMULATION",
    terminalTitle: "Interactive Terminal",
    terminalNote: "Client-side simulation only — no real system commands are executed.",
    terminalPlaceholder: "Type a command (try: help)...",
    contactKicker: "06_CONTACT // CHANNELS",
    contactHeading: "Ready to build what matters._",
    contactSub:
      "Open to discussing network infrastructure, server administration, secure remote access, and custom web development. Unprovided links remain editable placeholders.",
    copyBtn: "Copy",
    copiedBtn: "Copied",
    formTitle: "Send a Message",
    formName: "Name",
    formEmail: "Email",
    formTopic: "Subject",
    formMessage: "Message",
    formSubmit: "Send Message",
    formSending: "Sending...",
    formSent: "Message submitted successfully.",
    formMailtoFallback: "Static mode: opened a pre-filled email draft in your mail client.",
    formError: "Please fill in your name, email, and message.",
    footerCopy: "Sipan Danielyan · IT Infrastructure, Networking & Web Development",
    backToTop: "Top",
    menuAria: "Toggle navigation menu",
  },
  ru: {
    seoTitle: "Сипан Даниелян — Специалист по ИТ-инфраструктуре и сетям | Веб-разработчик",
    seoDesc:
      "Персональное техническое портфолио Сипана Даниеляна — специалиста по ИТ-инфраструктуре, сетям и веб-разработке в Армении. MikroTik, UniFi, Proxmox, TrueNAS, VPN, Cloudflare.",
    heroInit: "$ init sipan-danielyan.profile --region=AM --mode=portfolio",
    heroLines: [
      "Строим сети.",
      "Защищаем системы.",
      "Разрабатываем решения.",
    ],
    heroSummary:
      "Структурированная ИТ-инфраструктура, сегментированные сети, надёжные серверные среды и чистая веб-разработка для удобной эксплуатации.",
    btnWork: "Смотреть проекты",
    btnCv: "Скачать CV",
    portraitBadge: "SYS_PORTRAIT // AM",
    statusLabel: "СТАТУС",
    statusValue: "ОНЛАЙН",
    locationLabel: "ЛОКАЦИЯ",
    focusLabel: "НАПРАВЛЕНИЯ",
    focusValue: "СЕТИ · СИСТЕМЫ · ВЕБ",
    langLabel: "ЯЗЫКИ",
    langValue: "HY · EN · RU",
    telemetryStrip: [
      { k: "01 // NETWORK", v: "MikroTik · UniFi · OpenWrt · VLAN" },
      { k: "02 // SYSTEMS", v: "Linux · Proxmox · TrueNAS · AD" },
      { k: "03 // SECURITY", v: "Firewall · VPN · Tailscale · Edge" },
      { k: "04 // WEB / API", v: "TypeScript · Python · PHP · MySQL" },
    ],
    aboutKicker: "02_ABOUT // ТЕХНИЧЕСКИЙ ОБЗОР",
    aboutTitle: "Инфраструктура, рассчитанная на понятную эксплуатацию",
    aboutBody:
      "Работаю на стыке сетевой архитектуры, серверного администрирования, безопасного удалённого доступа и веб-разработки. Ставлю во главу угла читаемые схемы, дисциплину документации и практичные инструменты.",
    aboutPillars: [
      {
        code: "P-01",
        title: "Структурная архитектура",
        text: "Понятные схемы VLAN, единые правила именования и поддерживаемые конфигурации.",
      },
      {
        code: "P-02",
        title: "Безопасность по умолчанию",
        text: "Принцип минимальных привилегий, изолированная сеть управления и резервные копии.",
      },
      {
        code: "P-03",
        title: "Практичные веб-инструменты",
        text: "Лёгкие панели, порталы и REST API под реальные операционные задачи.",
      },
    ],
    aboutNote:
      "Примечание: на сайте нет выдуманных клиентов, цифр, сертификатов или процентов владения навыками. Незаполненные проекты и контакты помечены как шаблоны.",
    projectsKicker: "03_PROJECTS // ВЫБРАННЫЕ НАПРАВЛЕНИЯ",
    projectsTitle: "Шаблоны проектов и case study",
    projectsSub:
      "Редактируемые карточки по восьми направлениям до добавления фактических описаний и скриншотов.",
    openCase: "Открыть case study",
    caseScope: "ЗАДАЧА / КОНТЕКСТ",
    caseArch: "АРХИТЕКТУРА",
    caseComp: "КЛЮЧЕВЫЕ КОМПОНЕНТЫ",
    caseDeliv: "РЕЗУЛЬТАТЫ",
    closeLabel: "Закрыть",
    infraKicker: "04_INFRASTRUCTURE // ИНТЕРАКТИВНАЯ ТОПОЛОГИЯ",
    infraTitle: "Интерактивная топология сети",
    infraBanner: "ДЕМОНСТРАЦИОННАЯ ТОПОЛОГИЯ · НЕ ЯВЛЯЕТСЯ ПРОДАКШЕН-СЕТЬЮ",
    infraHint: "Нажмите на любой узел, чтобы открыть его описание, протоколы и заметки безопасности.",
    infraPause: "Пауза пакетов",
    infraPlay: "Запустить пакеты",
    infraReset: "Сбросить вид",
    inspectorZone: "ЗОНА",
    inspectorProtocols: "ПРОТОКОЛЫ",
    inspectorRole: "ФУНКЦИИ",
    inspectorSecurity: "БЕЗОПАСНОСТЬ",
    inspectorLinks: "СВЯЗАННЫЕ УЗЛЫ",
    stackKicker: "05_STACK // НАВЫКИ И УСЛУГИ",
    stackTitle: "Технические навыки",
    stackSub: "Технологии по направлениям без выдуманных процентов.",
    servicesTitle: "Услуги",
    terminalKicker: "INTERACTIVE_SHELL // БЕЗОПАСНАЯ СИМУЛЯЦИЯ",
    terminalTitle: "Интерактивный терминал",
    terminalNote: "Безопасная клиентская симуляция — системные команды не выполняются.",
    terminalPlaceholder: "Введите команду (например: help)...",
    contactKicker: "06_CONTACT // КАНАЛЫ СВЯЗИ",
    contactHeading: "Ready to build what matters._",
    contactSub:
      "Открыт к обсуждению задач по сетевой инфраструктуре, серверам, VPN и веб-разработке. Непереданные контакты оставлены как редактируемые шаблоны.",
    copyBtn: "Копировать",
    copiedBtn: "Скопировано",
    formTitle: "Отправить сообщение",
    formName: "Имя",
    formEmail: "Email",
    formTopic: "Тема",
    formMessage: "Сообщение",
    formSubmit: "Отправить",
    formSending: "Отправка...",
    formSent: "Сообщение успешно отправлено.",
    formMailtoFallback: "Статический режим: открыт черновик письма в вашем почтовом клиенте.",
    formError: "Пожалуйста, заполните имя, email и сообщение.",
    footerCopy: "Сипан Даниелян · ИТ-инфраструктура, сети и веб-разработка",
    backToTop: "Наверх",
    menuAria: "Открыть или закрыть меню",
  },
} satisfies Record<Lang, Record<string, unknown>>;

export function getTerminalOutput(command: string, lang: Lang): string[] | "__CLEAR__" {
  const cmd = command.trim().toLowerCase();
  if (cmd === "clear") return "__CLEAR__";

  if (cmd === "help") {
    return lang === "hy"
      ? [
          "Հասանելի հրամաններ (անվտանգ սիմուլյացիա).",
          "  whoami    — հակիրճ ներկայացում",
          "  about     — մոտեցում և ուղղություններ",
          "  skills    — տեխնիկական հմտությունների ցանկ",
          "  projects  — նախագծերի 8 կատեգորիաները",
          "  network   — դեմո տոպոլոգիայի հանգույցները",
          "  services  — մատուցվող ծառայությունները",
          "  contact   — կապի ալիքները",
          "  clear     — մաքրել տերմինալը",
        ]
      : lang === "ru"
        ? [
            "Доступные команды (безопасная симуляция):",
            "  whoami    — краткая информация",
            "  about     — подход и специализация",
            "  skills    — список технических навыков",
            "  projects  — 8 категорий проектов",
            "  network   — узлы демо-топологии",
            "  services  — список услуг",
            "  contact   — каналы связи",
            "  clear     — очистить экран",
          ]
        : [
            "Available commands (safe client-side simulation):",
            "  whoami    — brief profile summary",
            "  about     — engineering focus & principles",
            "  skills    — core technical stack",
            "  projects  — 8 project template categories",
            "  network   — demo topology inventory",
            "  services  — service offerings",
            "  contact   — contact channels",
            "  clear     — clear terminal buffer",
          ];
  }

  if (cmd === "whoami") {
    return [
      `name     : ${PROFILE.fullName}`,
      `role     : ${PROFILE.role[lang]}`,
      `location : ${PROFILE.location[lang]}`,
      `status   : ONLINE (portfolio mode)`,
    ];
  }

  if (cmd === "about") {
    return [
      UI_COPY[lang].aboutTitle,
      "----------------------------------------",
      UI_COPY[lang].aboutBody,
    ];
  }

  if (cmd === "skills") {
    return SKILL_GROUPS.flatMap((g) => [
      `[${g.code}] ${g.title[lang]}`,
      `  ${g.items.join(" · ")}`,
    ]);
  }

  if (cmd === "projects") {
    return [
      lang === "hy"
        ? "Նախագծերի խմբագրվող շաբլոններ (03_PROJECTS)."
        : lang === "ru"
          ? "Редактируемые шаблоны проектов (03_PROJECTS):"
          : "Editable project templates (03_PROJECTS):",
      ...PROJECTS.map((p) => `  ${p.code}  ${p.title[lang]}  [${p.stack.join(", ")}]`),
    ];
  }

  if (cmd === "network") {
    return [
      UI_COPY[lang].infraBanner,
      "----------------------------------------",
      ...TOPOLOGY_DEVICES.map((d) => `  ${d.label.padEnd(18)} | ${d.zone[lang]} | ${d.protocols.join(", ")}`),
    ];
  }

  if (cmd === "services") {
    return SERVICES.map((s) => `  ${s.code}  ${s.title[lang]}`);
  }

  if (cmd === "contact") {
    return CONTACT_CHANNELS.map(
      (c) => `  ${c.label.padEnd(10)} ${c.value}${c.isPlaceholder ? "  [placeholder]" : ""}`,
    );
  }

  return lang === "hy"
    ? [`Հրամանը չի գտնվել․ "${command}". Գրեք "help" հասանելի հրամանների համար։`]
    : lang === "ru"
      ? [`Команда не найдена: "${command}". Введите "help" для списка команд.`]
      : [`Command not found: "${command}". Type "help" to list available commands.`];
}
