export const base = "https://www.royalarm.uk";
export const paths = { en: "/", hy: "/hy", ru: "/ru" };
export const languages = { en: base + "/", hy: base + "/hy", ru: base + "/ru", "x-default": base + "/" };
export const portrait = "/assets/images/Sipan-Danielyan-2026.jpg";
export const badges = "https://www.credly.com/users/sipan-danielyan";
export const software = [
  {
    title: "DitakNet Monitoring", url: "https://www.ditaknet.com/en/monitoring",
    en: "Monitor servers, cameras and storage on your own network. Receive alerts when a device goes offline.",
    hy: "Հետևեք սերվերների, տեսախցիկների և պահոցների աշխատանքին տեղական ցանցում։ Ծանուցում ստացեք, երբ սարքն անջատվի։",
    ru: "Следите за серверами, камерами и хранилищами в локальной сети. Получайте уведомления о сбоях связи.",
  },
  {
    title: "Patch Panel Studio", url: "https://www.ditaknet.com/en/tools/patch-panel",
    en: "Map each cable from the patch panel to its switch port and track PoE connections in a visual rack diagram.",
    hy: "Պահարանի գծապատկերում նշեք մալուխների միացումները՝ բաշխիչ վահանակից մինչև կոմուտատորի պորտերը, և հետևեք PoE սնուցմանը։",
    ru: "Отмечайте на схеме стойки, к каким портам коммутатора идут кабели от патч-панели, и отслеживайте питание PoE.",
  },
  {
    title: "Network Explorer", url: "https://www.ditaknet.com/en/tools/network-explorer",
    en: "Find active devices on your local network and compare response times to diagnose connection problems.",
    hy: "Գտեք տեղական ցանցի ակտիվ սարքերը և համեմատեք արձագանքման ժամանակը՝ կապի խնդիրները հայտնաբերելու համար։",
    ru: "Найдите активные устройства в локальной сети и сравните время отклика, чтобы выявить проблемы со связью.",
  },
];

export const platforms = [
  ["IT Support", "it.royalarm.uk/", "Find a specialist", "Գտնել ՏՏ մասնագետ", "Поиск ИТ-специалиста"],
  ["Software", "shop.royalarm.uk/", "Software catalog", "Ծրագրերի կատալոգ", "Каталог программ"],
  ["Search", "ai.royalarm.uk/", "Web search", "Որոնում համացանցում", "Поиск в интернете"],
  ["Translator", "ai.royalarm.uk/translate", "Text translation", "Տեքստի թարգմանություն", "Перевод текста"],
  ["KinoArm", "kinoarm.royalarm.uk/", "Online cinema", "Առցանց կինոթատրոն", "Онлайн-кинотеатр"],
  ["HayLingo", "armeng.royalarm.uk/", "English lessons", "Անգլերենի դասեր", "Уроки английского"],
  ["Smart Tech", "smarttechllc.am/", "Security systems", "Անվտանգության համակարգեր", "Системы безопасности"],
  ["Family Tree", "gen.royalarm.uk/", "Family history", "Տոհմածառ", "Семейное древо"],
];

export const roles = [
  ["Mota-Engil", "10.2026", null, "IT Technician", "ՏՏ տեխնիկ", "ИТ-техник"],
  ["SmartTech", "05.2026", null, "Network Engineer", "Ցանցային ինժեներ", "Сетевой инженер"],
  ["Moselle Armenia Jermuk", "12.2024", "05.2026", "Network Engineer", "Ցանցային ինժեներ", "Сетевой инженер"],
  ["Jermuk Group", "10.2024", "12.2024", "Engineer", "Ինժեներ", "Инженер"],
  ["Armath · Ghoghanj", "11.2019", "01.2025", "Robotics Instructor & Group Leader", "Ռոբոտաշինության խմբակավար", "Руководитель кружка робототехники"],
];

export const copy = {
  en: {
    name: "Sipan Danielyan", city: "Yerevan, Armenia", role: "Network Engineer & IT Technician",
    intro: "I set up networks and servers across Armenia and build software to help IT teams monitor devices and trace connections.",
    title: "Sipan Danielyan | Network Engineer & IT Software in Armenia",
    nav: ["Projects", "Experience", "Expertise", "Contact"],
    view: "View projects", cv: "View CV", tools: "Software I’ve built", sites: "Web projects",
    exp: "Work experience", present: "Present", skills: "Technical expertise", cert: "View certifications",
    areas: ["Networks & security", "Servers & storage", "Monitoring & CCTV", "Software development"],
    contact: "Get in touch", service: "Request IT support", lang: "Language", top: "Back to top",
  },
  hy: {
    name: "Սիփան Դանիելյան", city: "Երևան, Հայաստան", role: "Ցանցային ինժեներ և ՏՏ տեխնիկ",
    intro: "Հայաստանում տեղադրում ու սպասարկում եմ ցանցեր և սերվերներ։ Մշակում եմ ծրագրեր, որոնք օգնում են ՏՏ թիմերին հետևել սարքերի աշխատանքին ու գտնել կապի խնդիրները։",
    title: "Սիփան Դանիելյան | Ցանցային ինժեներ և ՏՏ ծրագրեր Հայաստանում",
    nav: ["Նախագծեր", "Փորձ", "Հմտություններ", "Կապ"],
    view: "Դիտել նախագծերը", cv: "Դիտել CV-ն", tools: "Իմ մշակած ծրագրերը", sites: "Վեբ նախագծեր",
    exp: "Աշխատանքային փորձ", present: "մինչ օրս", skills: "Մասնագիտական հմտություններ", cert: "Դիտել վկայականները",
    areas: ["Ցանցեր և անվտանգություն", "Սերվերներ և պահոցներ", "Մոնիթորինգ և տեսահսկում", "Ծրագրերի մշակում"],
    contact: "Կապ հաստատել", service: "ՏՏ սպասարկման հայտ", lang: "Լեզու", top: "Դեպի վեր",
  },
  ru: {
    name: "Сипан Даниелян", city: "Ереван, Армения", role: "Сетевой инженер и ИТ-техник",
    intro: "Я настраиваю сети и серверы в Армении и разрабатываю программы, которые помогают ИТ-командам следить за оборудованием и находить проблемы со связью.",
    title: "Сипан Даниелян | Сетевой инженер и ИТ-программы в Армении",
    nav: ["Проекты", "Опыт", "Навыки", "Контакты"],
    view: "Мои проекты", cv: "Резюме", tools: "Мои программы", sites: "Веб-проекты",
    exp: "Опыт работы", present: "по сей день", skills: "Технические навыки", cert: "Сертификаты",
    areas: ["Сети и безопасность", "Серверы и хранилища", "Мониторинг и видеонаблюдение", "Разработка ПО"],
    contact: "Связаться со мной", service: "Заявка на ИТ-поддержку", lang: "Язык", top: "Наверх",
  },
};
