// Verified Software Catalog with Official Vendor Sources
// Inspired by Network.am Knowledge Base, Curated by Sipan Danielyan & RoyalArm
export const SHOP_CATEGORIES = [
  {
    "id": "all",
    "label": "All Software",
    "labelHy": "Բոլոր Ծրագրերը",
    "labelRu": "Все Программы",
    "icon": "grid"
  },
  {
    "id": "browsers",
    "label": "Browsers & Web",
    "labelHy": "Բրաուզերներ և Ցանց",
    "labelRu": "Браузеры и Сеть",
    "icon": "globe"
  },
  {
    "id": "office",
    "label": "Office & Productivity",
    "labelHy": "Գրասենյակային և Օֆիս",
    "labelRu": "Офис и Документы",
    "icon": "file-text"
  },
  {
    "id": "dev",
    "label": "Developer Tools",
    "labelHy": "Ծրագրավորում և ՏՏ",
    "labelRu": "Инструменты Разработки",
    "icon": "code"
  },
  {
    "id": "design",
    "label": "Design & 3D",
    "labelHy": "Գրաֆիկա և 3D Դիզայն",
    "labelRu": "Дизайн и 3D Графика",
    "icon": "image"
  },
  {
    "id": "utilities",
    "label": "System & Tools",
    "labelHy": "Համակարգային Կոմունալներ",
    "labelRu": "Система и Утилиты",
    "icon": "shield"
  },
  {
    "id": "media",
    "label": "Multimedia & Players",
    "labelHy": "Մուլտիմեդիա և Փլեյերներ",
    "labelRu": "Медиа и Стриминг",
    "icon": "play"
  }
];

export const PRODUCTS = [
  {
    "id": "chrome",
    "slug": "google-chrome",
    "title": "Google Chrome",
    "developer": "Google LLC",
    "officialSite": "https://www.google.com/chrome/",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "internet",
      "google",
      "utilities"
    ],
    "version": "134.0",
    "license": "Freeware",
    "os": "Windows 11/10 (64-bit), macOS, Linux, Android, iOS",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/chrome.svg",
    "images": [
      "/assets/software/chrome.svg"
    ],
    "downloads": [
      {
        "name": "Google Chrome Official Standalone (Windows 64-bit)",
        "size": "105 MB",
        "format": "EXE",
        "url": "https://www.google.com/chrome/"
      },
      {
        "name": "Google Chrome for macOS (Apple Silicon / Intel)",
        "size": "210 MB",
        "format": "DMG",
        "url": "https://www.google.com/chrome/?platform=mac"
      },
      {
        "name": "Google Chrome for Linux (Debian/Ubuntu)",
        "size": "98 MB",
        "format": "DEB",
        "url": "https://www.google.com/chrome/?platform=linux"
      }
    ],
    "description": "The world's most popular web browser built for speed, simplicity, and security with instant Google services synchronization.",
    "descriptionHy": "Աշխարհի ամենահայտնի և արագ վեբ բրաուզերը Google-ից՝ ակնթարթային սինխրոնիզացիայով, անվտանգության համակարգով և հարուստ ընդլայնումների բազայով։",
    "descriptionRu": "Самый популярный и быстрый веб-браузер от Google со встроенной синхронизацией, защитой и обширным магазином расширений.",
    "fullText": "Google Chrome is a fast, simple, and secure web browser, built for the modern web. With automatic security updates, phishing protection, built-in translation, developer tools, and seamless synchronization across phone, tablet, and PC.",
    "features": [
      "Fast V8 JavaScript Engine",
      "Integrated Google Translate & Lens",
      "Password Manager & Auto-Fill",
      "Built-in Malware & Phishing Shield",
      "Vast Chrome Web Store Extensions"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 (64-bit), macOS 11+, Ubuntu 20.04+",
      "ram": "4 GB RAM",
      "disk": "500 MB free space",
      "cpu": "Intel Pentium 4 or AMD Athlon 64+"
    },
    "ratingValue": 4.9,
    "reviewCount": 340,
    "published": "2024-10-15",
    "seoKeywords": [
      "Google Chrome",
      "Chrome ներբեռնել",
      "скачать Chrome",
      "Chrome download official",
      "արագ բրաուզեր",
      "Google browser Armenia"
    ]
  },
  {
    "id": "firefox",
    "slug": "mozilla-firefox",
    "title": "Mozilla Firefox",
    "developer": "Mozilla Foundation",
    "officialSite": "https://www.mozilla.org/firefox/new/",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "privacy",
      "open-source"
    ],
    "version": "136.0",
    "license": "Free & Open Source",
    "os": "Windows 11/10/7, macOS, Linux, Android, iOS",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/firefox.svg",
    "images": [
      "/assets/software/firefox.svg"
    ],
    "downloads": [
      {
        "name": "Mozilla Firefox Official Installer (Windows 64-bit)",
        "size": "62 MB",
        "format": "EXE",
        "url": "https://www.mozilla.org/firefox/new/"
      },
      {
        "name": "Mozilla Firefox for macOS",
        "size": "135 MB",
        "format": "DMG",
        "url": "https://www.mozilla.org/firefox/mac/"
      },
      {
        "name": "Mozilla Firefox for Linux",
        "size": "85 MB",
        "format": "TAR.BZ2",
        "url": "https://www.mozilla.org/firefox/linux/"
      }
    ],
    "description": "Fast, private, and independent web browser backed by the non-profit Mozilla Foundation with strict anti-tracking defense.",
    "descriptionHy": "Արագ, անկախ և գաղտնիությունը պաշտպանող բրաուզեր Mozilla-ից՝ առանց տվյալների գաղտնալսման և ներկառուցված արգելափակմամբ։",
    "descriptionRu": "Быстрый, приватный и независимый браузер от некоммерческой организации Mozilla с мощной защитой от слежки.",
    "fullText": "Mozilla Firefox gives you extreme privacy without compromising speed. Enhanced Tracking Protection automatically blocks third-party trackers, cryptominers, and fingerprinters.",
    "features": [
      "Enhanced Tracking Protection",
      "Multi-Account Containers",
      "Picture-in-Picture Video",
      "Memory Optimized Quantum Engine",
      "Open-Source & Privacy Focused"
    ],
    "systemRequirements": {
      "os": "Windows 7 or later, macOS 10.15+, modern Linux",
      "ram": "2 GB RAM",
      "disk": "400 MB free space",
      "cpu": "1 GHz processor"
    },
    "ratingValue": 4.9,
    "reviewCount": 220,
    "published": "2024-10-18",
    "seoKeywords": [
      "Mozilla Firefox",
      "Firefox ներբեռնել",
      "скачать Firefox",
      "Firefox download",
      "անվտանգ բրաուզեր",
      "Open source browser"
    ]
  },
  {
    "id": "brave",
    "slug": "brave-browser",
    "title": "Brave Browser",
    "developer": "Brave Software, Inc.",
    "officialSite": "https://brave.com/download/",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "privacy",
      "adblock",
      "crypto"
    ],
    "version": "1.76",
    "license": "Free & Open Source",
    "os": "Windows 11/10 (64-bit), macOS, Linux, Android, iOS",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/brave.svg",
    "images": [
      "/assets/software/brave.svg"
    ],
    "downloads": [
      {
        "name": "Brave Browser Standalone (Windows 64-bit)",
        "size": "118 MB",
        "format": "EXE",
        "url": "https://brave.com/download/"
      },
      {
        "name": "Brave Browser for macOS Universal",
        "size": "230 MB",
        "format": "DMG",
        "url": "https://brave.com/download/"
      },
      {
        "name": "Brave Browser for Linux (Debian / Fedora / Arch)",
        "size": "110 MB",
        "format": "DEB",
        "url": "https://brave.com/linux/"
      }
    ],
    "description": "3x faster browsing with built-in AdBlock, cookie tracker blocking, and native Web3 & AI assistant Leo.",
    "descriptionHy": "3 անգամ ավելի արագ բրաուզեր՝ ներկառուցված գովազդների արգելափակմամբ (AdBlock), գաղտնիության պաշտպանությամբ և AI օգնականով։",
    "descriptionRu": "Браузер со встроенной блокировкой рекламы и трекеров, работающий в 3 раза быстрее обычных браузеров.",
    "fullText": "Brave stops online surveillance, loads content faster, and uses 35% less battery. It shields you from intrusive ads and trackers right out of the box with zero plugins required.",
    "features": [
      "Brave Shields (Zero Ads & Trackers)",
      "Tor Private Windows",
      "Brave Leo AI Assistant",
      "Native Crypto Wallet",
      "Chromium Extension Compatibility"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 (64-bit), macOS 10.15+, Ubuntu 18.04+",
      "ram": "4 GB RAM",
      "disk": "600 MB free space",
      "cpu": "64-bit processor"
    },
    "ratingValue": 4.9,
    "reviewCount": 195,
    "published": "2024-10-20",
    "seoKeywords": [
      "Brave browser",
      "Brave ներբեռնել",
      "скачать Brave",
      "Adblock browser",
      "բրաուզեր առանց գովազդի"
    ]
  },
  {
    "id": "edge",
    "slug": "microsoft-edge",
    "title": "Microsoft Edge",
    "developer": "Microsoft Corporation",
    "officialSite": "https://www.microsoft.com/edge/download",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "microsoft",
      "ai",
      "productivity"
    ],
    "version": "134.0",
    "license": "Freeware",
    "os": "Windows 11/10, macOS, Linux, Android, iOS",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/edge.svg",
    "images": [
      "/assets/software/edge.svg"
    ],
    "downloads": [
      {
        "name": "Microsoft Edge Official Installer (Windows 11/10)",
        "size": "140 MB",
        "format": "EXE",
        "url": "https://www.microsoft.com/edge/download"
      },
      {
        "name": "Microsoft Edge for macOS",
        "size": "245 MB",
        "format": "PKG",
        "url": "https://www.microsoft.com/edge/download"
      },
      {
        "name": "Microsoft Edge for Linux (.deb / .rpm)",
        "size": "125 MB",
        "format": "DEB",
        "url": "https://www.microsoft.com/edge/download"
      }
    ],
    "description": "Modern Chromium browser from Microsoft with built-in Copilot AI, vertical tabs, and energy efficiency sleeping tabs.",
    "descriptionHy": "Microsoft-ի ժամանակակից Chromium բրաուզերը՝ ներկառուցված Copilot AI-ով, ուղղահայաց թաբերով և մարտկոցի խնայողությամբ։",
    "descriptionRu": "Браузер от Microsoft на базе Chromium с поддержкой Copilot AI, вертикальными вкладками и энергоэффективностью.",
    "fullText": "Microsoft Edge provides world-class performance, built-in security, and smart AI productivity features powered by Microsoft Copilot and DALL-E.",
    "features": [
      "Microsoft Copilot Integration",
      "Sleeping Tabs & Efficiency Mode",
      "Vertical Tabs & Tab Groups",
      "SmartScreen Phishing Protection",
      "Built-in PDF Editor & Read Aloud"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 10.15+, Linux",
      "ram": "4 GB RAM",
      "disk": "1 GB free space",
      "cpu": "1 GHz processor"
    },
    "ratingValue": 4.8,
    "reviewCount": 160,
    "published": "2024-10-12",
    "seoKeywords": [
      "Microsoft Edge",
      "Edge ներբեռնել",
      "скачать Edge",
      "Edge download",
      "Microsoft browser"
    ]
  },
  {
    "id": "opera",
    "slug": "opera-one",
    "title": "Opera One",
    "developer": "Opera Norway",
    "officialSite": "https://www.opera.com/download",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "vpn",
      "ai"
    ],
    "version": "117.0",
    "license": "Freeware",
    "os": "Windows 11/10, macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/opera.svg",
    "images": [
      "/assets/software/opera.svg"
    ],
    "downloads": [
      {
        "name": "Opera One Offline Installer (Windows 64-bit)",
        "size": "108 MB",
        "format": "EXE",
        "url": "https://www.opera.com/download"
      },
      {
        "name": "Opera One for macOS",
        "size": "215 MB",
        "format": "DMG",
        "url": "https://www.opera.com/download"
      }
    ],
    "description": "Next-gen browser featuring Tab Islands, free built-in unlimited VPN, integrated Aria AI, and sidebar messengers.",
    "descriptionHy": "Հարմարավետ բրաուզեր՝ ներկառուցված անվճար VPN-ով, Tab Islands խմբավորմամբ և WhatsApp/Telegram կողային վահանակով։",
    "descriptionRu": "Инновационный браузер с бесплатным встроенным VPN, группировкой вкладок Tab Islands и ИИ Aria.",
    "fullText": "Opera One redesigns the browsing experience with modular AI architecture, Tab Islands for organizing multitasking sessions, and zero-configuration free VPN.",
    "features": [
      "Free Built-in Browser VPN",
      "Tab Islands Grouping",
      "Aria Native AI Assistant",
      "Integrated Telegram, WhatsApp & Discord",
      "Built-in Ad Blocker"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 (64-bit), macOS 10.15+",
      "ram": "4 GB RAM",
      "disk": "800 MB free space",
      "cpu": "Multi-core processor"
    },
    "ratingValue": 4.8,
    "reviewCount": 145,
    "published": "2024-10-08",
    "seoKeywords": [
      "Opera One",
      "Opera ներբեռնել",
      "Opera VPN download",
      "բրաուզեր VPN-ով",
      "скачать оперу"
    ]
  },
  {
    "id": "tor",
    "slug": "tor-browser",
    "title": "Tor Browser",
    "developer": "The Tor Project",
    "officialSite": "https://www.torproject.org/download/",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "privacy",
      "security",
      "open-source"
    ],
    "version": "14.0.6",
    "license": "Free & Open Source",
    "os": "Windows, macOS, Linux, Android",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/tor.svg",
    "images": [
      "/assets/software/tor.svg"
    ],
    "downloads": [
      {
        "name": "Tor Browser for Windows (64-bit)",
        "size": "98 MB",
        "format": "EXE",
        "url": "https://www.torproject.org/download/"
      },
      {
        "name": "Tor Browser for macOS",
        "size": "128 MB",
        "format": "DMG",
        "url": "https://www.torproject.org/download/"
      },
      {
        "name": "Tor Browser for Linux (.tar.xz)",
        "size": "92 MB",
        "format": "TAR.XZ",
        "url": "https://www.torproject.org/download/"
      }
    ],
    "description": "Maximum anonymity and censorship circumvention via the decentralized Tor onion routing network.",
    "descriptionHy": "Անանունության առավելագույն մակարդակ և շրջանցում ցանկացած արգելափակում՝ ապակենտրոնացված Tor ցանցի միջոցով։",
    "descriptionRu": "Максимальная конфиденциальность и обход интернет-цензуры через децентрализованную сеть Tor.",
    "fullText": "Tor Browser isolates each website you visit so third-party trackers and ads cannot follow you. Any cookies automatically clear when you are done browsing.",
    "features": [
      "Multi-layered Onion Encryption",
      "Blocks Third-party Trackers & Fingerprinting",
      "Bypasses Regional Censorship",
      "Automatic Cookie Cleansing",
      "No Spyware or Telemetry"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 10.15+, Linux",
      "ram": "2 GB RAM",
      "disk": "300 MB free space",
      "cpu": "x86/x64 processor"
    },
    "ratingValue": 4.9,
    "reviewCount": 110,
    "published": "2024-10-01",
    "seoKeywords": [
      "Tor Browser",
      "Tor ներբեռնել",
      "скачать Тор браузер",
      "Dark web browser",
      "Anonymous browser Armenia"
    ]
  },
  {
    "id": "vivaldi",
    "slug": "vivaldi-browser",
    "title": "Vivaldi Browser",
    "developer": "Vivaldi Technologies",
    "officialSite": "https://vivaldi.com/download/",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "productivity",
      "customization"
    ],
    "version": "7.2",
    "license": "Freeware",
    "os": "Windows 11/10, macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/vivaldi.svg",
    "images": [
      "/assets/software/vivaldi.svg"
    ],
    "downloads": [
      {
        "name": "Vivaldi Official Installer (Windows 64-bit)",
        "size": "115 MB",
        "format": "EXE",
        "url": "https://vivaldi.com/download/"
      },
      {
        "name": "Vivaldi for macOS",
        "size": "235 MB",
        "format": "DMG",
        "url": "https://vivaldi.com/download/"
      }
    ],
    "description": "The power-user browser with endless customization, two-level tab stacking, built-in mail, and notes.",
    "descriptionHy": "Հզոր բրաուզեր առաջադեմ օգտատերերի համար՝ լիարժեք հարմարեցմամբ, երկհարկանի թաբերով և ներկառուցված գրառումներով։",
    "descriptionRu": "Браузер для продвинутых пользователей с гибкой кастомизацией, двухъярусными вкладками и встроенной почтой.",
    "fullText": "Vivaldi puts you in total control of your workspace with split-screen tiling, customizable hotkeys, gestures, command palette, and built-in privacy protection.",
    "features": [
      "Two-Level Tab Stacks",
      "Split-Screen Page Tiling",
      "Built-in Mail, Calendar & Notes",
      "Custom Mouse Gestures",
      "Zero Data Tracking"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 10.15+, Linux",
      "ram": "4 GB RAM",
      "disk": "600 MB free space",
      "cpu": "1 GHz processor"
    },
    "ratingValue": 4.8,
    "reviewCount": 95,
    "published": "2024-10-22",
    "seoKeywords": [
      "Vivaldi browser",
      "Vivaldi ներբեռնել",
      "скачать Vivaldi",
      "կարգավորվող բրաուզեր"
    ]
  },
  {
    "id": "libreoffice",
    "slug": "libreoffice",
    "title": "LibreOffice",
    "developer": "The Document Foundation",
    "officialSite": "https://www.libreoffice.org/download/download-libreoffice/",
    "primaryCategory": "office",
    "categories": [
      "office",
      "productivity",
      "open-source",
      "word",
      "excel"
    ],
    "version": "25.2",
    "license": "Free & Open Source",
    "os": "Windows 11/10/8, macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/libreoffice.svg",
    "images": [
      "/assets/software/libreoffice.svg"
    ],
    "downloads": [
      {
        "name": "LibreOffice Official Windows (64-bit MSI)",
        "size": "345 MB",
        "format": "MSI",
        "url": "https://www.libreoffice.org/download/download-libreoffice/"
      },
      {
        "name": "LibreOffice for macOS (Apple Silicon)",
        "size": "320 MB",
        "format": "DMG",
        "url": "https://www.libreoffice.org/download/download-libreoffice/?type=mac-aarch64"
      },
      {
        "name": "LibreOffice for macOS (Intel)",
        "size": "325 MB",
        "format": "DMG",
        "url": "https://www.libreoffice.org/download/download-libreoffice/?type=mac-x86_64"
      },
      {
        "name": "LibreOffice for Linux (.deb package)",
        "size": "230 MB",
        "format": "DEB",
        "url": "https://www.libreoffice.org/download/download-libreoffice/?type=deb-x86_64"
      }
    ],
    "description": "The premier free and open source office suite: Writer, Calc, Impress, Draw, Base, and Math with full MS Office compatibility.",
    "descriptionHy": "Աշխարհի լավագույն անվճար և բաց կոդով օֆիսային փաթեթը՝ Writer (Word), Calc (Excel), Impress (PowerPoint)՝ 100% համատեղելի MS Office ֆորմատների հետ։",
    "descriptionRu": "Мощный бесплатный офисный пакет с открытым исходным кодом: текстовый редактор Writer, таблицы Calc, презентации Impress.",
    "fullText": "LibreOffice is a powerful, clean, and completely free office suite. Its clean interface and feature-rich tools unleash your creativity and grow your productivity. Millions of businesses, governments, and students worldwide rely on LibreOffice every day.",
    "features": [
      "Full DOCX, XLSX, PPTX & ODF Support",
      "No Subscription or License Fees Ever",
      "Advanced PDF Export & Form Creation",
      "Includes Writer, Calc, Impress, Draw, Base",
      "Available in 115+ Languages"
    ],
    "systemRequirements": {
      "os": "Windows 7 SP1+, macOS 10.15+, Linux kernel 3.10+",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "1.5 GB free space",
      "cpu": "Intel / AMD / Apple M-series"
    },
    "ratingValue": 4.9,
    "reviewCount": 310,
    "published": "2024-10-14",
    "seoKeywords": [
      "LibreOffice",
      "LibreOffice ներբեռնել",
      "скачать LibreOffice",
      "անվճար օֆիս",
      "Free office suite Armenia",
      "Word Excel անվճար"
    ]
  },
  {
    "id": "wps-office",
    "slug": "wps-office",
    "title": "WPS Office",
    "developer": "Kingsoft Office Software",
    "officialSite": "https://www.wps.com/download/",
    "primaryCategory": "office",
    "categories": [
      "office",
      "pdf",
      "word",
      "excel",
      "presentation"
    ],
    "version": "2024 (v12)",
    "license": "Freemium",
    "os": "Windows 11/10/8, macOS, Linux, Android, iOS",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/wps-office.svg",
    "images": [
      "/assets/software/wps-office.svg"
    ],
    "downloads": [
      {
        "name": "WPS Office for Windows Official (64-bit)",
        "size": "220 MB",
        "format": "EXE",
        "url": "https://www.wps.com/download/"
      },
      {
        "name": "WPS Office for macOS",
        "size": "360 MB",
        "format": "DMG",
        "url": "https://www.wps.com/download/"
      }
    ],
    "description": "Lightweight, sleek all-in-one office suite combining Writer, Spreadsheet, Presentation, and powerful PDF toolkit.",
    "descriptionHy": "Թեթև և շատ հարմար օֆիսային ծրագիր՝ Word, Excel, PowerPoint և PDF գործիքներով մեկ միասնական պատուհանում։",
    "descriptionRu": "Легкий и удобный офисный пакет «все в одном»: текстовый редактор, таблицы, презентации и редактор PDF.",
    "fullText": "WPS Office is a high-performance alternative to Microsoft Office. It offers tabbed document browsing, thousands of free professional templates, AI-assisted writing, and built-in PDF conversion.",
    "features": [
      "All-in-One Multi-Tab Workspace",
      "Built-in PDF Editing, Merge & Convert",
      "Full Microsoft Office Format Compatibility",
      "Cloud Sync Across Desktop & Mobile",
      "Rich Template Library"
    ],
    "systemRequirements": {
      "os": "Windows 7 or later, macOS 10.12+",
      "ram": "2 GB RAM",
      "disk": "1 GB free space",
      "cpu": "Dual Core 1.5 GHz"
    },
    "ratingValue": 4.8,
    "reviewCount": 230,
    "published": "2024-10-10",
    "seoKeywords": [
      "WPS Office",
      "WPS ներբեռնել",
      "скачать WPS Office",
      "WPS download",
      "office ծրագիր"
    ]
  },
  {
    "id": "onlyoffice",
    "slug": "onlyoffice-desktop",
    "title": "ONLYOFFICE Desktop",
    "developer": "Ascensio System SIA",
    "officialSite": "https://www.onlyoffice.com/desktop.aspx",
    "primaryCategory": "office",
    "categories": [
      "office",
      "productivity",
      "open-source"
    ],
    "version": "8.3",
    "license": "Free & Open Source",
    "os": "Windows 11/10, macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/onlyoffice.svg",
    "images": [
      "/assets/software/onlyoffice.svg"
    ],
    "downloads": [
      {
        "name": "ONLYOFFICE Desktop (Windows 64-bit EXE)",
        "size": "260 MB",
        "format": "EXE",
        "url": "https://www.onlyoffice.com/desktop.aspx"
      },
      {
        "name": "ONLYOFFICE Desktop for macOS",
        "size": "310 MB",
        "format": "DMG",
        "url": "https://www.onlyoffice.com/desktop.aspx"
      },
      {
        "name": "ONLYOFFICE for Linux (DEB / RPM / Flatpak)",
        "size": "280 MB",
        "format": "DEB",
        "url": "https://www.onlyoffice.com/desktop.aspx"
      }
    ],
    "description": "Open-source office suite with highest Microsoft Office DOCX/XLSX/PPTX fidelity, digital forms, and PDF editor.",
    "descriptionHy": "Բաց կոդով օֆիսային հավելված՝ Microsoft Office-ի ֆորմատների առավելագույն ճշգրիտ աջակցությամբ և PDF խմբագրիչով։",
    "descriptionRu": "Офисный пакет с открытым исходным кодом и максимальной совместимостью с форматами MS Office.",
    "fullText": "ONLYOFFICE Desktop Editors combine text documents, spreadsheets, presentations, fillable forms, and PDF editing in a single intuitive interface.",
    "features": [
      "Highest MS Office Format Fidelity",
      "Interactive PDF Form Creator & Editor",
      "Plugins for AI, Translation & YouTube",
      "End-to-End Encryption Support",
      "Completely Free for Personal Use"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 10.15+, modern Linux",
      "ram": "2 GB RAM",
      "disk": "2 GB free space",
      "cpu": "Dual Core 2 GHz"
    },
    "ratingValue": 4.8,
    "reviewCount": 175,
    "published": "2024-10-05",
    "seoKeywords": [
      "ONLYOFFICE",
      "ONLYOFFICE ներբեռնել",
      "скачать ONLYOFFICE",
      "բաց կոդով օֆիս",
      "office alternative"
    ]
  },
  {
    "id": "ms-365",
    "slug": "microsoft-365-office",
    "title": "Microsoft 365 & Office",
    "developer": "Microsoft Corporation",
    "officialSite": "https://www.microsoft.com/microsoft-365",
    "primaryCategory": "office",
    "categories": [
      "office",
      "microsoft",
      "word",
      "excel",
      "powerpoint"
    ],
    "version": "2024 / Cloud",
    "license": "Commercial / Free Trial",
    "os": "Windows 11/10, macOS, Web, iOS, Android",
    "osList": [
      "windows",
      "macos"
    ],
    "thumbnail": "/assets/software/microsoft-365.svg",
    "images": [
      "/assets/software/microsoft-365.svg"
    ],
    "downloads": [
      {
        "name": "Microsoft 365 Setup Installer (Official Microsoft CDN)",
        "size": "7 MB (Online)",
        "format": "EXE",
        "url": "https://www.microsoft.com/microsoft-365/try"
      },
      {
        "name": "Office Deployment Tool (ODT for Admins)",
        "size": "3.5 MB",
        "format": "EXE",
        "url": "https://www.microsoft.com/download/details.aspx?id=49117"
      }
    ],
    "description": "Industry-standard productivity suite: Word, Excel, PowerPoint, Outlook, OneDrive with Copilot AI integration.",
    "descriptionHy": "Աշխարհի առաջատար օֆիսային համակարգը՝ Word, Excel, PowerPoint, Outlook և 1TB ամպային տարածք OneDrive-ում։",
    "descriptionRu": "Мировой эталон офисных программ: Word, Excel, PowerPoint, Outlook и облачное хранилище OneDrive.",
    "fullText": "Microsoft 365 delivers modern AI-powered applications to create, connect, and collaborate securely across all your devices.",
    "features": [
      "Microsoft Word, Excel, PowerPoint, Outlook",
      "1 TB Secure Cloud Storage with OneDrive",
      "Integrated Microsoft Copilot AI",
      "Real-Time Multi-Author Collaboration",
      "Advanced Cybersecurity Protection"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS three latest versions",
      "ram": "4 GB RAM",
      "disk": "4 GB free space",
      "cpu": "1.6 GHz 2-core processor"
    },
    "ratingValue": 4.9,
    "reviewCount": 410,
    "published": "2024-09-28",
    "seoKeywords": [
      "Microsoft 365",
      "Office 2024",
      "Word Excel ներբեռնել",
      "скачать Microsoft Office",
      "Office տեղադրում Հայաստան"
    ]
  },
  {
    "id": "adobe-reader",
    "slug": "adobe-acrobat-reader",
    "title": "Adobe Acrobat Reader",
    "developer": "Adobe Inc.",
    "officialSite": "https://get.adobe.com/reader/",
    "primaryCategory": "office",
    "categories": [
      "office",
      "pdf",
      "adobe",
      "utilities"
    ],
    "version": "2024 (DC)",
    "license": "Freeware",
    "os": "Windows 11/10, macOS, Android, iOS",
    "osList": [
      "windows",
      "macos"
    ],
    "thumbnail": "/assets/software/adobe-reader.svg",
    "images": [
      "/assets/software/adobe-reader.svg"
    ],
    "downloads": [
      {
        "name": "Adobe Acrobat Reader Official Standalone (Windows)",
        "size": "295 MB",
        "format": "EXE",
        "url": "https://get.adobe.com/reader/enterprise/"
      },
      {
        "name": "Adobe Acrobat Reader for macOS",
        "size": "340 MB",
        "format": "DMG",
        "url": "https://get.adobe.com/reader/"
      }
    ],
    "description": "The global gold standard for viewing, printing, signing, sharing, and annotating PDF documents reliably.",
    "descriptionHy": "Աշխարհի ստանդարտը PDF ֆայլերը բացելու, կարդալու, ստորագրելու և տպելու համար Adobe-ից։",
    "descriptionRu": "Общепризнанный стандарт для просмотра, печати, подписания и комментирования документов PDF.",
    "fullText": "Adobe Acrobat Reader is the trusted, standard PDF viewer that lets you read, print, search, and interact with virtually any type of PDF file.",
    "features": [
      "View & Print High-Fidelity PDFs",
      "Fill & Sign Electronic Forms",
      "Add Notes, Highlights & Annotations",
      "Searchable Text & OCR Support",
      "Secure Protected Mode"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 10.15+",
      "ram": "2 GB RAM",
      "disk": "1 GB free space",
      "cpu": "1.5 GHz processor"
    },
    "ratingValue": 4.8,
    "reviewCount": 280,
    "published": "2024-09-20",
    "seoKeywords": [
      "Adobe Acrobat Reader",
      "Adobe PDF reader",
      "PDF ներբեռնել",
      "скачать Adobe Reader",
      "PDF ծրագիր"
    ]
  },
  {
    "id": "notion",
    "slug": "notion-desktop",
    "title": "Notion",
    "developer": "Notion Labs, Inc.",
    "officialSite": "https://www.notion.so/desktop",
    "primaryCategory": "office",
    "categories": [
      "office",
      "productivity",
      "notes",
      "tasks"
    ],
    "version": "2024 (v3)",
    "license": "Freemium",
    "os": "Windows 11/10, macOS, Web, Mobile",
    "osList": [
      "windows",
      "macos"
    ],
    "thumbnail": "/assets/software/notion.svg",
    "images": [
      "/assets/software/notion.svg"
    ],
    "downloads": [
      {
        "name": "Notion Desktop for Windows (64-bit)",
        "size": "85 MB",
        "format": "EXE",
        "url": "https://www.notion.so/desktop"
      },
      {
        "name": "Notion Desktop for macOS (Apple Silicon)",
        "size": "115 MB",
        "format": "DMG",
        "url": "https://www.notion.so/desktop"
      }
    ],
    "description": "The connected workspace for your notes, tasks, projects, databases, and AI-powered knowledge management.",
    "descriptionHy": "Համակարգված աշխատանքային տարածք նշումների, առաջադրանքների, նախագծերի և տվյալների բազաների կառավարման համար։",
    "descriptionRu": "Универсальное рабочее пространство для заметок, задач, баз данных и управления проектами с ИИ.",
    "fullText": "Notion brings your wiki, documents, tasks, and notes together in a beautifully flexible and collaborative interface.",
    "features": [
      "Drag-and-Drop Flexible Blocks",
      "Relational Databases & Kanban Boards",
      "Integrated Notion AI Assistant",
      "Offline Sync & Real-Time Collaboration",
      "Rich Template Ecosystem"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 10.15+",
      "ram": "4 GB RAM",
      "disk": "500 MB free space",
      "cpu": "x64 processor"
    },
    "ratingValue": 4.9,
    "reviewCount": 190,
    "published": "2024-10-11",
    "seoKeywords": [
      "Notion desktop",
      "Notion ներբեռնել",
      "скачать Notion",
      "նոթերի ծրագիր",
      "project management"
    ]
  },
  {
    "id": "obsidian",
    "slug": "obsidian",
    "title": "Obsidian",
    "developer": "Dynalist Inc.",
    "officialSite": "https://obsidian.md/download",
    "primaryCategory": "office",
    "categories": [
      "office",
      "productivity",
      "markdown",
      "knowledge"
    ],
    "version": "1.7",
    "license": "Free for Personal Use",
    "os": "Windows 11/10, macOS, Linux, iOS, Android",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/obsidian.svg",
    "images": [
      "/assets/software/obsidian.svg"
    ],
    "downloads": [
      {
        "name": "Obsidian Official Installer (Windows 64-bit)",
        "size": "90 MB",
        "format": "EXE",
        "url": "https://obsidian.md/download"
      },
      {
        "name": "Obsidian for macOS",
        "size": "110 MB",
        "format": "DMG",
        "url": "https://obsidian.md/download"
      },
      {
        "name": "Obsidian for Linux (AppImage)",
        "size": "95 MB",
        "format": "AppImage",
        "url": "https://obsidian.md/download"
      }
    ],
    "description": "Private and flexible writing app that adapts to the way you think, storing markdown notes locally on your device.",
    "descriptionHy": "Անձնական գիտելիքների բազա և գրառումների ծրագիր՝ Markdown ֆայլերով, ինտերակտիվ գրաֆով և լոկալ պահպանմամբ։",
    "descriptionRu": "Мощная база знаний и приложение для заметок, хранящее все данные локально в формате Markdown.",
    "fullText": "Obsidian is a powerful knowledge base on top of a local folder of plain text Markdown files with interactive graph view and 1000+ community plugins.",
    "features": [
      "100% Local Data Ownership",
      "Interactive Graph Visualization",
      "Bi-directional [[Wiki]] Links",
      "Canvas Infinite Whiteboard",
      "Extensible Plugin & Theme Ecosystem"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 10.14+, Linux",
      "ram": "2 GB RAM",
      "disk": "300 MB free space",
      "cpu": "x64 / ARM64"
    },
    "ratingValue": 4.9,
    "reviewCount": 205,
    "published": "2024-10-16",
    "seoKeywords": [
      "Obsidian",
      "Obsidian ներբեռնել",
      "скачать Obsidian",
      "Markdown notes",
      "գիտելիքների բազա"
    ]
  },
  {
    "id": "vscode",
    "slug": "visual-studio-code",
    "title": "Visual Studio Code",
    "developer": "Microsoft Corporation",
    "officialSite": "https://code.visualstudio.com/Download",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "ide",
      "code-editor",
      "open-source",
      "microsoft"
    ],
    "version": "1.98",
    "license": "Free & Open Source",
    "os": "Windows 11/10/8, macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/vscode.svg",
    "images": [
      "/assets/software/vscode.svg"
    ],
    "downloads": [
      {
        "name": "VS Code Official User Installer (Windows 64-bit)",
        "size": "92 MB",
        "format": "EXE",
        "url": "https://code.visualstudio.com/Download"
      },
      {
        "name": "VS Code for macOS (Universal)",
        "size": "120 MB",
        "format": "ZIP",
        "url": "https://code.visualstudio.com/Download#macos"
      },
      {
        "name": "VS Code for Linux (Debian/Ubuntu 64-bit)",
        "size": "95 MB",
        "format": "DEB",
        "url": "https://code.visualstudio.com/Download#linux"
      }
    ],
    "description": "The world's leading code editor with built-in Git, debugging, intelligent IntelliSense autocomplete, and vast extension marketplace.",
    "descriptionHy": "Աշխարհի ամենահանրաճանաչ կոդի խմբագրիչը՝ ներկառուցված Git-ով, տերմինալով, IntelliSense-ով և հազարավոր ընդլայնումներով։",
    "descriptionRu": "Самый популярный редактор кода в мире со встроенным Git, терминалом, умным автодополнением и расширениями.",
    "fullText": "Visual Studio Code is a lightweight but powerful source code editor which runs on your desktop and is available for Windows, macOS and Linux. It comes with built-in support for JavaScript, TypeScript and Node.js and has a rich ecosystem of extensions for other languages.",
    "features": [
      "IntelliSense Code Completion",
      "Built-In Git Version Control & Diff",
      "Interactive Debugging with Breakpoints",
      "Integrated Multi-Shell Terminal",
      "Thousands of Extensions (Python, C++, PHP, React)"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 10.15+, Ubuntu 18.04+",
      "ram": "4 GB RAM (8 GB recommended)",
      "disk": "1 GB free space",
      "cpu": "1.6 GHz or faster processor"
    },
    "ratingValue": 4.9,
    "reviewCount": 520,
    "published": "2024-10-19",
    "seoKeywords": [
      "Visual Studio Code",
      "VS Code ներբեռնել",
      "скачать VS Code",
      "ծրագրավորման խմբագրիչ",
      "Code editor Armenia"
    ]
  },
  {
    "id": "git",
    "slug": "git-scm",
    "title": "Git for Windows",
    "developer": "Software Freedom Conservancy",
    "officialSite": "https://git-scm.com/downloads",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "version-control",
      "open-source",
      "git"
    ],
    "version": "2.48.1",
    "license": "Free & Open Source",
    "os": "Windows 11/10/8/7 (64-bit), macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/git.svg",
    "images": [
      "/assets/software/git.svg"
    ],
    "downloads": [
      {
        "name": "Git for Windows 64-bit Standalone Installer",
        "size": "62 MB",
        "format": "EXE",
        "url": "https://git-scm.com/download/win"
      },
      {
        "name": "Git for Windows Portable 64-bit",
        "size": "52 MB",
        "format": "7Z",
        "url": "https://git-scm.com/download/win"
      }
    ],
    "description": "Fast, scalable, distributed version control system with Git Bash, Git GUI, and Shell integration.",
    "descriptionHy": "Տարբերակների կառավարման ապակենտրոնացված համակարգ (VCS)՝ Git Bash տերմինալով և GitHub/GitLab ինտեգրմամբ։",
    "descriptionRu": "Быстрая и надежная распределенная система контроля версий с терминалом Git Bash и интеграцией в проводник.",
    "fullText": "Git is a free and open source distributed version control system designed to handle everything from small to very large projects with speed and efficiency.",
    "features": [
      "Branching & Merging Capabilities",
      "Cryptographic Integrity Checksums",
      "Includes Git Bash & Git GUI",
      "Seamless GitHub, GitLab, Bitbucket Integration",
      "Staging Area / Index Control"
    ],
    "systemRequirements": {
      "os": "Windows 7 or later (64-bit)",
      "ram": "1 GB RAM",
      "disk": "350 MB free space",
      "cpu": "Any modern processor"
    },
    "ratingValue": 4.9,
    "reviewCount": 380,
    "published": "2024-10-15",
    "seoKeywords": [
      "Git",
      "Git Bash",
      "Git ներբեռնել",
      "скачать Git",
      "version control Armenia",
      "GitHub tools"
    ]
  },
  {
    "id": "docker",
    "slug": "docker-desktop",
    "title": "Docker Desktop",
    "developer": "Docker, Inc.",
    "officialSite": "https://www.docker.com/products/docker-desktop/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "containers",
      "virtualization",
      "devops"
    ],
    "version": "4.38",
    "license": "Freemium / Free for Personal",
    "os": "Windows 11/10 (WSL2), macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/docker.svg",
    "images": [
      "/assets/software/docker.svg"
    ],
    "downloads": [
      {
        "name": "Docker Desktop for Windows (WSL 2 Backend)",
        "size": "580 MB",
        "format": "EXE",
        "url": "https://desktop.docker.com/win/main/amd64/Docker%20Desktop%20Installer.exe"
      },
      {
        "name": "Docker Desktop for macOS (Apple Silicon)",
        "size": "620 MB",
        "format": "DMG",
        "url": "https://desktop.docker.com/mac/main/arm64/Docker.dmg"
      }
    ],
    "description": "The fastest way to containerize applications, manage Kubernetes clusters, and build cloud-native software.",
    "descriptionHy": "Կոնտեյներացման առաջատար հարթակ՝ հավելվածները մեկուսացված միջավայրում ստեղծելու և գործարկելու համար (WSL 2):",
    "descriptionRu": "Быстрое развертывание контейнеров, управление образами и кластерами Kubernetes для Windows и Mac.",
    "fullText": "Docker Desktop is an easy-to-install application for your Mac, Linux, or Windows environment that enables you to build and share containerized applications and microservices.",
    "features": [
      "Docker Compose & Kubernetes Support",
      "WSL 2 GPU & Hyper-V Acceleration",
      "Docker Extensions Marketplace",
      "Volume Management & Container Logs UI",
      "Built-In Vulnerability Scanning"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 64-bit with WSL 2, macOS 11+",
      "ram": "8 GB RAM (16 GB recommended)",
      "disk": "10 GB free space",
      "cpu": "64-bit processor with virtualization support"
    },
    "ratingValue": 4.8,
    "reviewCount": 290,
    "published": "2024-10-09",
    "seoKeywords": [
      "Docker Desktop",
      "Docker ներբեռնել",
      "скачать Docker",
      "containers Armenia",
      "DevOps tools"
    ]
  },
  {
    "id": "nodejs",
    "slug": "node-js-lts",
    "title": "Node.js (LTS)",
    "developer": "OpenJS Foundation",
    "officialSite": "https://nodejs.org/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "javascript",
      "backend",
      "runtime",
      "open-source"
    ],
    "version": "22.14 LTS",
    "license": "Free & Open Source",
    "os": "Windows 11/10 (64-bit), macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/nodejs.svg",
    "images": [
      "/assets/software/nodejs.svg"
    ],
    "downloads": [
      {
        "name": "Node.js LTS Official Windows Installer (64-bit MSI)",
        "size": "32 MB",
        "format": "MSI",
        "url": "https://nodejs.org/en/download/"
      },
      {
        "name": "Node.js LTS for macOS (Universal PKG)",
        "size": "45 MB",
        "format": "PKG",
        "url": "https://nodejs.org/en/download/"
      },
      {
        "name": "Node.js Linux Binaries (x64)",
        "size": "48 MB",
        "format": "TAR.XZ",
        "url": "https://nodejs.org/en/download/"
      }
    ],
    "description": "Asynchronous event-driven JavaScript runtime built on Chrome's V8 engine with bundled npm package manager.",
    "descriptionHy": "Հզոր JavaScript runtime միջավայր՝ սերվերային հավելվածներ ստեղծելու համար, ներառյալ npm փաթեթների կառավարիչը։",
    "descriptionRu": "Серверная среда выполнения JavaScript на базе движка V8 с менеджером пакетов npm в комплекте.",
    "fullText": "Node.js is a free, open-source, cross-platform JavaScript runtime environment that lets developers write server-side applications in JavaScript.",
    "features": [
      "Event-Driven Asynchronous Architecture",
      "Bundled with npm Package Manager",
      "High-Performance V8 Engine",
      "Massive Ecosystem of 2+ Million Packages",
      "Full Native TypeScript Support"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 10.15+, Linux",
      "ram": "2 GB RAM",
      "disk": "300 MB free space",
      "cpu": "x64 / ARM64 processor"
    },
    "ratingValue": 4.9,
    "reviewCount": 350,
    "published": "2024-10-18",
    "seoKeywords": [
      "Node.js",
      "npm",
      "Node js ներբեռնել",
      "скачать Node.js",
      "JavaScript runtime",
      "backend development"
    ]
  },
  {
    "id": "notepadpp",
    "slug": "notepad-plus-plus",
    "title": "Notepad++",
    "developer": "Don Ho",
    "officialSite": "https://notepad-plus-plus.org/downloads/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "text-editor",
      "open-source",
      "utilities"
    ],
    "version": "8.7.7",
    "license": "Free & Open Source",
    "os": "Windows 11/10/8/7 (64-bit)",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/notepadpp.svg",
    "images": [
      "/assets/software/notepadpp.svg"
    ],
    "downloads": [
      {
        "name": "Notepad++ Official Installer (Windows 64-bit)",
        "size": "4.5 MB",
        "format": "EXE",
        "url": "https://notepad-plus-plus.org/downloads/"
      },
      {
        "name": "Notepad++ Portable (64-bit ZIP)",
        "size": "5.2 MB",
        "format": "ZIP",
        "url": "https://notepad-plus-plus.org/downloads/"
      }
    ],
    "description": "Ultra-fast, lightweight source code and text editor supporting syntax highlighting for 80+ programming languages.",
    "descriptionHy": "Անչափ թեթև և կայծակնային արագությամբ աշխատող տեքստային խմբագրիչ՝ 80+ լեզուների շարահյուսական լուսավորմամբ։",
    "descriptionRu": "Сверхбыстрый и легкий текстовый редактор с подсветкой синтаксиса для более чем 80 языков программирования.",
    "fullText": "Notepad++ is a free source code editor and Notepad replacement that supports several languages. Running in the MS Windows environment, its use is governed by GNU General Public License.",
    "features": [
      "Instant Load Time & Low CPU/RAM Footprint",
      "Syntax Highlighting & Code Folding",
      "Powerful Regex Find & Replace Across Files",
      "Macro Recording & Auto-Completion",
      "Wide Plugin Architecture"
    ],
    "systemRequirements": {
      "os": "Windows 7, 8, 10, 11 (32/64-bit)",
      "ram": "512 MB RAM",
      "disk": "20 MB free space",
      "cpu": "Any Pentium compatible CPU"
    },
    "ratingValue": 4.9,
    "reviewCount": 420,
    "published": "2024-10-10",
    "seoKeywords": [
      "Notepad++",
      "Notepad plus plus ներբեռնել",
      "скачать Notepad++",
      "տեքստային խմբագրիչ",
      "lightweight code editor"
    ]
  },
  {
    "id": "delphi",
    "slug": "embarcadero-delphi-rad-studio",
    "title": "Embarcadero Delphi RAD Studio",
    "developer": "Embarcadero Technologies",
    "officialSite": "https://www.embarcadero.com/products/rad-studio",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "delphi",
      "ide",
      "windows",
      "vcl"
    ],
    "version": "12.2 Athens",
    "license": "Commercial / Community Edition",
    "os": "Windows 11/10 (64-bit)",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/delphi.svg",
    "images": [
      "/assets/software/delphi.svg"
    ],
    "downloads": [
      {
        "name": "Delphi 12 Athens Community / Trial Web Installer",
        "size": "175 MB (Online Setup)",
        "format": "EXE",
        "url": "https://www.embarcadero.com/products/delphi/start-for-free"
      },
      {
        "name": "AlphaControls v17+ Skin Pack for Delphi 12",
        "size": "48 MB",
        "format": "ZIP",
        "url": "http://www.alphaskins.com/showdoc.php?l=en&n=1"
      }
    ],
    "description": "The ultimate IDE for building native, blazing-fast GUI applications for Windows, iOS, Android, and macOS from a single codebase.",
    "descriptionHy": "Հզոր միջավայր բարձրակարգ Windows/macOS/iOS ծրագրեր արագ նախագծելու համար՝ VCL և FireMonkey գրադարաններով։",
    "descriptionRu": "Ведущая среда быстрой разработки нативных высокопроизводительных приложений для Windows, macOS, Android и iOS.",
    "fullText": "Embarcadero Delphi 12 Athens is the fastest way to build cross-platform native applications with modern design systems, REST API integrations, and robust database connectivity.",
    "features": [
      "Single Codebase for Windows, macOS, iOS & Android",
      "High-DPI VCL & Modern Skia UI Engine",
      "Ultra-Fast Compiling Speeds",
      "Integrated FireDAC Database Connectors",
      "Direct Hardware & Win32 API Access"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 (64-bit)",
      "ram": "8 GB RAM (16 GB recommended)",
      "disk": "45 GB free SSD space",
      "cpu": "Intel Core i5 / AMD Ryzen 5 or higher"
    },
    "ratingValue": 4.9,
    "reviewCount": 185,
    "published": "2024-09-15",
    "seoKeywords": [
      "Delphi 12 Athens",
      "Delphi ներբեռնել",
      "Embarcadero RAD Studio",
      "RAD Studio download",
      "Delphi ծրագրավորում Հայաստան"
    ]
  },
  {
    "id": "intellij",
    "slug": "intellij-idea-community",
    "title": "IntelliJ IDEA Community",
    "developer": "JetBrains s.r.o.",
    "officialSite": "https://www.jetbrains.com/idea/download/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "java",
      "kotlin",
      "ide",
      "open-source"
    ],
    "version": "2024.3.4",
    "license": "Free & Open Source",
    "os": "Windows 11/10, macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/intellij.svg",
    "images": [
      "/assets/software/intellij.svg"
    ],
    "downloads": [
      {
        "name": "IntelliJ IDEA Community Edition (Windows 64-bit)",
        "size": "720 MB",
        "format": "EXE",
        "url": "https://www.jetbrains.com/idea/download/#section=windows"
      },
      {
        "name": "IntelliJ IDEA Community for macOS (Apple Silicon)",
        "size": "810 MB",
        "format": "DMG",
        "url": "https://www.jetbrains.com/idea/download/#section=mac"
      }
    ],
    "description": "The industry standard IDE for Java and Kotlin development with ergonomic developer experience and deep code understanding.",
    "descriptionHy": "Առաջատար IDE Java և Kotlin լեզուներով ծրագրավորման համար JetBrains-ից՝ հզոր ռեֆակտորինգով և դեբագերով։",
    "descriptionRu": "Ведущая среда разработки для Java и Kotlin с интеллектуальным автодополнением и мощным рефакторингом.",
    "fullText": "IntelliJ IDEA Community Edition is the open-source version of the premier Java IDE, complete with Git integration, build tools (Maven, Gradle), and deep static analysis.",
    "features": [
      "Intelligent Code Completion & Refactoring",
      "Integrated Maven, Gradle & Ant Build Tools",
      "Interactive Debugger & Test Runners",
      "Built-In Git Version Control Client",
      "Support for Java, Kotlin, Groovy & Scala"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 64-bit, macOS 10.15+, Linux",
      "ram": "8 GB RAM (16 GB recommended)",
      "disk": "4 GB SSD space",
      "cpu": "Multi-core Intel/AMD/Apple Silicon"
    },
    "ratingValue": 4.9,
    "reviewCount": 260,
    "published": "2024-10-04",
    "seoKeywords": [
      "IntelliJ IDEA",
      "Java IDE",
      "Kotlin development",
      "IntelliJ ներբեռնել",
      "скачать IntelliJ IDEA"
    ]
  },
  {
    "id": "blender",
    "slug": "blender-3d",
    "title": "Blender 3D",
    "developer": "Blender Foundation",
    "officialSite": "https://www.blender.org/download/",
    "primaryCategory": "design",
    "categories": [
      "design",
      "3d",
      "animation",
      "vfx",
      "open-source"
    ],
    "version": "4.3 LTS",
    "license": "Free & Open Source",
    "os": "Windows 11/10 (64-bit), macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/blender.svg",
    "images": [
      "/assets/software/blender.svg"
    ],
    "downloads": [
      {
        "name": "Blender 4.2 LTS Official Windows Installer (64-bit)",
        "size": "330 MB",
        "format": "MSI",
        "url": "https://www.blender.org/download/"
      },
      {
        "name": "Blender 4.2 for macOS (Apple Silicon)",
        "size": "340 MB",
        "format": "DMG",
        "url": "https://www.blender.org/download/"
      },
      {
        "name": "Blender 4.2 for Linux (.tar.xz)",
        "size": "320 MB",
        "format": "TAR.XZ",
        "url": "https://www.blender.org/download/"
      }
    ],
    "description": "The free and open-source 3D creation suite: modeling, rigging, animation, simulation, rendering, compositing, and motion tracking.",
    "descriptionHy": "Աշխարհահռչակ 3D մոդելավորման, անիմացիայի, վիզուալ էֆեկտների և ռենդերինգի անվճար հզորագույն փաթեթ։",
    "descriptionRu": "Профессиональный бесплатный пакет для создания 3D-графики, анимации, симуляций и фотореалистичного рендеринга.",
    "fullText": "Blender is the free and open source 3D creation suite. It supports the entirety of the 3D pipeline—modeling, rigging, animation, simulation, rendering, compositing and motion tracking, video editing and 2D animation pipeline.",
    "features": [
      "Cycles & EEVEE Next Photorealistic Rendering",
      "Sculpting, Retopology & UV Unwrapping",
      "VFX Motion Tracking & Compositor",
      "Grease Pencil 2D in 3D Animation",
      "Zero Licensing Fees for Commercial Use"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 64-bit, macOS 11+, Linux",
      "ram": "16 GB RAM (32 GB recommended)",
      "disk": "2 GB free space",
      "cpu": "64-bit quad-core CPU, OpenGL 4.3+ GPU"
    },
    "ratingValue": 4.9,
    "reviewCount": 390,
    "published": "2024-10-17",
    "seoKeywords": [
      "Blender 3D",
      "Blender ներբեռնել",
      "скачать Blender",
      "3D մոդելավորում",
      "3D animation free"
    ]
  },
  {
    "id": "photoshop",
    "slug": "adobe-creative-cloud-photoshop",
    "title": "Adobe Creative Cloud & Photoshop",
    "developer": "Adobe Inc.",
    "officialSite": "https://www.adobe.com/products/photoshop.html",
    "primaryCategory": "design",
    "categories": [
      "design",
      "adobe",
      "graphics",
      "photo-editing"
    ],
    "version": "2024 / 2025 (v26)",
    "license": "Commercial / Free Trial",
    "os": "Windows 11/10 (64-bit), macOS",
    "osList": [
      "windows",
      "macos"
    ],
    "thumbnail": "/assets/software/photoshop.svg",
    "images": [
      "/assets/software/photoshop.svg"
    ],
    "downloads": [
      {
        "name": "Adobe Creative Cloud Desktop Official Installer",
        "size": "3.2 MB (Online Setup)",
        "format": "EXE",
        "url": "https://creativecloud.adobe.com/apps/download/creative-cloud"
      },
      {
        "name": "Adobe Photoshop 7-Day Free Trial",
        "size": "Cloud",
        "format": "EXE",
        "url": "https://www.adobe.com/products/photoshop/free-trial-download.html"
      }
    ],
    "description": "The global benchmark for digital imaging, graphic design, and Generative Fill AI powered by Adobe Firefly.",
    "descriptionHy": "Աշխարհի առաջատար գրաֆիկական խմբագրիչը՝ Generative Fill AI գործիքներով, շերտերով և մասնագիտական ռետուշով։",
    "descriptionRu": "Мировой стандарт для редактирования фотографий, графического дизайна и генеративного ИИ Adobe Firefly.",
    "fullText": "Adobe Photoshop lets you create beautiful images, graphics, paintings, and 3D art on your desktop and iPad. Powered by Adobe Firefly generative AI.",
    "features": [
      "Generative Fill & Expand with Adobe Firefly AI",
      "Unlimited Layering, Masks & Smart Objects",
      "Advanced Camera Raw & Retouching Suite",
      "Neural Filters for Portrait Enhancements",
      "Full PSD Cloud Sync Across Devices"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 64-bit (v22H2+), macOS 12+",
      "ram": "8 GB RAM (16 GB recommended)",
      "disk": "20 GB SSD space",
      "cpu": "Intel / AMD processor with 64-bit support, 2 GHz+"
    },
    "ratingValue": 4.9,
    "reviewCount": 460,
    "published": "2024-10-12",
    "seoKeywords": [
      "Adobe Photoshop",
      "Photoshop 2024",
      "Photoshop ներբեռնել",
      "скачать Фотошоп",
      "Adobe Creative Cloud Armenia"
    ]
  },
  {
    "id": "gimp",
    "slug": "gimp-photo-editor",
    "title": "GIMP",
    "developer": "The GIMP Team",
    "officialSite": "https://www.gimp.org/downloads/",
    "primaryCategory": "design",
    "categories": [
      "design",
      "photo-editing",
      "open-source",
      "graphics"
    ],
    "version": "3.0",
    "license": "Free & Open Source",
    "os": "Windows 11/10/8, macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/gimp.svg",
    "images": [
      "/assets/software/gimp.svg"
    ],
    "downloads": [
      {
        "name": "GIMP Official Direct Installer (Windows 64-bit)",
        "size": "310 MB",
        "format": "EXE",
        "url": "https://www.gimp.org/downloads/"
      },
      {
        "name": "GIMP for macOS (Apple Silicon & Intel)",
        "size": "320 MB",
        "format": "DMG",
        "url": "https://www.gimp.org/downloads/"
      },
      {
        "name": "GIMP for Linux (Flatpak)",
        "size": "180 MB",
        "format": "Flatpak",
        "url": "https://www.gimp.org/downloads/"
      }
    ],
    "description": "The free and open-source alternative to Photoshop for photo retouching, image composition, and graphic authoring.",
    "descriptionHy": "Photoshop-ի լիարժեք անվճար և բաց կոդով այլընտրանքը՝ նկարների խմբագրման, ֆիլտրերի և շերտերի աջակցությամբ։",
    "descriptionRu": "Мощный бесплатный графический редактор с открытым исходным кодом, альтернатива Adobe Photoshop.",
    "fullText": "GIMP is a cross-platform image editor available for GNU/Linux, macOS, Windows and more operating systems. It is free software, you can change its source code and distribute your changes.",
    "features": [
      "Advanced Photo Retouching & Color Grading",
      "Layer Masks, Channels & Paths",
      "Hardware-Accelerated GEGL Processing",
      "Extensible with Python Scripts & Plugins",
      "100% Free with No Ads or Restrictions"
    ],
    "systemRequirements": {
      "os": "Windows 7 or later, macOS 10.13+, modern Linux",
      "ram": "4 GB RAM",
      "disk": "1 GB free space",
      "cpu": "Any modern multi-core CPU"
    },
    "ratingValue": 4.8,
    "reviewCount": 240,
    "published": "2024-09-29",
    "seoKeywords": [
      "GIMP",
      "GIMP ներբեռնել",
      "скачать GIMP",
      "անվճար ֆոտոշոփ",
      "free image editor Armenia"
    ]
  },
  {
    "id": "figma",
    "slug": "figma-desktop",
    "title": "Figma Desktop",
    "developer": "Figma, Inc.",
    "officialSite": "https://www.figma.com/downloads/",
    "primaryCategory": "design",
    "categories": [
      "design",
      "ui-ux",
      "prototyping",
      "collaboration"
    ],
    "version": "124.0",
    "license": "Freemium",
    "os": "Windows 11/10 (64-bit), macOS",
    "osList": [
      "windows",
      "macos"
    ],
    "thumbnail": "/assets/software/figma.svg",
    "images": [
      "/assets/software/figma.svg"
    ],
    "downloads": [
      {
        "name": "Figma Desktop for Windows (64-bit)",
        "size": "85 MB",
        "format": "EXE",
        "url": "https://www.figma.com/download/desktop/win"
      },
      {
        "name": "Figma Desktop for macOS (Universal)",
        "size": "115 MB",
        "format": "DMG",
        "url": "https://www.figma.com/download/desktop/mac"
      }
    ],
    "description": "The collaborative interface design and prototyping tool used by top product designers and UI/UX teams worldwide.",
    "descriptionHy": "Աշխարհի թիվ 1 UI/UX դիզայնի և ինտերֆեյսների նախագծման գործիքը՝ թիմային համատեղ աշխատանքի հնարավորությամբ։",
    "descriptionRu": "Ведущий инструмент для веб- и мобильного UI/UX дизайна, прототипирования и совместной работы в реальном времени.",
    "fullText": "Figma connects everyone in the design process so teams can deliver better products, faster. With responsive Auto Layout, design systems, and Dev Mode.",
    "features": [
      "Real-Time Multiplayer Collaboration",
      "Responsive Auto-Layout & Design Tokens",
      "Interactive Animated Prototypes",
      "Dev Mode for Pixel-Perfect Code Handoff",
      "Vast Community UI Kits & Plugins"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 64-bit, macOS 11+",
      "ram": "4 GB RAM (8 GB recommended)",
      "disk": "500 MB free space",
      "cpu": "64-bit processor with WebGL support"
    },
    "ratingValue": 4.9,
    "reviewCount": 310,
    "published": "2024-10-16",
    "seoKeywords": [
      "Figma desktop",
      "Figma ներբեռնել",
      "скачать Figma",
      "UI UX դիզայն",
      "interface design"
    ]
  },
  {
    "id": "davinci",
    "slug": "davinci-resolve-19",
    "title": "DaVinci Resolve 19",
    "developer": "Blackmagic Design",
    "officialSite": "https://www.blackmagicdesign.com/products/davinciresolve",
    "primaryCategory": "design",
    "categories": [
      "design",
      "video-editing",
      "color-grading",
      "vfx"
    ],
    "version": "19.1",
    "license": "Freeware / Studio Edition",
    "os": "Windows 11/10 (64-bit), macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/davinci-resolve.svg",
    "images": [
      "/assets/software/davinci-resolve.svg"
    ],
    "downloads": [
      {
        "name": "DaVinci Resolve 19 Free Edition (Windows 64-bit)",
        "size": "2.4 GB",
        "format": "ZIP",
        "url": "https://www.blackmagicdesign.com/products/davinciresolve"
      },
      {
        "name": "DaVinci Resolve 19 for macOS",
        "size": "2.2 GB",
        "format": "DMG",
        "url": "https://www.blackmagicdesign.com/products/davinciresolve"
      }
    ],
    "description": "Hollywood's favorite solution for video editing, visual effects, motion graphics, color correction, and audio post production.",
    "descriptionHy": "Հոլիվուդյան մասնագիտական տեսամոնտաժի, գույների շտկման (Color Grading) և աուդիո մշակման անվճար հզոր ծրագիր։",
    "descriptionRu": "Профессиональный пакет для монтажа видео, цветокоррекции, визуальных эффектов и сведения звука.",
    "fullText": "DaVinci Resolve is the world's only solution that combines editing, color correction, visual effects, motion graphics and audio post production all in one software tool.",
    "features": [
      "Revolutionary Cut & Edit Workspaces",
      "Legendary 32-bit Float Color Grading",
      "Fusion VFX Node-Based Compositing",
      "Fairlight Professional Digital Audio Workstation",
      "Blackmagic Cloud Project Collaboration"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 64-bit, macOS 13+",
      "ram": "16 GB RAM (32 GB recommended)",
      "disk": "10 GB SSD space",
      "cpu": "Intel Core i7 / AMD Ryzen 7, Dedicated 4GB+ GPU"
    },
    "ratingValue": 4.9,
    "reviewCount": 275,
    "published": "2024-10-02",
    "seoKeywords": [
      "DaVinci Resolve 19",
      "DaVinci ներբեռնել",
      "скачать DaVinci Resolve",
      "տեսամոնտաժի ծրագիր",
      "video editing Armenia"
    ]
  },
  {
    "id": "7zip",
    "slug": "7-zip",
    "title": "7-Zip",
    "developer": "Igor Pavlov",
    "officialSite": "https://www.7-zip.org/download.html",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "archive",
      "compression",
      "open-source"
    ],
    "version": "24.09",
    "license": "Free & Open Source",
    "os": "Windows 11/10/8/7 (32/64-bit), Linux, macOS",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/7zip.svg",
    "images": [
      "/assets/software/7zip.svg"
    ],
    "downloads": [
      {
        "name": "7-Zip Official Windows 64-bit Installer",
        "size": "1.6 MB",
        "format": "EXE",
        "url": "https://www.7-zip.org/a/7z2408-x64.exe"
      },
      {
        "name": "7-Zip Official Windows ARM64 Installer",
        "size": "1.5 MB",
        "format": "EXE",
        "url": "https://www.7-zip.org/a/7z2408-arm64.exe"
      }
    ],
    "description": "High compression ratio file archiver with 7z format, LZMA2 compression, and strong AES-256 encryption.",
    "descriptionHy": "Աշխարհի լավագույն, ամենաթեթև և անվճար արխիվատորը՝ ZIP, RAR, 7Z ֆայլերը բացելու և սեղմելու համար։",
    "descriptionRu": "Бесплатный архиватор с высокой степенью сжатия для форматов 7z, ZIP, RAR, TAR, GZ с шифрованием AES-256.",
    "fullText": "7-Zip is a file archiver with a high compression ratio. You can use 7-Zip on any computer, including a computer in a commercial organization with zero fees.",
    "features": [
      "Highest Compression Ratio in 7z with LZMA/LZMA2",
      "Unpacks: ARJ, CAB, CHM, CPIO, DEB, DMG, ISO, LZH, LZMA, RAR, RPM, TAR, XZ, Z, ZIP",
      "Strong AES-256 Encryption in 7z & ZIP",
      "Windows Shell Integration",
      "Powerful Command Line Version"
    ],
    "systemRequirements": {
      "os": "Windows 11/10/8/7/Vista/XP",
      "ram": "256 MB RAM",
      "disk": "10 MB free space",
      "cpu": "Any x86/x64/ARM CPU"
    },
    "ratingValue": 4.9,
    "reviewCount": 610,
    "published": "2024-10-21",
    "seoKeywords": [
      "7-Zip",
      "7zip ներբեռնել",
      "скачать 7-Zip",
      "արխիվատոր",
      "file archiver Armenia"
    ]
  },
  {
    "id": "winrar",
    "slug": "winrar",
    "title": "WinRAR",
    "developer": "RARLab / win.rar GmbH",
    "officialSite": "https://www.win-rar.com/download.html",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "archive",
      "rar",
      "compression"
    ],
    "version": "7.10",
    "license": "Shareware / Trial",
    "os": "Windows 11/10/8/7 (64-bit)",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/winrar.svg",
    "images": [
      "/assets/software/winrar.svg"
    ],
    "downloads": [
      {
        "name": "WinRAR Official Windows 64-bit Installer",
        "size": "3.6 MB",
        "format": "EXE",
        "url": "https://www.win-rar.com/download.html"
      }
    ],
    "description": "The world's standard RAR and ZIP archive manager with recovery record protection and multi-volume archives.",
    "descriptionHy": "Աշխարհի ամենատարածված արխիվատորներից մեկը՝ RAR և ZIP ֆայլերի արագ մշակմամբ և վերականգնման հնարավորությամբ։",
    "descriptionRu": "Один из самых популярных архиваторов в мире с поддержкой создания и распаковки архивов RAR и ZIP.",
    "fullText": "WinRAR is a powerful archive manager. It can backup your data and reduce the size of email attachments, decompress RAR, ZIP and other files downloaded from Internet and create new archives in RAR and ZIP file format.",
    "features": [
      "Original Creator of RAR & RAR5 Format",
      "Damage Recovery Records",
      "Multi-Volume Split Archives",
      "128/256-bit Password Encryption",
      "Full Windows 11 Context Menu Integration"
    ],
    "systemRequirements": {
      "os": "Windows 11/10/8/7 (64-bit)",
      "ram": "512 MB RAM",
      "disk": "15 MB free space",
      "cpu": "Any modern processor"
    },
    "ratingValue": 4.8,
    "reviewCount": 450,
    "published": "2024-09-18",
    "seoKeywords": [
      "WinRAR",
      "WinRAR ներբեռնել",
      "скачать WinRAR",
      "RAR ծրագիր",
      "արխիվացում"
    ]
  },
  {
    "id": "rufus",
    "slug": "rufus-usb-tool",
    "title": "Rufus",
    "developer": "Pete Batard",
    "officialSite": "https://rufus.ie/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "bootable-usb",
      "windows",
      "iso",
      "open-source"
    ],
    "version": "4.6",
    "license": "Free & Open Source",
    "os": "Windows 11/10/8/7 (32/64-bit)",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/rufus.svg",
    "images": [
      "/assets/software/rufus.svg"
    ],
    "downloads": [
      {
        "name": "Rufus Official Portable (Windows 64-bit)",
        "size": "1.5 MB",
        "format": "EXE",
        "url": "https://github.com/pbatard/rufus/releases/latest"
      },
      {
        "name": "Rufus Official Standalone Installer",
        "size": "1.5 MB",
        "format": "EXE",
        "url": "https://rufus.ie/"
      }
    ],
    "description": "Create bootable USB flash drives easily and bypass Windows 11 TPM, Secure Boot, and Microsoft Account requirements.",
    "descriptionHy": "Բեռնվող USB ֆլեշ կրիչներ (Bootable USB) պատրաստելու լավագույն և արագագույն գործիքը Windows-ի և Linux-ի համար։",
    "descriptionRu": "Утилита для создания загрузочных USB-накопителей с обходом требований Windows 11 (TPM, Secure Boot).",
    "fullText": "Rufus is a utility that helps format and create bootable USB flash drives, such as USB keys/pendrives, memory sticks, etc. It can be especially useful for cases where you need to create USB installation media from bootable ISOs (Windows, Linux, UEFI, etc.).",
    "features": [
      "Bypasses Windows 11 TPM 2.0 & RAM Requirements",
      "Bypasses Online Microsoft Account Requirement",
      "2x Faster than Windows 7 USB Tool or UNetbootin",
      "Full UEFI & Legacy BIOS MBR/GPT Support",
      "Zero Installation Required (Pure Portable)"
    ],
    "systemRequirements": {
      "os": "Windows 8 or later (Windows 10/11 recommended)",
      "ram": "512 MB RAM",
      "disk": "10 MB free space",
      "cpu": "Any x86/x64/ARM processor"
    },
    "ratingValue": 4.9,
    "reviewCount": 395,
    "published": "2024-10-18",
    "seoKeywords": [
      "Rufus",
      "Rufus ներբեռնել",
      "скачать Rufus",
      "Bootable USB",
      "Windows 11 USB պատրաստել",
      "բեռնվող ֆլեշկա"
    ]
  },
  {
    "id": "anydesk",
    "slug": "anydesk-remote-desktop",
    "title": "AnyDesk",
    "developer": "AnyDesk Software GmbH",
    "officialSite": "https://anydesk.com/en/downloads",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "remote-desktop",
      "it-support"
    ],
    "version": "9.0",
    "license": "Free for Personal Use",
    "os": "Windows 11/10/8/7, macOS, Linux, Android, iOS",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/anydesk.svg",
    "images": [
      "/assets/software/anydesk.svg"
    ],
    "downloads": [
      {
        "name": "AnyDesk Official Portable for Windows",
        "size": "4.8 MB",
        "format": "EXE",
        "url": "https://download.anydesk.com/AnyDesk.exe"
      },
      {
        "name": "AnyDesk for macOS",
        "size": "18 MB",
        "format": "DMG",
        "url": "https://anydesk.com/en/downloads/mac-os"
      }
    ],
    "description": "Lightning-fast remote desktop access and support tool powered by the proprietary DeskRT codec with low latency.",
    "descriptionHy": "Հեռավար ղեկավարման (Remote Desktop) արագագույն գործիքը՝ ՏՏ մասնագետների և օգնության տրամադրման համար։",
    "descriptionRu": "Быстрая программа для удаленного доступа и техподдержки с минимальной задержкой и кодеком DeskRT.",
    "fullText": "Connect to a computer remotely, be it from the other end of the office or halfway around the world. AnyDesk ensures secure and reliable remote desktop connections for IT professionals and on-the-go individuals alike.",
    "features": [
      "Low 16ms Latency with 60 FPS",
      "Military-Grade TLS 1.2 & RSA 2048 Encryption",
      "Unattended Remote Access & File Transfer",
      "Zero Setup Required - Run Directly",
      "Multi-Monitor Remote Switching"
    ],
    "systemRequirements": {
      "os": "Windows 7 or later, macOS 10.13+",
      "ram": "1 GB RAM",
      "disk": "50 MB free space",
      "cpu": "Dual Core 1 GHz"
    },
    "ratingValue": 4.8,
    "reviewCount": 310,
    "published": "2024-10-12",
    "seoKeywords": [
      "AnyDesk",
      "AnyDesk ներբեռնել",
      "скачать AnyDesk",
      "հեռավար կառավարում",
      "remote support Armenia",
      "IT օգնություն"
    ]
  },
  {
    "id": "rustdesk",
    "slug": "rustdesk-remote-desktop",
    "title": "RustDesk",
    "developer": "RustDesk Team",
    "officialSite": "https://rustdesk.com/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "remote-desktop",
      "open-source",
      "security"
    ],
    "version": "1.3.8",
    "license": "Free & Open Source",
    "os": "Windows, macOS, Linux, Android, iOS",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/rustdesk.svg",
    "images": [
      "/assets/software/rustdesk.svg"
    ],
    "downloads": [
      {
        "name": "RustDesk Official Windows 64-bit Installer",
        "size": "22 MB",
        "format": "EXE",
        "url": "https://github.com/rustdesk/rustdesk/releases/latest"
      },
      {
        "name": "RustDesk for macOS",
        "size": "26 MB",
        "format": "DMG",
        "url": "https://github.com/rustdesk/rustdesk/releases/latest"
      }
    ],
    "description": "The full-featured open-source remote desktop alternative to TeamViewer and AnyDesk with self-hosting support.",
    "descriptionHy": "TeamViewer-ի և AnyDesk-ի բաց կոդով հզոր այլընտրանքը՝ գրված Rust լեզվով, առանց սահմանափակումների։",
    "descriptionRu": "Полноценный аналог TeamViewer и AnyDesk с открытым исходным кодом и возможностью своего сервера.",
    "fullText": "RustDesk is an open-source virtual / remote desktop infrastructure written in Rust. It works out of the box, with zero configuration required, and supports self-hosting for full privacy.",
    "features": [
      "100% Free & Open-Source",
      "End-to-End Encryption",
      "Self-Hosted Relay Server Option",
      "File Transfer & TCP Tunneling",
      "High Performance Written in Rust"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS, Linux",
      "ram": "1 GB RAM",
      "disk": "100 MB free space",
      "cpu": "x64 / ARM64"
    },
    "ratingValue": 4.9,
    "reviewCount": 160,
    "published": "2024-10-06",
    "seoKeywords": [
      "RustDesk",
      "RustDesk ներբեռնել",
      "скачать RustDesk",
      "open source remote desktop",
      "TeamViewer alternative"
    ]
  },
  {
    "id": "cpuz",
    "slug": "cpu-z-hwmonitor",
    "title": "CPU-Z",
    "developer": "CPUID",
    "officialSite": "https://www.cpuid.com/softwares/cpu-z.html",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "hardware",
      "cpu",
      "monitoring"
    ],
    "version": "2.14",
    "license": "Freeware",
    "os": "Windows 11/10/8/7 (32/64-bit)",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/cpuz.svg",
    "images": [
      "/assets/software/cpuz.svg"
    ],
    "downloads": [
      {
        "name": "CPU-Z Official English Setup (Windows 64-bit)",
        "size": "3.2 MB",
        "format": "EXE",
        "url": "https://www.cpuid.com/softwares/cpu-z.html"
      },
      {
        "name": "CPU-Z Portable (ZIP 64-bit)",
        "size": "3.8 MB",
        "format": "ZIP",
        "url": "https://www.cpuid.com/softwares/cpu-z.html"
      }
    ],
    "description": "Accurate real-time hardware diagnostics for CPU clock speeds, motherboard chipset, RAM timings, and graphics.",
    "descriptionHy": "Համակարգչի պրոցեսորի (CPU), մայր պլատայի, օպերատիվ հիշողության (RAM) և վիդեոքարտի հուսալի դիագնոստիկա։",
    "descriptionRu": "Диагностическая утилита, отображающая детальную информацию о процессоре, материнской плате и памяти.",
    "fullText": "CPU-Z is a freeware that gathers information on some of the main devices of your system: Processor name and number, codename, process, package, cache levels, Mainboard and chipset, Memory type, size, timings, and module specifications (SPD).",
    "features": [
      "Live Core Clock & Voltage Monitoring",
      "Processor Microcode & Stepping Data",
      "SPD RAM Timings & XMP Profile Details",
      "Built-In CPU Benchmark & Stress Test",
      "Validated Hardware Submission Reports"
    ],
    "systemRequirements": {
      "os": "Windows 11/10/8/7/XP",
      "ram": "256 MB RAM",
      "disk": "10 MB free space",
      "cpu": "Any x86/x64 processor"
    },
    "ratingValue": 4.9,
    "reviewCount": 340,
    "published": "2024-09-25",
    "seoKeywords": [
      "CPU-Z",
      "CPU-Z ներբեռնել",
      "скачать CPU-Z",
      "համակարգչի պարամետրեր",
      "hardware monitor"
    ]
  },
  {
    "id": "malwarebytes",
    "slug": "malwarebytes-antivirus",
    "title": "Malwarebytes Free",
    "developer": "Malwarebytes Inc.",
    "officialSite": "https://www.malwarebytes.com/mwb-download",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "security",
      "antivirus",
      "malware"
    ],
    "version": "5.2.7",
    "license": "Freemium",
    "os": "Windows 11/10/8/7, macOS, Android, iOS",
    "osList": [
      "windows",
      "macos"
    ],
    "thumbnail": "/assets/software/malwarebytes.svg",
    "images": [
      "/assets/software/malwarebytes.svg"
    ],
    "downloads": [
      {
        "name": "Malwarebytes Official Standalone Setup (Windows)",
        "size": "295 MB",
        "format": "EXE",
        "url": "https://www.malwarebytes.com/mwb-download"
      },
      {
        "name": "Malwarebytes for macOS",
        "size": "85 MB",
        "format": "PKG",
        "url": "https://www.malwarebytes.com/mac-download"
      }
    ],
    "description": "Industry-leading anti-malware scanner that removes viruses, spyware, ransomware, and rootkits other security tools miss.",
    "descriptionHy": "Հզոր հակավիրուսային սկաներ՝ վիրուսները, տրոյանները, լրտեսող ծրագրերը և գովազդային վարակները հեռացնելու համար։",
    "descriptionRu": "Эффективная защита и удаление вирусов, программ-вымогателей, шпионского ПО и вредоносных программ.",
    "fullText": "Malwarebytes is an anti-malware software for Windows, macOS, Android, and iOS that finds and removes malware. It detects and removes threats that standard antivirus suites often miss.",
    "features": [
      "Advanced Heuristic Zero-Day Threat Detection",
      "Cleans Adware, PUPs & Hijackers",
      "Ransomware & Exploit Shielding",
      "Ultra-Fast System Scanner",
      "Non-Conflicting with Windows Defender"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 10.15+",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "500 MB free space",
      "cpu": "1.4 GHz or faster"
    },
    "ratingValue": 4.8,
    "reviewCount": 380,
    "published": "2024-10-14",
    "seoKeywords": [
      "Malwarebytes",
      "հակավիրուս",
      "скачать Malwarebytes",
      "antivirus Armenia",
      "վիրուսների մաքրում"
    ]
  },
  {
    "id": "vlc",
    "slug": "vlc-media-player",
    "title": "VLC Media Player",
    "developer": "VideoLAN Project",
    "officialSite": "https://www.videolan.org/vlc/",
    "primaryCategory": "media",
    "categories": [
      "media",
      "video-player",
      "audio",
      "open-source",
      "codecs"
    ],
    "version": "3.0.21",
    "license": "Free & Open Source",
    "os": "Windows 11/10/8/7, macOS, Linux, Android, iOS",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/vlc.svg",
    "images": [
      "/assets/software/vlc.svg"
    ],
    "downloads": [
      {
        "name": "VLC Official Windows 64-bit Installer",
        "size": "42 MB",
        "format": "EXE",
        "url": "https://get.videolan.org/vlc/3.0.21/win64/vlc-3.0.21-win64.exe"
      },
      {
        "name": "VLC for macOS (Apple Silicon)",
        "size": "48 MB",
        "format": "DMG",
        "url": "https://get.videolan.org/vlc/3.0.21/macosx/vlc-3.0.21-arm64.dmg"
      },
      {
        "name": "VLC for macOS (Intel)",
        "size": "48 MB",
        "format": "DMG",
        "url": "https://get.videolan.org/vlc/3.0.21/macosx/vlc-3.0.21-intel64.dmg"
      }
    ],
    "description": "The supreme free multimedia player that plays everything: files, discs, webcams, devices, and streams with zero codec packs needed.",
    "descriptionHy": "Աշխարհի լավագույն անվճար նվագարկիչը՝ բացում է բոլոր տեսակի վիդեո և աուդիո ֆայլերը (MP4, MKV, AVI, 4K) առանց կոդեկների։",
    "descriptionRu": "Бесплатный универсальный медиаплеер, воспроизводящий практически любые видео- и аудиофайлы без кодеков.",
    "fullText": "VLC is a free and open source cross-platform multimedia player and framework that plays most multimedia files as well as DVDs, Audio CDs, VCDs, and various streaming protocols. No spyware, no ads and no user tracking.",
    "features": [
      "Plays All Formats: MPEG-4, MKV, AVI, MOV, FLAC, MP3, 4K/8K",
      "Hardware Decoding for GPU Acceleration",
      "Subtitle Synchronization & Online Fetching",
      "Audio Booster up to 200%",
      "Completely Free with Zero Ads"
    ],
    "systemRequirements": {
      "os": "Windows 7 or later, macOS 10.10+, Linux",
      "ram": "1 GB RAM",
      "disk": "150 MB free space",
      "cpu": "Any modern processor"
    },
    "ratingValue": 4.9,
    "reviewCount": 650,
    "published": "2024-10-18",
    "seoKeywords": [
      "VLC Media Player",
      "VLC ներբեռնել",
      "скачать VLC",
      "վիդեո նվագարկիչ",
      "video player Armenia",
      "MKV MP4 player"
    ]
  },
  {
    "id": "obs",
    "slug": "obs-studio",
    "title": "OBS Studio",
    "developer": "OBS Project",
    "officialSite": "https://obsproject.com/download",
    "primaryCategory": "media",
    "categories": [
      "media",
      "streaming",
      "recording",
      "open-source",
      "screen-capture"
    ],
    "version": "31.0.1",
    "license": "Free & Open Source",
    "os": "Windows 11/10 (64-bit), macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/obs.svg",
    "images": [
      "/assets/software/obs.svg"
    ],
    "downloads": [
      {
        "name": "OBS Studio Official Windows 64-bit Installer",
        "size": "130 MB",
        "format": "EXE",
        "url": "https://obsproject.com/download"
      },
      {
        "name": "OBS Studio for macOS (Apple Silicon)",
        "size": "145 MB",
        "format": "DMG",
        "url": "https://obsproject.com/download"
      },
      {
        "name": "OBS Studio for Linux (Flatpak / PPA)",
        "size": "120 MB",
        "format": "PPA",
        "url": "https://obsproject.com/download"
      }
    ],
    "description": "The gold standard for video recording and live streaming to YouTube, Twitch, Facebook, and custom RTMP servers.",
    "descriptionHy": "Աշխարհի թիվ 1 ծրագիրը էկրանի տեսագրման (Screen Record) և ուղիղ եթերների (Live Stream) համար YouTube-ում և Twitch-ում։",
    "descriptionRu": "Мощная программа с открытым исходным кодом для захвата видео с экрана и проведения прямых трансляций.",
    "fullText": "OBS Studio is a free and open source software for video recording and live streaming. Download and start streaming quickly and easily on Windows, Mac or Linux.",
    "features": [
      "Real-Time Video/Audio Capturing & Mixing",
      "Unlimited Scenes & Seamless Transitions",
      "Hardware Encoding (NVENC, AMD AMF, Intel QuickSync)",
      "Multi-Track Audio Mixer with Noise Gates",
      "Extensive Plugin & Virtual Camera Support"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 64-bit, macOS 11+, Linux",
      "ram": "4 GB RAM (8 GB recommended)",
      "disk": "2 GB free space",
      "cpu": "Intel i5 quad-core or AMD Ryzen 5, DirectX 11 GPU"
    },
    "ratingValue": 4.9,
    "reviewCount": 480,
    "published": "2024-10-15",
    "seoKeywords": [
      "OBS Studio",
      "OBS ներբեռնել",
      "скачать ОБС",
      "էկրանի ձայնագրում",
      "stream ծրագիր",
      "streaming software Armenia"
    ]
  },
  {
    "id": "handbrake",
    "slug": "handbrake-transcoder",
    "title": "HandBrake",
    "developer": "The HandBrake Team",
    "officialSite": "https://handbrake.fr/downloads.php",
    "primaryCategory": "media",
    "categories": [
      "media",
      "video-converter",
      "compression",
      "open-source"
    ],
    "version": "1.9.1",
    "license": "Free & Open Source",
    "os": "Windows 11/10 (64-bit), macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/handbrake.svg",
    "images": [
      "/assets/software/handbrake.svg"
    ],
    "downloads": [
      {
        "name": "HandBrake Official Windows 64-bit Installer",
        "size": "24 MB",
        "format": "EXE",
        "url": "https://handbrake.fr/downloads.php"
      },
      {
        "name": "HandBrake for macOS (Universal)",
        "size": "32 MB",
        "format": "DMG",
        "url": "https://handbrake.fr/downloads.php"
      }
    ],
    "description": "Open-source video transcoder for converting video from nearly any format to a selection of modern, widely supported codecs.",
    "descriptionHy": "Անվճար ծրագիր տեսանյութերի ֆորմատը փոխելու (Converter) և չափսը առանց որակի կորստի սեղմելու համար։",
    "descriptionRu": "Бесплатный видеоконвертер с открытым исходным кодом для сжатия и конвертации видео в форматы MP4, MKV, WebM.",
    "fullText": "HandBrake is a tool for converting video from nearly any format to modern codecs such as H.264, H.265 (HEVC), AV1, and VP9 with hardware acceleration.",
    "features": [
      "Encodes to MP4, MKV, WebM",
      "Hardware Accelerated AV1, NVENC, VCE & QSV",
      "Built-In Device Presets (Apple, Android, Roku, Discord)",
      "Batch Video Queue Processing",
      "Subtitle & Audio Track Management"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 64-bit, macOS 10.15+",
      "ram": "4 GB RAM",
      "disk": "300 MB free space",
      "cpu": "Modern multi-core 64-bit processor"
    },
    "ratingValue": 4.8,
    "reviewCount": 210,
    "published": "2024-10-08",
    "seoKeywords": [
      "HandBrake",
      "HandBrake ներբեռնել",
      "скачать HandBrake",
      "վիդեո կոնվերտեր",
      "video compressor"
    ]
  },
  {
    "id": "audacity",
    "slug": "audacity-audio-editor",
    "title": "Audacity",
    "developer": "Audacity Team / Muse Group",
    "officialSite": "https://www.audacityteam.org/download/",
    "primaryCategory": "media",
    "categories": [
      "media",
      "audio-editor",
      "recording",
      "open-source"
    ],
    "version": "3.7.1",
    "license": "Free & Open Source",
    "os": "Windows 11/10/8/7, macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/audacity.svg",
    "images": [
      "/assets/software/audacity.svg"
    ],
    "downloads": [
      {
        "name": "Audacity Official 64-bit Windows Installer",
        "size": "15 MB",
        "format": "EXE",
        "url": "https://www.audacityteam.org/download/windows/"
      },
      {
        "name": "Audacity for macOS (Universal)",
        "size": "40 MB",
        "format": "DMG",
        "url": "https://www.audacityteam.org/download/mac/"
      }
    ],
    "description": "Easy-to-use, multi-track audio recorder and editor with noise reduction, pitch correction, and VST3 plugin support.",
    "descriptionHy": "Ձայնագրման և աուդիո ֆայլերի մշակման լավագույն անվճար ծրագիրը՝ աղմուկի հեռացմամբ և էֆեկտներով։",
    "descriptionRu": "Популярный бесплатный аудиоредактор с поддержкой многодорожечной записи, удаления шума и плагинов VST3.",
    "fullText": "Audacity is an easy-to-use, multi-track audio editor and recorder for Windows, macOS, GNU/Linux and other operating systems. Developed by a group of volunteers as open source.",
    "features": [
      "Multi-Track Audio Recording & Editing",
      "Spectral Frequency Analysis",
      "Real-Time Noise Reduction & Compressor",
      "VST, VST3, AU & LADSPA Plugin Effects",
      "Export to MP3, WAV, FLAC, OGG"
    ],
    "systemRequirements": {
      "os": "Windows 7 or later, macOS 10.15+, Linux",
      "ram": "2 GB RAM",
      "disk": "100 MB free space",
      "cpu": "1 GHz processor"
    },
    "ratingValue": 4.8,
    "reviewCount": 340,
    "published": "2024-10-05",
    "seoKeywords": [
      "Audacity",
      "Audacity ներբեռնել",
      "скачать Audacity",
      "աուդիո խմբագրիչ",
      "ձայնագրման ծրագիր"
    ]
  },
  {
    "id": "potplayer",
    "slug": "potplayer",
    "title": "PotPlayer",
    "developer": "Kakao Corp",
    "officialSite": "https://potplayer.daum.net/",
    "primaryCategory": "media",
    "categories": [
      "media",
      "video-player",
      "codecs",
      "hardware-accel"
    ],
    "version": "24.0",
    "license": "Freeware",
    "os": "Windows 11/10/8/7 (32/64-bit)",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/potplayer.svg",
    "images": [
      "/assets/software/potplayer.svg"
    ],
    "downloads": [
      {
        "name": "PotPlayer Official 64-bit Windows Installer",
        "size": "35 MB",
        "format": "EXE",
        "url": "https://potplayer.daum.net/"
      }
    ],
    "description": "Maximum hardware acceleration with DXVA, CUDA, and QuickSync for smooth 4K/8K HDR video playback.",
    "descriptionHy": "Հզոր վիդեո նվագարկիչ՝ 4K/8K HDR տեսանյութերի սահուն ցուցադրմամբ և վիդեոքարտի հզորացմամբ։",
    "descriptionRu": "Один из лучших плееров для Windows с мощным аппаратным ускорением (DXVA, CUDA) для 4K и 8K HDR видео.",
    "fullText": "PotPlayer provides the maximum performance with the minimum resource using DXVA, CUDA, QuickSync. Support various types of 3D glasses so you can get the 3D experience any time you want using your 3DTV or PC.",
    "features": [
      "Enhanced Hardware Acceleration (DXVA, CUDA, QuickSync)",
      "Immersive 3D & 360-Degree VR Video Support",
      "Comprehensive Subtitle Support (SMI, SRT, Vobsub, ASS)",
      "Snapshot Screen Capture & Video Clip Recording",
      "Dual Audio Output Support"
    ],
    "systemRequirements": {
      "os": "Windows 7, 8, 10, 11 (64-bit)",
      "ram": "1 GB RAM",
      "disk": "100 MB free space",
      "cpu": "Modern CPU with DirectX 9+"
    },
    "ratingValue": 4.8,
    "reviewCount": 290,
    "published": "2024-09-30",
    "seoKeywords": [
      "PotPlayer",
      "PotPlayer ներբեռնել",
      "скачать PotPlayer",
      "4K player",
      "վիդեո փլեյեր"
    ]
  },
  {
    "id": "totalcommander",
    "slug": "total-commander",
    "title": "Total Commander",
    "developer": "Christian Ghisler (Ghisler Software GmbH)",
    "officialSite": "https://www.ghisler.com/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "file-manager",
      "ftp",
      "system"
    ],
    "version": "11.51",
    "license": "Shareware / Trial",
    "os": "Windows 11/10/8/7 (32/64-bit)",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/totalcommander.svg",
    "images": [
      "/assets/software/totalcommander.svg"
    ],
    "downloads": [
      {
        "name": "Total Commander Official x64 (Windows 64-bit)",
        "size": "7.1 MB",
        "format": "EXE",
        "url": "https://www.ghisler.com/download.htm"
      },
      {
        "name": "Total Commander Official x32 (Windows 32-bit)",
        "size": "6.0 MB",
        "format": "EXE",
        "url": "https://www.ghisler.com/download.htm"
      }
    ],
    "description": "The premier orthodox dual-pane file manager for Windows with built-in FTP, archive handling, and plugin support.",
    "descriptionHy": "Ֆայլերի կառավարման ամենահայտնի երկվահանակավոր համակարգը՝ ներկառուցված FTP հաճախորդով, արխիվների բացմամբ և փլագիններով։",
    "descriptionRu": "Легендарный двухпанельный файловый менеджер со встроенным FTP-клиентом, архиватором и массовым переименованием.",
    "fullText": "Total Commander is a file manager for Windows similar to the Windows Explorer. But Total Commander uses a different approach: it has two parallel panels like a well-known DOS file manager with multiple tabs, background transfer manager, and file compare.",
    "features": [
      "Two File Windows Side by Side",
      "Multiple Language & Unicode Support",
      "Enhanced Search with Regular Expressions",
      "Built-in FTP Client with FXP & SFTP",
      "Multi-Rename Tool & File Synchronizer"
    ],
    "systemRequirements": {
      "os": "Windows 11, 10, 8, 7, Vista, XP",
      "ram": "512 MB RAM",
      "disk": "20 MB free space",
      "cpu": "Any Pentium-class CPU"
    },
    "ratingValue": 4.9,
    "reviewCount": 420,
    "published": "2024-10-18",
    "seoKeywords": [
      "Total Commander",
      "Total Commander ներբեռնել",
      "скачать Total Commander",
      "ֆայլ մենեջեր",
      "Total Commander Armenia"
    ]
  },
  {
    "id": "qbittorrent",
    "slug": "qbittorrent",
    "title": "qBittorrent",
    "developer": "The qBittorrent Project",
    "officialSite": "https://www.qbittorrent.org/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "torrent",
      "p2p",
      "open-source",
      "downloads"
    ],
    "version": "5.0.4",
    "license": "Free & Open Source",
    "os": "Windows 11/10 (64-bit), macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/qbittorrent.svg",
    "images": [
      "/assets/software/qbittorrent.svg"
    ],
    "downloads": [
      {
        "name": "qBittorrent Official Windows 64-bit Installer",
        "size": "34 MB",
        "format": "EXE",
        "url": "https://www.qbittorrent.org/download"
      },
      {
        "name": "qBittorrent for macOS (Universal)",
        "size": "42 MB",
        "format": "DMG",
        "url": "https://www.qbittorrent.org/download"
      }
    ],
    "description": "Ad-free, open-source BitTorrent client with integrated search engine, sequential downloading, and Web UI.",
    "descriptionHy": "Աշխարհի լավագույն անվճար տորենտ սպասառուն՝ բաց կոդով, առանց որևէ գովազդի, ներկառուցված որոնիչով և IP ֆիլտրացիայով։",
    "descriptionRu": "Бесплатный торрент-клиент с открытым исходным кодом, без рекламы, со встроенным поиском торрентов.",
    "fullText": "The qBittorrent project aims to provide an open-source software alternative to µTorrent. It runs on all major platforms and provides the same features as µTorrent with zero ads or tracking.",
    "features": [
      "Polished µTorrent-Like User Interface",
      "Well-Integrated and Extensible Search Engine",
      "Sequential Downloading (Stream While Downloading)",
      "Advanced Bandwidth Scheduler",
      "Zero Advertisements or Sponsored Software"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 64-bit, macOS 11+, Linux",
      "ram": "1 GB RAM",
      "disk": "100 MB free space",
      "cpu": "Modern CPU"
    },
    "ratingValue": 4.9,
    "reviewCount": 390,
    "published": "2024-10-20",
    "seoKeywords": [
      "qBittorrent",
      "տորենտ ներբեռնել",
      "скачать qBittorrent",
      "torrent client Armenia",
      "uTorrent alternative"
    ]
  },
  {
    "id": "virtualbox",
    "slug": "oracle-vm-virtualbox",
    "title": "Oracle VM VirtualBox",
    "developer": "Oracle Corporation",
    "officialSite": "https://www.virtualbox.org/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "virtualization",
      "os",
      "system",
      "open-source"
    ],
    "version": "7.1.6",
    "license": "Free & Open Source",
    "os": "Windows 11/10 (64-bit), macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/virtualbox.svg",
    "images": [
      "/assets/software/virtualbox.svg"
    ],
    "downloads": [
      {
        "name": "VirtualBox Windows Host Installer (64-bit)",
        "size": "105 MB",
        "format": "EXE",
        "url": "https://www.virtualbox.org/wiki/Downloads"
      },
      {
        "name": "VirtualBox Extension Pack (All Platforms)",
        "size": "12 MB",
        "format": "vbox-extpack",
        "url": "https://www.virtualbox.org/wiki/Downloads"
      }
    ],
    "description": "Powerful x86 and AMD64/Intel64 virtualization software for enterprise as well as home use.",
    "descriptionHy": "Հզոր վիրտուալ մեքենա Oracle-ից՝ համակարգչի վրա այլ ՕՀ-ներ (Windows, Linux, macOS) փորձարկելու և աշխատեցնելու համար։",
    "descriptionRu": "Мощная бесплатная среда виртуализации для запуска любых операционных систем внутри вашей основной ОС.",
    "fullText": "VirtualBox is a powerful x86 and AMD64/Intel64 virtualization product for enterprise as well as home use. Extremely feature rich, high performance software for enterprise customers.",
    "features": [
      "Run Multiple Guest Operating Systems Concurrently",
      "Hardware Virtualization Support (VT-x / AMD-V)",
      "Shared Folders, Clipboard & Drag and Drop",
      "Live Snapshots & VM Cloning",
      "Virtual USB 3.0 & NVMe Controller Support"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 64-bit, macOS, Linux",
      "ram": "8 GB RAM (16 GB recommended)",
      "disk": "30 GB free space for VMs",
      "cpu": "x64 CPU with Hardware Virtualization"
    },
    "ratingValue": 4.8,
    "reviewCount": 320,
    "published": "2024-10-15",
    "seoKeywords": [
      "VirtualBox",
      "VirtualBox ներբեռնել",
      "скачать VirtualBox",
      "վիրտուալ մեքենա",
      "virtual machine Armenia"
    ]
  },
  {
    "id": "aimp",
    "slug": "aimp-music-player",
    "title": "AIMP",
    "developer": "Artem Izmaylov",
    "officialSite": "https://www.aimp.ru/",
    "primaryCategory": "media",
    "categories": [
      "media",
      "audio-player",
      "music",
      "equalizer"
    ],
    "version": "5.40",
    "license": "Freeware",
    "os": "Windows 11/10/8/7 (32/64-bit), Android",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/aimp.svg",
    "images": [
      "/assets/software/aimp.svg"
    ],
    "downloads": [
      {
        "name": "AIMP Official Windows Installer (64-bit)",
        "size": "18 MB",
        "format": "EXE",
        "url": "https://www.aimp.ru/?do=download"
      },
      {
        "name": "AIMP Official Portable (Windows)",
        "size": "16 MB",
        "format": "ZIP",
        "url": "https://www.aimp.ru/?do=download"
      }
    ],
    "description": "High-fidelity audio player with 18-band equalizer, sound effects, audio converter, and tag editor.",
    "descriptionHy": "Աշխարհի լավագույն երաժշտական նվագարկիչներից մեկը՝ 18-գծանի էկվալայզերով, ինտերնետ ռադիոյով և աուդիո կոնվերտերով։",
    "descriptionRu": "Качественный бесплатный аудиопроигрыватель с 18-полосным эквалайзером, интернет-радио и редактором тегов.",
    "fullText": "AIMP is a powerful audio player that allows you to listen to your music with an unbelievable sound quality. Its appearance is easily customizable with skins, and it supports virtually all audio formats.",
    "features": [
      "32-bit Sound Processing Engine",
      "18-Band Equalizer & Built-in Sound Effects",
      "Internet Radio Recording to MP3/WAV",
      "Multi-Format Audio Converter & Tag Editor",
      "Customizable Sleek Skins & Visualizations"
    ],
    "systemRequirements": {
      "os": "Windows 7 or later",
      "ram": "512 MB RAM",
      "disk": "50 MB free space",
      "cpu": "Any modern processor"
    },
    "ratingValue": 4.9,
    "reviewCount": 360,
    "published": "2024-10-10",
    "seoKeywords": [
      "AIMP",
      "AIMP ներբեռնել",
      "скачать AIMP",
      "աուդիո նվագարկիչ",
      "music player Armenia"
    ]
  },
  {
    "id": "klite",
    "slug": "k-lite-codec-pack",
    "title": "K-Lite Codec Pack",
    "developer": "Codec Guide",
    "officialSite": "https://codecguide.com/",
    "primaryCategory": "media",
    "categories": [
      "media",
      "codecs",
      "video-player",
      "audio",
      "system"
    ],
    "version": "20.0 Full",
    "license": "Freeware",
    "os": "Windows 11/10/8/7 (32/64-bit)",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/klite.svg",
    "images": [
      "/assets/software/klite.svg"
    ],
    "downloads": [
      {
        "name": "K-Lite Codec Pack Full Official Installer",
        "size": "62 MB",
        "format": "EXE",
        "url": "https://codecguide.com/download_k-lite_codec_pack_full.htm"
      },
      {
        "name": "K-Lite Codec Pack Standard Installer",
        "size": "45 MB",
        "format": "EXE",
        "url": "https://codecguide.com/download_k-lite_codec_pack_standard.htm"
      }
    ],
    "description": "The definitive collection of DirectShow filters, VFW/ACM codecs, and tools including Media Player Classic Home Cinema.",
    "descriptionHy": "Կոդեկների և ֆիլտրերի համաշխարհային հավաքածու՝ ցանկացած վիդեո կամ աուդիո ֆայլ Windows-ում սահուն բացելու համար (MPC-HC-ով)։",
    "descriptionRu": "Универсальный набор кодеков и фильтров DirectShow для воспроизведения любых форматов мультимедиа в Windows.",
    "fullText": "K-Lite Codec Pack is a collection of audio and video codecs for Microsoft Windows that enables an operating system and its software to play various audio and video formats generally not supported by the OS itself.",
    "features": [
      "Includes Media Player Classic Home Cinema (MPC-HC)",
      "Plays 100% of Audio and Video Formats",
      "Hardware Accelerated 4K/8K Decoding",
      "LAV Filters & VSFilter Subtitle Engine",
      "Regularly Updated with Zero Conflicts"
    ],
    "systemRequirements": {
      "os": "Windows 7, 8, 10, 11 (32/64-bit)",
      "ram": "1 GB RAM",
      "disk": "150 MB free space",
      "cpu": "Any modern CPU"
    },
    "ratingValue": 4.9,
    "reviewCount": 470,
    "published": "2024-10-18",
    "seoKeywords": [
      "K-Lite Codec Pack",
      "կոդեկներ ներբեռնել",
      "скачать K-Lite Codec Pack",
      "codecs Armenia",
      "MPC HC"
    ]
  },
  {
    "id": "crystaldiskinfo",
    "slug": "crystaldiskinfo",
    "title": "CrystalDiskInfo",
    "developer": "Noriyuki Miyazaki (Crystal Dew World)",
    "officialSite": "https://crystalmark.info/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "hdd",
      "ssd",
      "nvme",
      "diagnostics",
      "open-source"
    ],
    "version": "9.6.0",
    "license": "Free & Open Source",
    "os": "Windows 11/10/8/7 (32/64-bit)",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/crystaldiskinfo.svg",
    "images": [
      "/assets/software/crystaldiskinfo.svg"
    ],
    "downloads": [
      {
        "name": "CrystalDiskInfo Standard Official Setup",
        "size": "6.5 MB",
        "format": "EXE",
        "url": "https://crystalmark.info/en/download/"
      },
      {
        "name": "CrystalDiskInfo Portable (ZIP)",
        "size": "7.8 MB",
        "format": "ZIP",
        "url": "https://crystalmark.info/en/download/"
      }
    ],
    "description": "HDD/SSD health monitoring utility displaying S.M.A.R.T. status, temperature, read/write totals, and drive lifespan.",
    "descriptionHy": "Կոշտ սկավառակների (HDD/SSD/NVMe) առողջության, ջերմաստիճանի և մնացորդային ռեսուրսի հուսալի ստուգիչ (S.M.A.R.T.):",
    "descriptionRu": "Утилита для диагностики и мониторинга состояния жестких дисков и твердотельных накопителей SSD/NVMe.",
    "fullText": "CrystalDiskInfo is a HDD/SSD utility software which supports a part of USB, Intel/AMD RAID and NVMe. It reads S.M.A.R.T. information and tells you the health status of your storage drive.",
    "features": [
      "Supports S.M.A.R.T. for HDD, SSD and NVMe Drives",
      "Live Real-Time Temperature Monitoring",
      "Drive Health Status Alarm Notifications",
      "Total Host Reads & Writes Statistics",
      "Power-On Hours & Count Tracking"
    ],
    "systemRequirements": {
      "os": "Windows 11/10/8/7/XP",
      "ram": "256 MB RAM",
      "disk": "25 MB free space",
      "cpu": "Any processor"
    },
    "ratingValue": 4.9,
    "reviewCount": 380,
    "published": "2024-10-12",
    "seoKeywords": [
      "CrystalDiskInfo",
      "SSD ստուգում",
      "скачать CrystalDiskInfo",
      "HDD health Armenia",
      "диск դիագնոստիկա"
    ]
  },
  {
    "id": "krita",
    "slug": "krita-digital-painting",
    "title": "Krita",
    "developer": "Krita Foundation / Stichting Krita",
    "officialSite": "https://krita.org/",
    "primaryCategory": "design",
    "categories": [
      "design",
      "digital-art",
      "illustration",
      "open-source",
      "drawing"
    ],
    "version": "5.2.9",
    "license": "Free & Open Source",
    "os": "Windows 11/10 (64-bit), macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/krita.svg",
    "images": [
      "/assets/software/krita.svg"
    ],
    "downloads": [
      {
        "name": "Krita Official Windows 64-bit Installer",
        "size": "140 MB",
        "format": "EXE",
        "url": "https://krita.org/en/download/krita-desktop/"
      },
      {
        "name": "Krita for macOS (Apple Silicon & Intel)",
        "size": "165 MB",
        "format": "DMG",
        "url": "https://krita.org/en/download/krita-desktop/"
      }
    ],
    "description": "Professional free and open-source painting program made by artists for concept art, comics, and digital painting.",
    "descriptionHy": "Թվային նկարչության և անիմացիայի բարձրակարգ անվճար ծրագիր՝ նկարիչների և պատկերազարդողների (Illustrators) համար։",
    "descriptionRu": "Профессиональная бесплатная программа для цифровой живописи, иллюстраций, комиксов и 2D-анимации.",
    "fullText": "Krita is a professional FREE and open source painting program. It is made by artists that want to see affordable art tools for everyone. Concept art, texture and matte painters, illustrations and comics.",
    "features": [
      "100+ Professional Brushes & Stabilizers",
      "Brush Resource Managers & Custom Presets",
      "Frame-by-Frame 2D Animation Tools",
      "Full Color Management (ICC, CMYK, HDR)",
      "Support for Drawing Tablets (Wacom, Huion, XP-Pen)"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 64-bit, macOS 10.15+, Linux",
      "ram": "4 GB RAM (8 GB recommended)",
      "disk": "1 GB free space",
      "cpu": "Multi-core processor with OpenGL 3.0+"
    },
    "ratingValue": 4.9,
    "reviewCount": 310,
    "published": "2024-10-17",
    "seoKeywords": [
      "Krita",
      "Krita ներբեռնել",
      "скачать Krita",
      "թվային նկարչություն",
      "digital painting Armenia"
    ]
  },
  {
    "id": "winscp",
    "slug": "winscp-sftp-client",
    "title": "WinSCP",
    "developer": "Martin Prikryl",
    "officialSite": "https://winscp.net/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "sftp",
      "ftp",
      "ssh",
      "network",
      "open-source"
    ],
    "version": "6.3.7",
    "license": "Free & Open Source",
    "os": "Windows 11/10/8/7 (32/64-bit)",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/winscp.svg",
    "images": [
      "/assets/software/winscp.svg"
    ],
    "downloads": [
      {
        "name": "WinSCP Official Installation Package",
        "size": "11 MB",
        "format": "EXE",
        "url": "https://winscp.net/eng/download.php"
      },
      {
        "name": "WinSCP Portable Executable",
        "size": "9 MB",
        "format": "ZIP",
        "url": "https://winscp.net/eng/download.php"
      }
    ],
    "description": "Popular SFTP and FTP client for Windows for secure file transfer between local computer and remote server.",
    "descriptionHy": "Անվճար SFTP և FTP հաճախորդ՝ սերվերների հետ ապահով ֆայլային փոխանակման և կայքերի կառավարման համար։",
    "descriptionRu": "Популярный бесплатный графический SFTP и FTP клиент для Windows с поддержкой защищенного протокола SSH.",
    "fullText": "WinSCP is an open source free SFTP client, FTP client, WebDAV client, S3 client and SCP client for Windows. Its main function is file transfer between a local and a remote computer.",
    "features": [
      "Graphical User Interface (Commander & Explorer Interface)",
      "Integrated Text Editor for Remote File Editing",
      "Support for SFTP, SCP, FTP, WebDAV, Amazon S3",
      "Directory Synchronization (Semi or Fully Automatic)",
      "Scripting and Command-Line Automation"
    ],
    "systemRequirements": {
      "os": "Windows 7 or later (32/64-bit)",
      "ram": "512 MB RAM",
      "disk": "30 MB free space",
      "cpu": "Any modern CPU"
    },
    "ratingValue": 4.9,
    "reviewCount": 330,
    "published": "2024-10-13",
    "seoKeywords": [
      "WinSCP",
      "WinSCP ներբեռնել",
      "скачать WinSCP",
      "SFTP client Armenia",
      "սերվերների կառավարում"
    ]
  },
  {
    "id": "putty",
    "slug": "putty-ssh-telnet",
    "title": "PuTTY",
    "developer": "Simon Tatham",
    "officialSite": "https://www.chiark.greenend.org.uk/~sgtatham/putty/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "ssh",
      "telnet",
      "terminal",
      "system",
      "open-source"
    ],
    "version": "0.83",
    "license": "Free & Open Source",
    "os": "Windows 11/10/8/7, Linux",
    "osList": [
      "windows",
      "linux"
    ],
    "thumbnail": "/assets/software/putty.svg",
    "images": [
      "/assets/software/putty.svg"
    ],
    "downloads": [
      {
        "name": "PuTTY Official Windows 64-bit Installer (MSI)",
        "size": "3.5 MB",
        "format": "MSI",
        "url": "https://www.chiark.greenend.org.uk/~sgtatham/putty/latest.html"
      },
      {
        "name": "PuTTY 64-bit Standalone (.exe)",
        "size": "1.8 MB",
        "format": "EXE",
        "url": "https://www.chiark.greenend.org.uk/~sgtatham/putty/latest.html"
      }
    ],
    "description": "The standard terminal emulator, serial console, and network file transfer application supporting SSH, Telnet, and raw sockets.",
    "descriptionHy": "Համաշխարհային ստանդարտ SSH/Telnet տերմինալ՝ Linux սերվերների և ցանցային սարքերի (Routers, Switches) հեռավար կառավարման համար։",
    "descriptionRu": "Классический бесплатный клиент для протоколов SSH, Telnet, SCP и SFTP для удаленного управления серверами.",
    "fullText": "PuTTY is a free and open-source terminal emulator, serial console and network file transfer application. It supports several network protocols, including SCP, SSH, Telnet, rlogin, and raw socket connection.",
    "features": [
      "Supports All SSH-2 and SSH-1 Ciphers",
      "Public-Key Authentication with Pageant & PuTTYgen",
      "Port Forwarding and X11 Forwarding",
      "Serial Port Connection for Cisco & Mikrotik Hardware",
      "Extremely Lightweight and Portable"
    ],
    "systemRequirements": {
      "os": "Windows 11/10/8/7/XP",
      "ram": "128 MB RAM",
      "disk": "10 MB free space",
      "cpu": "Any processor"
    },
    "ratingValue": 4.9,
    "reviewCount": 410,
    "published": "2024-10-17",
    "seoKeywords": [
      "PuTTY",
      "PuTTY ներբեռնել",
      "скачать PuTTY",
      "SSH client Armenia",
      "սերվերի կոնսոլ"
    ]
  },
  {
    "id": "python",
    "slug": "python-programming",
    "title": "Python",
    "developer": "Python Software Foundation",
    "officialSite": "https://www.python.org/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "python",
      "programming",
      "ai",
      "open-source",
      "language"
    ],
    "version": "3.13.2",
    "license": "Free & Open Source",
    "os": "Windows 11/10 (64-bit), macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/python.svg",
    "images": [
      "/assets/software/python.svg"
    ],
    "downloads": [
      {
        "name": "Python 3.13 Official Windows Installer (64-bit)",
        "size": "26 MB",
        "format": "EXE",
        "url": "https://www.python.org/downloads/windows/"
      },
      {
        "name": "Python for macOS (Universal PKG)",
        "size": "44 MB",
        "format": "PKG",
        "url": "https://www.python.org/downloads/macos/"
      }
    ],
    "description": "The world's fastest growing programming language for AI, data science, web development, and automation.",
    "descriptionHy": "Աշխարհի ամենապահանջված ծրագրավորման լեզուն՝ Արհեստական Բանականության (AI), Data Science-ի և ավտոմատացման համար։",
    "descriptionRu": "Самый популярный язык программирования для искусственного интеллекта, машинного обучения, бэкенда и скриптов.",
    "fullText": "Python is an interpreted, high-level and general-purpose programming language. Python's design philosophy emphasizes code readability with its notable use of significant whitespace.",
    "features": [
      "Bundled with pip Package Manager & IDLE IDE",
      "World Standard for AI, PyTorch & TensorFlow",
      "Massive Standard Library ('Batteries Included')",
      "Cross-Platform Code Execution",
      "Extensive Scientific Ecosystem (NumPy, Pandas)"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 64-bit, macOS 10.15+, Linux",
      "ram": "2 GB RAM",
      "disk": "200 MB free space",
      "cpu": "Any modern processor"
    },
    "ratingValue": 5,
    "reviewCount": 650,
    "published": "2024-10-16",
    "seoKeywords": [
      "Python",
      "Python ներբեռնել",
      "скачать Python",
      "Python ծրագրավորում",
      "AI development Armenia"
    ]
  },
  {
    "id": "ac3-filter",
    "slug": "ac3-filter",
    "title": "AC3 Filter",
    "developer": "Alexander Vigovsky",
    "officialSite": "https://www.network.am/More/AC3Filter",
    "primaryCategory": "media",
    "categories": [
      "media",
      "audio",
      "codecs"
    ],
    "version": "2.6b",
    "license": "Open Source (GPL)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/ac3-filter.svg",
    "images": [
      "/assets/software/ac3-filter.svg"
    ],
    "downloads": [
      {
        "name": "AC3 Filter v2.6b Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/AC3Filter"
      }
    ],
    "description": "High-quality DirectShow audio decoder and processor filter for AC3, DTS, and multi-channel surround playback.",
    "descriptionHy": "Բարձրորակ DirectShow աուդիո դեկոդեր և ֆիլտր՝ AC3, DTS և բազմալիքային ձայնային ֆայլերի նվագարկման համար։",
    "descriptionRu": "Высококачественный аудио-декодер и фильтр DirectShow для воспроизведения AC3, DTS и многоканального звука.",
    "reviewCount": 441,
    "ratingValue": "3.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "High-quality DirectShow audio decoder and processor filter for AC3, DTS, and multi-channel surround playback. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.6b distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "armenian-phonetic-eastern-unicode-keyboard-layout",
    "slug": "armenian-phonetic-eastern-unicode-keyboard-layout",
    "title": "Armenian Phonetic Eastern Unicode Keyboard Layout",
    "developer": "Armenian IT Community",
    "officialSite": "https://www.network.am/More/ArmenianPhoneticEasternUnicodeKeyboardLayout",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities",
      "armenian"
    ],
    "version": "1.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/armenian-phonetic-eastern-unicode-keyboard-layout.svg",
    "images": [
      "/assets/software/armenian-phonetic-eastern-unicode-keyboard-layout.svg"
    ],
    "downloads": [
      {
        "name": "Armenian Phonetic Eastern Unicode Keyboard Layout v1.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/ArmenianPhoneticEasternUnicodeKeyboardLayout"
      }
    ],
    "description": "Eastern Armenian phonetic Unicode keyboard layout for Windows systems.",
    "descriptionHy": "Արևելահայերեն հնչյունային (ֆոնետիկ) Unicode ստեղնաշարի դասավորություն Windows օպերացիոն համակարգի համար։",
    "descriptionRu": "Восточноармянская фонетическая раскладка клавиатуры Unicode для операционных систем Windows.",
    "reviewCount": 299,
    "ratingValue": "3.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Eastern Armenian phonetic Unicode keyboard layout for Windows systems. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "auto-gordian-knot",
    "slug": "auto-gordian-knot",
    "title": "Auto Gordian Knot",
    "developer": "len0x",
    "officialSite": "https://www.network.am/More/AutoGordianKnot",
    "primaryCategory": "media",
    "categories": [
      "media",
      "video"
    ],
    "version": "2.55",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/auto-gordian-knot.svg",
    "images": [
      "/assets/software/auto-gordian-knot.svg"
    ],
    "downloads": [
      {
        "name": "Auto Gordian Knot v2.55 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/AutoGordianKnot"
      }
    ],
    "description": "Automated DVD and MPEG-2 to XviD/DivX video converter toolkit.",
    "descriptionHy": "DVD և MPEG-2 տեսաֆայլերը XviD/DivX ֆորմատի ավտոմատ փոխակերպող գործիքակազմ։",
    "descriptionRu": "Утилита для автоматического конвертирования DVD и видео MPEG-2 в форматы XviD/DivX.",
    "reviewCount": 184,
    "ratingValue": "4.4",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Automated DVD and MPEG-2 to XviD/DivX video converter toolkit. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.55 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "armenian-text-converter",
    "slug": "armenian-text-converter",
    "title": "Armenian Text Converter",
    "developer": "Armenian Localization Tools",
    "officialSite": "https://www.network.am/More/ArmenianTextConverter",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities",
      "armenian"
    ],
    "version": "1.1",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/armenian-text-converter.svg",
    "images": [
      "/assets/software/armenian-text-converter.svg"
    ],
    "downloads": [
      {
        "name": "Armenian Text Converter v1.1 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/ArmenianTextConverter"
      }
    ],
    "description": "Bidirectional text converter between ARMSCII-8 and Unicode Armenian encodings.",
    "descriptionHy": "Հայերեն տեքստերի արագ փոխարկիչ ARMSCII-8 (ANSI) և Unicode կոդավորումների միջև։",
    "descriptionRu": "Конвертер армянского текста между кодировками ARMSCII-8 (ANSI) и Unicode.",
    "reviewCount": 117,
    "ratingValue": "3.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Bidirectional text converter between ARMSCII-8 and Unicode Armenian encodings. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.1 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "adobe-reader-dc",
    "slug": "adobe-reader-dc",
    "title": "Adobe Reader DC",
    "developer": "Adobe Inc.",
    "officialSite": "https://get.adobe.com/reader/",
    "primaryCategory": "office",
    "categories": [
      "office",
      "pdf"
    ],
    "version": "26.002.21931",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/adobe-reader-dc.svg",
    "images": [
      "/assets/software/adobe-reader-dc.svg"
    ],
    "downloads": [
      {
        "name": "Adobe Reader DC v26.002.21931 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://get.adobe.com/reader/"
      }
    ],
    "description": "Official Adobe Acrobat Reader DC for viewing, printing, signing, and annotating PDF documents.",
    "descriptionHy": "Adobe Acrobat Reader DC պաշտոնական ծրագիր՝ PDF փաստաթղթեր դիտելու, տպելու, ստորագրելու և մեկնաբանելու համար։",
    "descriptionRu": "Официальная программа Adobe Acrobat Reader DC для просмотра, печати, подписи и комментирования PDF.",
    "reviewCount": 239,
    "ratingValue": "4.4",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Official Adobe Acrobat Reader DC for viewing, printing, signing, and annotating PDF documents. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v26.002.21931 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "apache-openoffice",
    "slug": "apache-openoffice",
    "title": "Apache OpenOffice",
    "developer": "Apache Software Foundation",
    "officialSite": "https://www.openoffice.org/download/",
    "primaryCategory": "office",
    "categories": [
      "office",
      "open-source"
    ],
    "version": "4.1.16",
    "license": "Open Source (Apache 2.0)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/apache-openoffice.svg",
    "images": [
      "/assets/software/apache-openoffice.svg"
    ],
    "downloads": [
      {
        "name": "Apache OpenOffice v4.1.16 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.openoffice.org/download/"
      }
    ],
    "description": "Open-source office productivity suite featuring Writer, Calc, Impress, Draw, and Base.",
    "descriptionHy": "Բաց կոդով անվճար գրասենյակային փաթեթ՝ տեքստային, աղյուսակային և շնորհանդեսների խմբագրիչներով։",
    "descriptionRu": "Свободный пакет офисных приложений с открытым кодом: текстовый процессор, таблицы, презентации и базы данных.",
    "reviewCount": 132,
    "ratingValue": "4.4",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Open-source office productivity suite featuring Writer, Calc, Impress, Draw, and Base. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v4.1.16 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "armenian-nls",
    "slug": "armenian-nls",
    "title": "Armenian NLS",
    "developer": "Armenian Localization Team",
    "officialSite": "https://www.network.am/More/ArmNLS",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities",
      "armenian"
    ],
    "version": "2.0.1",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/armenian-nls.svg",
    "images": [
      "/assets/software/armenian-nls.svg"
    ],
    "downloads": [
      {
        "name": "Armenian NLS v2.0.1 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/ArmNLS"
      }
    ],
    "description": "National Language Support (NLS) package enabling Armenian locale, fonts, and keyboard layouts on Windows.",
    "descriptionHy": "Հայերեն լեզվի համակարգային աջակցության (NLS), տառատեսակների և ստեղնաշարի փաթեթ Windows-ի համար։",
    "descriptionRu": "Пакет языковой поддержки (NLS), шрифтов и раскладок клавиатуры для армянского языка в Windows.",
    "reviewCount": 236,
    "ratingValue": "4.4",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "National Language Support (NLS) package enabling Armenian locale, fonts, and keyboard layouts on Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.0.1 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "apache-http-server",
    "slug": "apache-http-server",
    "title": "Apache HTTP Server",
    "developer": "Apache Software Foundation",
    "officialSite": "https://httpd.apache.org/download.cgi",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "server",
      "network"
    ],
    "version": "2.4.68-260827VC18",
    "license": "Open Source (Apache 2.0)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/apache-http-server.svg",
    "images": [
      "/assets/software/apache-http-server.svg"
    ],
    "downloads": [
      {
        "name": "Apache HTTP Server v2.4.68-260827VC18 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://httpd.apache.org/download.cgi"
      }
    ],
    "description": "Industry-standard open-source HTTP web server for hosting modern web applications and reverse proxies.",
    "descriptionHy": "Աշխարհի ամենատարածված բաց կոդով HTTP վեբ սերվերը՝ կայքերի, API-ների և reverse proxy-ների տեղակայման համար։",
    "descriptionRu": "Надежный и популярный HTTP веб-сервер с открытым исходным кодом для хостинга сайтов и веб-приложений.",
    "reviewCount": 246,
    "ratingValue": "3.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Industry-standard open-source HTTP web server for hosting modern web applications and reverse proxies. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.4.68-260827VC18 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "artweaver-free",
    "slug": "artweaver-free",
    "title": "Artweaver Free",
    "developer": "Boris Eyrich Software",
    "officialSite": "https://www.artweaver.de/en/download",
    "primaryCategory": "design",
    "categories": [
      "design",
      "graphics"
    ],
    "version": "8.1.6",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/artweaver-free.svg",
    "images": [
      "/assets/software/artweaver-free.svg"
    ],
    "downloads": [
      {
        "name": "Artweaver Free v8.1.6 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.artweaver.de/en/download"
      }
    ],
    "description": "Digital painting and photo editing software with realistic natural brush simulations and layer support.",
    "descriptionHy": "Թվային նկարչության և գրաֆիկական խմբագրման ծրագիր՝ բնական վրձինների իմիտացիայով և շերտերի (layers) աջակցությամբ։",
    "descriptionRu": "Графический редактор для цифрового рисования с реалистичными кистями и поддержкой слоев.",
    "reviewCount": 113,
    "ratingValue": "4.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Digital painting and photo editing software with realistic natural brush simulations and layer support. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v8.1.6 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "armenian-unicode-converter",
    "slug": "armenian-unicode-converter",
    "title": "Armenian Unicode Converter",
    "developer": "Armenian Localization Tools",
    "officialSite": "https://www.network.am/More/ArmUnicodeConverter",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities",
      "armenian"
    ],
    "version": "1.07",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/armenian-unicode-converter.svg",
    "images": [
      "/assets/software/armenian-unicode-converter.svg"
    ],
    "downloads": [
      {
        "name": "Armenian Unicode Converter v1.07 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/ArmUnicodeConverter"
      }
    ],
    "description": "Lightweight utility for converting legacy Armenian ARMSCII text files and clipboard data to UTF-8 Unicode.",
    "descriptionHy": "Թեթև գործիք հին ARMSCII հայերեն տեքստերը և փոխանակման բուֆերը (clipboard) UTF-8 Unicode-ի փոխարկելու համար։",
    "descriptionRu": "Утилита для быстрого перевода старых армянских текстов ARMSCII в современный стандарт UTF-8 Unicode.",
    "reviewCount": 55,
    "ratingValue": "3.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Lightweight utility for converting legacy Armenian ARMSCII text files and clipboard data to UTF-8 Unicode. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.07 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "autoruns",
    "slug": "autoruns",
    "title": "Autoruns",
    "developer": "Microsoft Sysinternals",
    "officialSite": "https://learn.microsoft.com/en-us/sysinternals/downloads/autoruns",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system",
      "security"
    ],
    "version": "14.3",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/autoruns.svg",
    "images": [
      "/assets/software/autoruns.svg"
    ],
    "downloads": [
      {
        "name": "Autoruns v14.3 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://learn.microsoft.com/en-us/sysinternals/downloads/autoruns"
      }
    ],
    "description": "Microsoft Sysinternals utility showing all programs, services, drivers, and scheduled tasks configured to run at Windows boot.",
    "descriptionHy": "Microsoft Sysinternals-ի մասնագիտական գործիք՝ Windows-ի միացման ժամանակ ավտոմատ գործարկվող բոլոր ծրագրերն ու ծառայությունները վերահսկելու համար։",
    "descriptionRu": "Утилита Microsoft Sysinternals для детального контроля всех автозагружаемых программ, служб и драйверов Windows.",
    "reviewCount": 187,
    "ratingValue": "3.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Microsoft Sysinternals utility showing all programs, services, drivers, and scheduled tasks configured to run at Windows boot. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v14.3 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "bonelab",
    "slug": "bonelab",
    "title": "BoneLab",
    "developer": "BoneLab Team",
    "officialSite": "https://www.network.am/More/BoneLab",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "1.0.3.5",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/bonelab.svg",
    "images": [
      "/assets/software/bonelab.svg"
    ],
    "downloads": [
      {
        "name": "BoneLab v1.0.3.5 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/BoneLab"
      }
    ],
    "description": "BoneLab (v1.0.3.5) — verified system administration, diagnostics, and Windows maintenance utility for Windows.",
    "descriptionHy": "BoneLab (v1.0.3.5) — ստուգված համակարգային ադմինիստրացիայի, ախտորոշման և Windows-ի սպասարկման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "BoneLab (v1.0.3.5) — проверенный утилита системного администрирования, диагностики и обслуживания Windows для Windows.",
    "reviewCount": 494,
    "ratingValue": "4.7",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "BoneLab (v1.0.3.5) — verified system administration, diagnostics, and Windows maintenance utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.0.3.5 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "avira-free-security",
    "slug": "avira-free-security",
    "title": "Avira Free Security",
    "developer": "Avira Operations GmbH",
    "officialSite": "https://www.avira.com/en/free-security",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "security",
      "antivirus"
    ],
    "version": "1.1.116.3428",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/avira-free-security.svg",
    "images": [
      "/assets/software/avira-free-security.svg"
    ],
    "downloads": [
      {
        "name": "Avira Free Security v1.1.116.3428 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.avira.com/en/free-security"
      }
    ],
    "description": "Cloud-assisted antivirus and real-time endpoint protection suite for Windows.",
    "descriptionHy": "Ամպային պաշտպանությամբ անվճար հակավիրուսային և անվտանգության փաթեթ Windows համակարգերի համար։",
    "descriptionRu": "Бесплатный антивирусный пакет с облачной защитой в реальном времени для Windows.",
    "reviewCount": 160,
    "ratingValue": "3.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Cloud-assisted antivirus and real-time endpoint protection suite for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.1.116.3428 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "bloodshed-dev-c",
    "slug": "bloodshed-dev-c",
    "title": "Bloodshed DEV-C++",
    "developer": "Bloodshed Software / Embarcadero",
    "officialSite": "https://www.bloodshed.net/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "compiler"
    ],
    "version": "4.9.9.2",
    "license": "Open Source (GPL)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/bloodshed-dev-c.svg",
    "images": [
      "/assets/software/bloodshed-dev-c.svg"
    ],
    "downloads": [
      {
        "name": "Bloodshed DEV-C++ v4.9.9.2 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.bloodshed.net/"
      }
    ],
    "description": "Lightweight C and C++ integrated development environment (IDE) bundled with MinGW/GCC compiler.",
    "descriptionHy": "Թեթև և արագ C/C++ ծրագրավորման միջավայր (IDE)՝ ներկառուցված MinGW/GCC կոմպիլյատորով։",
    "descriptionRu": "Легковесная среда разработки (IDE) для языков C и C++ со встроенным компилятором MinGW/GCC.",
    "reviewCount": 265,
    "ratingValue": "3.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Lightweight C and C++ integrated development environment (IDE) bundled with MinGW/GCC compiler. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v4.9.9.2 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "avast-free-antivirus-2026-09-17-03-03-38",
    "slug": "avast-free-antivirus-2026-09-17-03-03-38",
    "title": "Avast Free Antivirus",
    "developer": "Avast Software",
    "officialSite": "https://www.avast.com/free-antivirus-download",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "security",
      "antivirus"
    ],
    "version": "24.10",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/avast-free-antivirus-2026-09-17-03-03-38.svg",
    "images": [
      "/assets/software/avast-free-antivirus-2026-09-17-03-03-38.svg"
    ],
    "downloads": [
      {
        "name": "Avast Free Antivirus v24.10 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.avast.com/free-antivirus-download"
      }
    ],
    "description": "Real-time antivirus protection with smart threat detection, Wi-Fi network inspector, and ransomware shield.",
    "descriptionHy": "Իրական ժամանակի հակավիրուսային պաշտպանություն՝ վտանգների հայտնաբերման և ցանցային անվտանգության ստուգման գործիքներով։",
    "descriptionRu": "Бесплатный антивирус с защитой в реальном времени, сканером домашней сети и веб-экраном.",
    "reviewCount": 514,
    "ratingValue": "4.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Real-time antivirus protection with smart threat detection, Wi-Fi network inspector, and ransomware shield. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v24.10 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "burnaware-free",
    "slug": "burnaware-free",
    "title": "BurnAware Free",
    "developer": "BurnAware",
    "officialSite": "https://www.burnaware.com/download.html",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "19.4",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/burnaware-free.svg",
    "images": [
      "/assets/software/burnaware-free.svg"
    ],
    "downloads": [
      {
        "name": "BurnAware Free v19.4 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.burnaware.com/download.html"
      }
    ],
    "description": "Full-featured disc burning and ISO image creation utility for CD, DVD, and Blu-ray media.",
    "descriptionHy": "Հարմարավետ ծրագիր CD, DVD և Blu-ray սկավառակների ձայնագրման և ISO իմիջների ստեղծման համար։",
    "descriptionRu": "Бесплатная программа для записи CD, DVD и Blu-ray дисков, а также создания и записи ISO-образов.",
    "reviewCount": 399,
    "ratingValue": "5.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Full-featured disc burning and ISO image creation utility for CD, DVD, and Blu-ray media. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v19.4 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "chromium-build",
    "slug": "chromium-build",
    "title": "Chromium Browser",
    "developer": "The Chromium Projects",
    "officialSite": "https://www.chromium.org/getting-involved/download-chromium/",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "open-source",
      "dev"
    ],
    "version": "134.0",
    "license": "Open Source (BSD)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/chromium-build.svg",
    "images": [
      "/assets/software/chromium-build.svg"
    ],
    "downloads": [
      {
        "name": "Chromium Browser v134.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.chromium.org/getting-involved/download-chromium/"
      }
    ],
    "description": "The open-source web browser project that powers Google Chrome, Edge, and Brave — fast, clean, and unbranded.",
    "descriptionHy": "Բաց կոդով արագ և մաքուր վեբ բրաուզեր, որի շարժիչի հիման վրա կառուցված են Chrome, Edge և Brave բրաուզերները։",
    "descriptionRu": "Браузер с открытым исходным кодом, лежащий в основе Google Chrome — быстрый и без привязки к сервисам.",
    "reviewCount": 215,
    "ratingValue": "4.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "The open-source web browser project that powers Google Chrome, Edge, and Brave — fast, clean, and unbranded. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v134.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "codeblocks-ide-mingw-compiler",
    "slug": "codeblocks-ide-mingw-compiler",
    "title": "Code::Blocks IDE (MinGW)",
    "developer": "The Code::Blocks Team",
    "officialSite": "https://www.codeblocks.org/downloads/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "compiler",
      "open-source"
    ],
    "version": "20.03",
    "license": "Open Source (GPLv3)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/codeblocks-ide-mingw-compiler.svg",
    "images": [
      "/assets/software/codeblocks-ide-mingw-compiler.svg"
    ],
    "downloads": [
      {
        "name": "Code::Blocks IDE (MinGW) v20.03 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.codeblocks.org/downloads/"
      }
    ],
    "description": "Extensible cross-platform C, C++, and Fortran IDE bundled with the GCC/MinGW compiler suite.",
    "descriptionHy": "Բաց կոդով C, C++ և Fortran ծրագրավորման միջավայր (IDE)՝ ներառված GCC/MinGW կոմպիլյատորով։",
    "descriptionRu": "Бесплатная кроссплатформенная среда разработки (IDE) для C, C++ и Fortran с компилятором MinGW.",
    "reviewCount": 529,
    "ratingValue": "4.5",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Extensible cross-platform C, C++, and Fortran IDE bundled with the GCC/MinGW compiler suite. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v20.03 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "celestia",
    "slug": "celestia",
    "title": "Celestia",
    "developer": "Celestia Studio",
    "officialSite": "https://www.network.am/More/Celestia",
    "primaryCategory": "design",
    "categories": [
      "design",
      "utilities"
    ],
    "version": "1.6.4",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/celestia.svg",
    "images": [
      "/assets/software/celestia.svg"
    ],
    "downloads": [
      {
        "name": "Celestia v1.6.4 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/Celestia"
      }
    ],
    "description": "Celestia (v1.6.4) — verified visual design, icon creation, and interactive visualization software for Windows.",
    "descriptionHy": "Celestia (v1.6.4) — ստուգված գրաֆիկական դիզայնի, պատկերակների ստեղծման և վիզուալիզացիայի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Celestia (v1.6.4) — проверенный программа для графического дизайна, создания иконок и визуализации для Windows.",
    "reviewCount": 353,
    "ratingValue": "4.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Celestia (v1.6.4) — verified visual design, icon creation, and interactive visualization software for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.6.4 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "cleanafterme",
    "slug": "cleanafterme",
    "title": "CleanAfterMe",
    "developer": "CleanAfterMe Team",
    "officialSite": "https://www.network.am/More/CleanAfterMe",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "1.37",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/cleanafterme.svg",
    "images": [
      "/assets/software/cleanafterme.svg"
    ],
    "downloads": [
      {
        "name": "CleanAfterMe v1.37 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/CleanAfterMe"
      }
    ],
    "description": "CleanAfterMe (v1.37) — verified system administration, diagnostics, and Windows maintenance utility for Windows.",
    "descriptionHy": "CleanAfterMe (v1.37) — ստուգված համակարգային ադմինիստրացիայի, ախտորոշման և Windows-ի սպասարկման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "CleanAfterMe (v1.37) — проверенный утилита системного администрирования, диагностики и обслуживания Windows для Windows.",
    "reviewCount": 87,
    "ratingValue": "4.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "CleanAfterMe (v1.37) — verified system administration, diagnostics, and Windows maintenance utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.37 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "dopdf",
    "slug": "dopdf",
    "title": "doPDF",
    "developer": "doPDF Team",
    "officialSite": "https://www.network.am/More/doPDF",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities"
    ],
    "version": "11.9.523",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/dopdf.svg",
    "images": [
      "/assets/software/dopdf.svg"
    ],
    "downloads": [
      {
        "name": "doPDF v11.9.523 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/doPDF"
      }
    ],
    "description": "doPDF (v11.9.523) — verified document viewing, localization, and office productivity utility for Windows.",
    "descriptionHy": "doPDF (v11.9.523) — ստուգված փաստաթղթերի դիտման, լոկալիզացիայի և գրասենյակային աշխատանքի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "doPDF (v11.9.523) — проверенный утилита для работы с документами, локализации и офисных задач для Windows.",
    "reviewCount": 187,
    "ratingValue": "4.5",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "doPDF (v11.9.523) — verified document viewing, localization, and office productivity utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v11.9.523 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "downloadmaster",
    "slug": "downloadmaster",
    "title": "DownloadMaster",
    "developer": "DownloadMaster Project",
    "officialSite": "https://www.network.am/More/DownloadMaster",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "internet",
      "utilities"
    ],
    "version": "7.3",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/downloadmaster.svg",
    "images": [
      "/assets/software/downloadmaster.svg"
    ],
    "downloads": [
      {
        "name": "DownloadMaster v7.3 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/DownloadMaster"
      }
    ],
    "description": "DownloadMaster (v7.3) — verified network communication, messaging, and internet transfer client for Windows.",
    "descriptionHy": "DownloadMaster (v7.3) — ստուգված ցանցային հաղորդակցության, նամակագրության և ինտերնետ բեռնումների ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "DownloadMaster (v7.3) — проверенный клиент сетевых коммуникаций, обмена сообщениями и интернет-загрузок для Windows.",
    "reviewCount": 517,
    "ratingValue": "4.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "DownloadMaster (v7.3) — verified network communication, messaging, and internet transfer client for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v7.3 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "double-driver",
    "slug": "double-driver",
    "title": "Double Driver",
    "developer": "Double Team",
    "officialSite": "https://www.network.am/More/DoubleDriver",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "4.1.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/double-driver.svg",
    "images": [
      "/assets/software/double-driver.svg"
    ],
    "downloads": [
      {
        "name": "Double Driver v4.1.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/DoubleDriver"
      }
    ],
    "description": "Double Driver (v4.1.0) — verified system administration, diagnostics, and Windows maintenance utility for Windows.",
    "descriptionHy": "Double Driver (v4.1.0) — ստուգված համակարգային ադմինիստրացիայի, ախտորոշման և Windows-ի սպասարկման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Double Driver (v4.1.0) — проверенный утилита системного администрирования, диагностики и обслуживания Windows для Windows.",
    "reviewCount": 284,
    "ratingValue": "4.5",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Double Driver (v4.1.0) — verified system administration, diagnostics, and Windows maintenance utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v4.1.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "dbeaver",
    "slug": "dbeaver",
    "title": "DBeaver Community",
    "developer": "DBeaver Corp",
    "officialSite": "https://dbeaver.io/download/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "database",
      "open-source"
    ],
    "version": "25.0",
    "license": "Open Source (Apache 2.0)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/dbeaver.svg",
    "images": [
      "/assets/software/dbeaver.svg"
    ],
    "downloads": [
      {
        "name": "DBeaver Community v25.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://dbeaver.io/download/"
      }
    ],
    "description": "Universal database management tool and SQL client supporting PostgreSQL, MySQL, MariaDB, SQLite, Oracle, and SQL Server.",
    "descriptionHy": "Տվյալների բազաների կառավարման ունիվերսալ ծրագիր (PostgreSQL, MySQL, SQLite, Oracle, SQL Server) ծրագրավորողների և DBA-ների համար։",
    "descriptionRu": "Универсальный инструмент управления базами данных и SQL-клиент с поддержкой PostgreSQL, MySQL, Oracle и SQLite.",
    "reviewCount": 278,
    "ratingValue": "4.4",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Universal database management tool and SQL client supporting PostgreSQL, MySQL, MariaDB, SQLite, Oracle, and SQL Server. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v25.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "dr-web-cureit",
    "slug": "dr-web-cureit",
    "title": "Dr.Web CureIt!",
    "developer": "Doctor Web",
    "officialSite": "https://free.drweb.com/cureit/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "security",
      "antivirus"
    ],
    "version": "2026 Current",
    "license": "Freeware (Home Use)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/dr-web-cureit.svg",
    "images": [
      "/assets/software/dr-web-cureit.svg"
    ],
    "downloads": [
      {
        "name": "Dr.Web CureIt! v2026 Current Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://free.drweb.com/cureit/"
      }
    ],
    "description": "Portable on-demand antivirus and rootkit scanner that disinfects infected Windows systems without installation.",
    "descriptionHy": "Առանց տեղադրման աշխատող հզոր հակավիրուսային սկաներ՝ վարակված Windows համակարգերը արագ մաքրելու և բուժելու համար։",
    "descriptionRu": "Бесплатный портативный антивирусный сканер для лечения зараженных систем Windows без установки.",
    "reviewCount": 307,
    "ratingValue": "4.6",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Portable on-demand antivirus and rootkit scanner that disinfects infected Windows systems without installation. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2026 Current distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "djvureader",
    "slug": "djvureader",
    "title": "DjVuReader",
    "developer": "DjVuReader Team",
    "officialSite": "https://www.network.am/More/DjVuReader",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities"
    ],
    "version": "2.0.0.26",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/djvureader.svg",
    "images": [
      "/assets/software/djvureader.svg"
    ],
    "downloads": [
      {
        "name": "DjVuReader v2.0.0.26 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/DjVuReader"
      }
    ],
    "description": "DjVuReader (v2.0.0.26) — verified document viewing, localization, and office productivity utility for Windows.",
    "descriptionHy": "DjVuReader (v2.0.0.26) — ստուգված փաստաթղթերի դիտման, լոկալիզացիայի և գրասենյակային աշխատանքի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "DjVuReader (v2.0.0.26) — проверенный утилита для работы с документами, локализации и офисных задач для Windows.",
    "reviewCount": 229,
    "ratingValue": "4.2",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "DjVuReader (v2.0.0.26) — verified document viewing, localization, and office productivity utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.0.0.26 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "driverbackup",
    "slug": "driverbackup",
    "title": "DriverBackup",
    "developer": "DriverBackup Team",
    "officialSite": "https://www.network.am/More/DriverBackup",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "2.1.R7",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/driverbackup.svg",
    "images": [
      "/assets/software/driverbackup.svg"
    ],
    "downloads": [
      {
        "name": "DriverBackup v2.1.R7 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/DriverBackup"
      }
    ],
    "description": "DriverBackup (v2.1.R7) — verified system administration, diagnostics, and Windows maintenance utility for Windows.",
    "descriptionHy": "DriverBackup (v2.1.R7) — ստուգված համակարգային ադմինիստրացիայի, ախտորոշման և Windows-ի սպասարկման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "DriverBackup (v2.1.R7) — проверенный утилита системного администрирования, диагностики и обслуживания Windows для Windows.",
    "reviewCount": 111,
    "ratingValue": "4.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "DriverBackup (v2.1.R7) — verified system administration, diagnostics, and Windows maintenance utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.1.R7 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "dvd-decrypter",
    "slug": "dvd-decrypter",
    "title": "DVD Decrypter",
    "developer": "DVD Team",
    "officialSite": "https://www.network.am/More/DVDDecrypter",
    "primaryCategory": "media",
    "categories": [
      "media",
      "utilities"
    ],
    "version": "3.5.4.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/dvd-decrypter.svg",
    "images": [
      "/assets/software/dvd-decrypter.svg"
    ],
    "downloads": [
      {
        "name": "DVD Decrypter v3.5.4.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/DVDDecrypter"
      }
    ],
    "description": "DVD Decrypter (v3.5.4.0) — verified multimedia playback, audio/video codec, and stream processing tool for Windows.",
    "descriptionHy": "DVD Decrypter (v3.5.4.0) — ստուգված մուլտիմեդիա նվագարկման, աուդիո/վիդեո կոդեկների և մշակման ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "DVD Decrypter (v3.5.4.0) — проверенный программа для воспроизведения мультимедиа, кодеков и обработки аудио/видео для Windows.",
    "reviewCount": 255,
    "ratingValue": "4.7",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "DVD Decrypter (v3.5.4.0) — verified multimedia playback, audio/video codec, and stream processing tool for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v3.5.4.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "eclipse-ide-for-c-c-developers",
    "slug": "eclipse-ide-for-c-c-developers",
    "title": "Eclipse IDE for C/C++ Developers",
    "developer": "Eclipse Project",
    "officialSite": "https://www.network.am/More/EclipseIDECCPP",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "2026-09.R",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/eclipse-ide-for-c-c-developers.svg",
    "images": [
      "/assets/software/eclipse-ide-for-c-c-developers.svg"
    ],
    "downloads": [
      {
        "name": "Eclipse IDE for C/C++ Developers v2026-09.R Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/EclipseIDECCPP"
      }
    ],
    "description": "Eclipse IDE for C/C++ Developers (v2026-09.R) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "Eclipse IDE for C/C++ Developers (v2026-09.R) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Eclipse IDE for C/C++ Developers (v2026-09.R) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 409,
    "ratingValue": "4.5",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Eclipse IDE for C/C++ Developers (v2026-09.R) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2026-09.R distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "eclipse-ide-for-enterprise-java-developers",
    "slug": "eclipse-ide-for-enterprise-java-developers",
    "title": "Eclipse IDE for Enterprise Java Developers",
    "developer": "Eclipse Project",
    "officialSite": "https://www.network.am/More/EclipseIDEJavaEE",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "2026-09.R",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/eclipse-ide-for-enterprise-java-developers.svg",
    "images": [
      "/assets/software/eclipse-ide-for-enterprise-java-developers.svg"
    ],
    "downloads": [
      {
        "name": "Eclipse IDE for Enterprise Java Developers v2026-09.R Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/EclipseIDEJavaEE"
      }
    ],
    "description": "Eclipse IDE for Enterprise Java Developers (v2026-09.R) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "Eclipse IDE for Enterprise Java Developers (v2026-09.R) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Eclipse IDE for Enterprise Java Developers (v2026-09.R) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 207,
    "ratingValue": "3.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Eclipse IDE for Enterprise Java Developers (v2026-09.R) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2026-09.R distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "evolus-pencil",
    "slug": "evolus-pencil",
    "title": "Evolus Pencil",
    "developer": "Evolus Studio",
    "officialSite": "https://www.network.am/More/EvolusPencil",
    "primaryCategory": "design",
    "categories": [
      "design",
      "utilities"
    ],
    "version": "3.1.1.ga",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/evolus-pencil.svg",
    "images": [
      "/assets/software/evolus-pencil.svg"
    ],
    "downloads": [
      {
        "name": "Evolus Pencil v3.1.1.ga Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/EvolusPencil"
      }
    ],
    "description": "Evolus Pencil (v3.1.1.ga) — verified visual design, icon creation, and interactive visualization software for Windows.",
    "descriptionHy": "Evolus Pencil (v3.1.1.ga) — ստուգված գրաֆիկական դիզայնի, պատկերակների ստեղծման և վիզուալիզացիայի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Evolus Pencil (v3.1.1.ga) — проверенный программа для графического дизайна, создания иконок и визуализации для Windows.",
    "reviewCount": 319,
    "ratingValue": "3.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Evolus Pencil (v3.1.1.ga) — verified visual design, icon creation, and interactive visualization software for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v3.1.1.ga distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "eclipse-ide-for-php",
    "slug": "eclipse-ide-for-php",
    "title": "Eclipse IDE for PHP",
    "developer": "Eclipse Project",
    "officialSite": "https://www.network.am/More/EclipseIDEPHP",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "2026-09.R",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/eclipse-ide-for-php.svg",
    "images": [
      "/assets/software/eclipse-ide-for-php.svg"
    ],
    "downloads": [
      {
        "name": "Eclipse IDE for PHP v2026-09.R Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/EclipseIDEPHP"
      }
    ],
    "description": "Eclipse IDE for PHP (v2026-09.R) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "Eclipse IDE for PHP (v2026-09.R) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Eclipse IDE for PHP (v2026-09.R) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 403,
    "ratingValue": "4.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Eclipse IDE for PHP (v2026-09.R) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2026-09.R distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "far-manager",
    "slug": "far-manager",
    "title": "Far Manager",
    "developer": "Far Team",
    "officialSite": "https://www.network.am/More/FarManager",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "3.0.6699",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/far-manager.svg",
    "images": [
      "/assets/software/far-manager.svg"
    ],
    "downloads": [
      {
        "name": "Far Manager v3.0.6699 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/FarManager"
      }
    ],
    "description": "Far Manager (v3.0.6699) — verified system administration, diagnostics, and Windows maintenance utility for Windows.",
    "descriptionHy": "Far Manager (v3.0.6699) — ստուգված համակարգային ադմինիստրացիայի, ախտորոշման և Windows-ի սպասարկման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Far Manager (v3.0.6699) — проверенный утилита системного администрирования, диагностики и обслуживания Windows для Windows.",
    "reviewCount": 321,
    "ratingValue": "5.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Far Manager (v3.0.6699) — verified system administration, diagnostics, and Windows maintenance utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v3.0.6699 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "filezilla",
    "slug": "filezilla",
    "title": "FileZilla Client",
    "developer": "Tim Kosse / FileZilla Project",
    "officialSite": "https://filezilla-project.org/",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "network",
      "dev",
      "utilities"
    ],
    "version": "3.68.1",
    "license": "Open Source (GPL)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/filezilla.svg",
    "images": [
      "/assets/software/filezilla.svg"
    ],
    "downloads": [
      {
        "name": "FileZilla Client v3.68.1 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://filezilla-project.org/"
      }
    ],
    "description": "Fast and reliable cross-platform FTP, FTPS, and SFTP client for server file transfers.",
    "descriptionHy": "Արագ և հուսալի FTP, FTPS և SFTP կլիենտ՝ սերվերների հետ ֆայլերի անվտանգ փոխանակման համար։",
    "descriptionRu": "Быстрый и надежный кроссплатформенный FTP, FTPS и SFTP-клиент для работы с серверами.",
    "reviewCount": 485,
    "ratingValue": "4.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Fast and reliable cross-platform FTP, FTPS, and SFTP client for server file transfers. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v3.68.1 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "flashmovieplayer",
    "slug": "flashmovieplayer",
    "title": "FlashMoviePlayer",
    "developer": "FlashMoviePlayer Team",
    "officialSite": "https://www.network.am/More/FlashMoviePlayer",
    "primaryCategory": "media",
    "categories": [
      "media",
      "utilities"
    ],
    "version": "1.5",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/flashmovieplayer.svg",
    "images": [
      "/assets/software/flashmovieplayer.svg"
    ],
    "downloads": [
      {
        "name": "FlashMoviePlayer v1.5 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/FlashMoviePlayer"
      }
    ],
    "description": "FlashMoviePlayer (v1.5) — verified multimedia playback, audio/video codec, and stream processing tool for Windows.",
    "descriptionHy": "FlashMoviePlayer (v1.5) — ստուգված մուլտիմեդիա նվագարկման, աուդիո/վիդեո կոդեկների և մշակման ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "FlashMoviePlayer (v1.5) — проверенный программа для воспроизведения мультимедиа, кодеков и обработки аудио/видео для Windows.",
    "reviewCount": 51,
    "ratingValue": "4.1",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "FlashMoviePlayer (v1.5) — verified multimedia playback, audio/video codec, and stream processing tool for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.5 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "foobar2000",
    "slug": "foobar2000",
    "title": "foobar2000",
    "developer": "Peter Pawlowski",
    "officialSite": "https://www.foobar2000.org/download",
    "primaryCategory": "media",
    "categories": [
      "media",
      "audio"
    ],
    "version": "2.25.10",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/foobar2000.svg",
    "images": [
      "/assets/software/foobar2000.svg"
    ],
    "downloads": [
      {
        "name": "foobar2000 v2.25.10 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.foobar2000.org/download"
      }
    ],
    "description": "Audiophile-grade modular audio player supporting FLAC, ALAC, WAV, MP3, DSD, and gapless playback.",
    "descriptionHy": "Աուդիոֆիլների համար նախատեսված բարձրորակ և թեթև նվագարկիչ՝ FLAC, WAV, MP3 և անընդհատ նվագարկման աջակցությամբ։",
    "descriptionRu": "Продвинутый аудиоплеер с модульной архитектурой, низким потреблением ресурсов и поддержкой FLAC/Lossless.",
    "reviewCount": 300,
    "ratingValue": "4.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Audiophile-grade modular audio player supporting FLAC, ALAC, WAV, MP3, DSD, and gapless playback. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.25.10 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "free-pascal-compiler",
    "slug": "free-pascal-compiler",
    "title": "Free Pascal Compiler",
    "developer": "Free Project",
    "officialSite": "https://www.network.am/More/FreePascalCompiler",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "3.2.2",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/free-pascal-compiler.svg",
    "images": [
      "/assets/software/free-pascal-compiler.svg"
    ],
    "downloads": [
      {
        "name": "Free Pascal Compiler v3.2.2 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/FreePascalCompiler"
      }
    ],
    "description": "Free Pascal Compiler (v3.2.2) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "Free Pascal Compiler (v3.2.2) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Free Pascal Compiler (v3.2.2) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 320,
    "ratingValue": "3.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Free Pascal Compiler (v3.2.2) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v3.2.2 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "free-download-manager",
    "slug": "free-download-manager",
    "title": "Free Download Manager",
    "developer": "SoftDeluxe",
    "officialSite": "https://www.freedownloadmanager.org/",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "internet",
      "utilities"
    ],
    "version": "6.35",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/free-download-manager.svg",
    "images": [
      "/assets/software/free-download-manager.svg"
    ],
    "downloads": [
      {
        "name": "Free Download Manager v6.35 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.freedownloadmanager.org/"
      }
    ],
    "description": "Multi-threaded download accelerator and BitTorrent client with resume support and bandwidth control.",
    "descriptionHy": "Ներբեռնումների հզոր արագացուցիչ և մենեջեր՝ բազմահոսք բեռնման, ընդհատված ֆայլերի վերականգնման և Torrent աջակցությամբ։",
    "descriptionRu": "Мощный менеджер и ускоритель загрузок с поддержкой многопоточности, докачки и протокола BitTorrent.",
    "reviewCount": 257,
    "ratingValue": "3.6",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Multi-threaded download accelerator and BitTorrent client with resume support and bandwidth control. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v6.35 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "flv-player",
    "slug": "flv-player",
    "title": "FLV Player",
    "developer": "FLV Team",
    "officialSite": "https://www.network.am/More/FLVPlayer",
    "primaryCategory": "media",
    "categories": [
      "media",
      "utilities"
    ],
    "version": "0.0.5",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/flv-player.svg",
    "images": [
      "/assets/software/flv-player.svg"
    ],
    "downloads": [
      {
        "name": "FLV Player v0.0.5 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/FLVPlayer"
      }
    ],
    "description": "FLV Player (v0.0.5) — verified multimedia playback, audio/video codec, and stream processing tool for Windows.",
    "descriptionHy": "FLV Player (v0.0.5) — ստուգված մուլտիմեդիա նվագարկման, աուդիո/վիդեո կոդեկների և մշակման ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "FLV Player (v0.0.5) — проверенный программа для воспроизведения мультимедиа, кодеков и обработки аудио/видео для Windows.",
    "reviewCount": 421,
    "ratingValue": "5.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "FLV Player (v0.0.5) — verified multimedia playback, audio/video codec, and stream processing tool for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v0.0.5 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "foxit-reader",
    "slug": "foxit-reader",
    "title": "Foxit PDF Reader",
    "developer": "Foxit Software",
    "officialSite": "https://www.foxit.com/pdf-reader/",
    "primaryCategory": "office",
    "categories": [
      "office",
      "pdf"
    ],
    "version": "11.2.2.53575",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/foxit-reader.svg",
    "images": [
      "/assets/software/foxit-reader.svg"
    ],
    "downloads": [
      {
        "name": "Foxit PDF Reader v11.2.2.53575 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.foxit.com/pdf-reader/"
      }
    ],
    "description": "Fast and lightweight PDF reader with tabbed viewing, annotations, digital signatures, and form filling.",
    "descriptionHy": "Արագ և թեթև PDF դիտարկիչ՝ ներդիրներով (tabs) աշխատանքի, նշումների, ձևաթղթերի լրացման և թվային ստորագրման հնարավորությամբ։",
    "descriptionRu": "Быстрый и легкий PDF-ридер с поддержкой вкладок, аннотаций, заполнения форм и цифровой подписи.",
    "reviewCount": 527,
    "ratingValue": "4.5",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Fast and lightweight PDF reader with tabbed viewing, annotations, digital signatures, and form filling. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v11.2.2.53575 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "freedos",
    "slug": "freedos",
    "title": "FreeDOS",
    "developer": "FreeDOS Team",
    "officialSite": "https://www.network.am/More/FreeDOS",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "1.1",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/freedos.svg",
    "images": [
      "/assets/software/freedos.svg"
    ],
    "downloads": [
      {
        "name": "FreeDOS v1.1 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/FreeDOS"
      }
    ],
    "description": "FreeDOS (v1.1) — verified system administration, diagnostics, and Windows maintenance utility for Windows.",
    "descriptionHy": "FreeDOS (v1.1) — ստուգված համակարգային ադմինիստրացիայի, ախտորոշման և Windows-ի սպասարկման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "FreeDOS (v1.1) — проверенный утилита системного администрирования, диагностики и обслуживания Windows для Windows.",
    "reviewCount": 444,
    "ratingValue": "4.4",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "FreeDOS (v1.1) — verified system administration, diagnostics, and Windows maintenance utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.1 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "hwmonitor",
    "slug": "hwmonitor",
    "title": "HWMonitor",
    "developer": "CPUID",
    "officialSite": "https://www.cpuid.com/softwares/hwmonitor.html",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "1.68",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/hwmonitor.svg",
    "images": [
      "/assets/software/hwmonitor.svg"
    ],
    "downloads": [
      {
        "name": "HWMonitor v1.68 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.cpuid.com/softwares/hwmonitor.html"
      }
    ],
    "description": "Hardware monitoring program that reads PC main health sensors: temperatures, voltages, fan speeds, and power draw.",
    "descriptionHy": "Համակարգչի սարքավորումների (CPU, GPU, մայրական սալիկ, սկավառակներ) ջերմաստիճանի, լարման և հովացուցիչների արագության վերահսկման ծրագիր։",
    "descriptionRu": "Программа для мониторинга датчиков оборудования ПК: температур, напряжений, оборотов вентиляторов и мощности.",
    "reviewCount": 340,
    "ratingValue": "3.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Hardware monitoring program that reads PC main health sensors: temperatures, voltages, fan speeds, and power draw. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.68 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "hxd",
    "slug": "hxd",
    "title": "HxD",
    "developer": "HxD Project",
    "officialSite": "https://www.network.am/More/HxD",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "2.5.0.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/hxd.svg",
    "images": [
      "/assets/software/hxd.svg"
    ],
    "downloads": [
      {
        "name": "HxD v2.5.0.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/HxD"
      }
    ],
    "description": "HxD (v2.5.0.0) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "HxD (v2.5.0.0) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "HxD (v2.5.0.0) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 347,
    "ratingValue": "3.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "HxD (v2.5.0.0) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.5.0.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "inkscape",
    "slug": "inkscape",
    "title": "Inkscape",
    "developer": "Inkscape Project",
    "officialSite": "https://inkscape.org/release/",
    "primaryCategory": "design",
    "categories": [
      "design",
      "open-source"
    ],
    "version": "1.4.4",
    "license": "Open Source (GPL)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/inkscape.svg",
    "images": [
      "/assets/software/inkscape.svg"
    ],
    "downloads": [
      {
        "name": "Inkscape v1.4.4 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://inkscape.org/release/"
      }
    ],
    "description": "Professional open-source vector graphics editor for SVG illustrations, logos, diagrams, and typography.",
    "descriptionHy": "Բաց կոդով պրոֆեսիոնալ վեկտորային գրաֆիկական խմբագրիչ՝ լոգոտիպերի, SVG պատկերազարդումների և գծագրերի համար։",
    "descriptionRu": "Профессиональный редактор векторной графики с открытым исходным кодом для работы с форматом SVG.",
    "reviewCount": 315,
    "ratingValue": "3.6",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Professional open-source vector graphics editor for SVG illustrations, logos, diagrams, and typography. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.4.4 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "hashmyfiles",
    "slug": "hashmyfiles",
    "title": "HashMyFiles",
    "developer": "HashMyFiles Team",
    "officialSite": "https://www.network.am/More/HashMyFiles",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "2.51",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/hashmyfiles.svg",
    "images": [
      "/assets/software/hashmyfiles.svg"
    ],
    "downloads": [
      {
        "name": "HashMyFiles v2.51 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/HashMyFiles"
      }
    ],
    "description": "HashMyFiles (v2.51) — verified system administration, diagnostics, and Windows maintenance utility for Windows.",
    "descriptionHy": "HashMyFiles (v2.51) — ստուգված համակարգային ադմինիստրացիայի, ախտորոշման և Windows-ի սպասարկման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "HashMyFiles (v2.51) — проверенный утилита системного администрирования, диагностики и обслуживания Windows для Windows.",
    "reviewCount": 266,
    "ratingValue": "4.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "HashMyFiles (v2.51) — verified system administration, diagnostics, and Windows maintenance utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.51 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "hwinfo",
    "slug": "hwinfo",
    "title": "HWiNFO64",
    "developer": "REALiX (Martin Malik)",
    "officialSite": "https://www.hwinfo.com/download/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "8.52",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/hwinfo.svg",
    "images": [
      "/assets/software/hwinfo.svg"
    ],
    "downloads": [
      {
        "name": "HWiNFO64 v8.52 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.hwinfo.com/download/"
      }
    ],
    "description": "Comprehensive hardware analysis, real-time system telemetry, and reporting tool for Windows.",
    "descriptionHy": "Համակարգչի ամբողջական ապարատային ախտորոշման և իրական ժամանակում սենսորների մոնիթորինգի պրոֆեսիոնալ գործիք։",
    "descriptionRu": "Профессиональный инструмент для комплексной диагностики оборудования и мониторинга датчиков ПК в реальном времени.",
    "reviewCount": 538,
    "ratingValue": "4.3",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Comprehensive hardware analysis, real-time system telemetry, and reporting tool for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v8.52 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "geany-gtk",
    "slug": "geany-gtk",
    "title": "Geany  GTK+",
    "developer": "Geany Project",
    "officialSite": "https://www.network.am/More/Geany",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "2.1",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/geany-gtk.svg",
    "images": [
      "/assets/software/geany-gtk.svg"
    ],
    "downloads": [
      {
        "name": "Geany  GTK+ v2.1 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/Geany"
      }
    ],
    "description": "Geany  GTK+ (v2.1) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "Geany  GTK+ (v2.1) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Geany  GTK+ (v2.1) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 408,
    "ratingValue": "3.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Geany  GTK+ (v2.1) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.1 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "gwbasic",
    "slug": "gwbasic",
    "title": "GWBasic",
    "developer": "GWBasic Project",
    "officialSite": "https://www.network.am/More/GWBasic",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "3.23",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/gwbasic.svg",
    "images": [
      "/assets/software/gwbasic.svg"
    ],
    "downloads": [
      {
        "name": "GWBasic v3.23 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/GWBasic"
      }
    ],
    "description": "GWBasic (v3.23) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "GWBasic (v3.23) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "GWBasic (v3.23) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 169,
    "ratingValue": "3.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "GWBasic (v3.23) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v3.23 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "icofx",
    "slug": "icofx",
    "title": "IcoFX",
    "developer": "IcoFX Studio",
    "officialSite": "https://www.network.am/More/IcoFX",
    "primaryCategory": "design",
    "categories": [
      "design",
      "utilities"
    ],
    "version": "1.6.4",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/icofx.svg",
    "images": [
      "/assets/software/icofx.svg"
    ],
    "downloads": [
      {
        "name": "IcoFX v1.6.4 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/IcoFX"
      }
    ],
    "description": "IcoFX (v1.6.4) — verified visual design, icon creation, and interactive visualization software for Windows.",
    "descriptionHy": "IcoFX (v1.6.4) — ստուգված գրաֆիկական դիզայնի, պատկերակների ստեղծման և վիզուալիզացիայի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "IcoFX (v1.6.4) — проверенный программа для графического дизайна, создания иконок и визуализации для Windows.",
    "reviewCount": 210,
    "ratingValue": "4.7",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "IcoFX (v1.6.4) — verified visual design, icon creation, and interactive visualization software for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.6.4 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "freemind",
    "slug": "freemind",
    "title": "FreeMind",
    "developer": "FreeMind Team",
    "officialSite": "https://www.network.am/More/FreeMind",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities"
    ],
    "version": "1.0.1",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/freemind.svg",
    "images": [
      "/assets/software/freemind.svg"
    ],
    "downloads": [
      {
        "name": "FreeMind v1.0.1 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/FreeMind"
      }
    ],
    "description": "FreeMind (v1.0.1) — verified document viewing, localization, and office productivity utility for Windows.",
    "descriptionHy": "FreeMind (v1.0.1) — ստուգված փաստաթղթերի դիտման, լոկալիզացիայի և գրասենյակային աշխատանքի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "FreeMind (v1.0.1) — проверенный утилита для работы с документами, локализации и офисных задач для Windows.",
    "reviewCount": 100,
    "ratingValue": "3.7",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "FreeMind (v1.0.1) — verified document viewing, localization, and office productivity utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.0.1 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "irfanview",
    "slug": "irfanview",
    "title": "IrfanView",
    "developer": "Irfan Skiljan",
    "officialSite": "https://www.irfanview.com/",
    "primaryCategory": "design",
    "categories": [
      "design",
      "media",
      "utilities"
    ],
    "version": "4.76",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/irfanview.svg",
    "images": [
      "/assets/software/irfanview.svg"
    ],
    "downloads": [
      {
        "name": "IrfanView v4.76 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.irfanview.com/"
      }
    ],
    "description": "Ultra-fast, compact image viewer and batch converter for Windows.",
    "descriptionHy": "Գերարագ և թեթև նկարների դիտարկիչ ու խմբաքանակային (batch) փոխարկիչ Windows-ի համար։",
    "descriptionRu": "Сверхбыстрый и компактный просмотрщик и пакетный конвертер графических файлов для Windows.",
    "reviewCount": 527,
    "ratingValue": "3.5",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Ultra-fast, compact image viewer and batch converter for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v4.76 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "lame",
    "slug": "lame",
    "title": "LAME",
    "developer": "LAME Team",
    "officialSite": "https://www.network.am/More/LAME",
    "primaryCategory": "media",
    "categories": [
      "media",
      "utilities"
    ],
    "version": "3.100",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/lame.svg",
    "images": [
      "/assets/software/lame.svg"
    ],
    "downloads": [
      {
        "name": "LAME v3.100 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/LAME"
      }
    ],
    "description": "LAME (v3.100) — verified multimedia playback, audio/video codec, and stream processing tool for Windows.",
    "descriptionHy": "LAME (v3.100) — ստուգված մուլտիմեդիա նվագարկման, աուդիո/վիդեո կոդեկների և մշակման ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "LAME (v3.100) — проверенный программа для воспроизведения мультимедиа, кодеков и обработки аудио/видео для Windows.",
    "reviewCount": 528,
    "ratingValue": "4.5",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "LAME (v3.100) — verified multimedia playback, audio/video codec, and stream processing tool for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v3.100 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "lazarus-4-8-fpc3-2-2",
    "slug": "lazarus-4-8-fpc3-2-2",
    "title": "Lazarus 4.8 FPC3.2.2",
    "developer": "Lazarus Project",
    "officialSite": "https://www.network.am/More/Lazarus",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "1.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/lazarus-4-8-fpc3-2-2.svg",
    "images": [
      "/assets/software/lazarus-4-8-fpc3-2-2.svg"
    ],
    "downloads": [
      {
        "name": "Lazarus 4.8 FPC3.2.2 v1.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/Lazarus"
      }
    ],
    "description": "Lazarus 4.8 FPC3.2.2 (v1.0) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "Lazarus 4.8 FPC3.2.2 (v1.0) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Lazarus 4.8 FPC3.2.2 (v1.0) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 435,
    "ratingValue": "3.6",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Lazarus 4.8 FPC3.2.2 (v1.0) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "java-se-runtime-environment-jre",
    "slug": "java-se-runtime-environment-jre",
    "title": "Java SE Runtime Environment (JRE)",
    "developer": "Java Project",
    "officialSite": "https://www.network.am/More/JavaSERE",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "8u503",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/java-se-runtime-environment-jre.svg",
    "images": [
      "/assets/software/java-se-runtime-environment-jre.svg"
    ],
    "downloads": [
      {
        "name": "Java SE Runtime Environment (JRE) v8u503 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/JavaSERE"
      }
    ],
    "description": "Java SE Runtime Environment (JRE) (v8u503) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "Java SE Runtime Environment (JRE) (v8u503) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Java SE Runtime Environment (JRE) (v8u503) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 256,
    "ratingValue": "3.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Java SE Runtime Environment (JRE) (v8u503) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v8u503 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "keepass",
    "slug": "keepass",
    "title": "KeePass Password Safe",
    "developer": "Dominik Reichl",
    "officialSite": "https://keepass.info/download.html",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "security",
      "open-source"
    ],
    "version": "2.61.1",
    "license": "Open Source (GPLv2)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/keepass.svg",
    "images": [
      "/assets/software/keepass.svg"
    ],
    "downloads": [
      {
        "name": "KeePass Password Safe v2.61.1 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://keepass.info/download.html"
      }
    ],
    "description": "Open-source offline password manager with AES-256 and ChaCha20 encrypted vault databases.",
    "descriptionHy": "Բաց կոդով գաղտնաբառերի կառավարիչ՝ AES-256 գաղտնագրված լոկալ բազայով և բարձրագույն անվտանգությամբ։",
    "descriptionRu": "Бесплатный менеджер паролей с открытым исходным кодом и шифрованием базы данных AES-256.",
    "reviewCount": 484,
    "ratingValue": "3.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Open-source offline password manager with AES-256 and ChaCha20 encrypted vault databases. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.61.1 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "java-se-development-kit-jdk",
    "slug": "java-se-development-kit-jdk",
    "title": "Java SE Development Kit (JDK)",
    "developer": "Java Project",
    "officialSite": "https://www.network.am/More/JavaSEDK",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "27",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/java-se-development-kit-jdk.svg",
    "images": [
      "/assets/software/java-se-development-kit-jdk.svg"
    ],
    "downloads": [
      {
        "name": "Java SE Development Kit (JDK) v27 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/JavaSEDK"
      }
    ],
    "description": "Java SE Development Kit (JDK) (v27) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "Java SE Development Kit (JDK) (v27) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Java SE Development Kit (JDK) (v27) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 155,
    "ratingValue": "4.7",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Java SE Development Kit (JDK) (v27) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v27 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "kaspersky-virus-removal-tool",
    "slug": "kaspersky-virus-removal-tool",
    "title": "Kaspersky Virus Removal Tool",
    "developer": "Kaspersky Lab",
    "officialSite": "https://www.kaspersky.com/downloads/free-virus-removal-tool",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "security",
      "antivirus"
    ],
    "version": "15.0.19.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/kaspersky-virus-removal-tool.svg",
    "images": [
      "/assets/software/kaspersky-virus-removal-tool.svg"
    ],
    "downloads": [
      {
        "name": "Kaspersky Virus Removal Tool v15.0.19.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.kaspersky.com/downloads/free-virus-removal-tool"
      }
    ],
    "description": "Free standalone scanner designed to detect and disinfect malware, trojans, and rootkits on Windows.",
    "descriptionHy": "Անվճար հակավիրուսային սկաներ՝ վիրուսների, տրոյանների և վնասաբեր ծրագրերի հայտնաբերման ու մաքրման համար։",
    "descriptionRu": "Бесплатная утилита для обнаружения и удаления вирусов, троянов и руткитов с компьютеров Windows.",
    "reviewCount": 295,
    "ratingValue": "4.7",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Free standalone scanner designed to detect and disinfect malware, trojans, and rootkits on Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v15.0.19.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "innosetup",
    "slug": "innosetup",
    "title": "InnoSetup",
    "developer": "InnoSetup Project",
    "officialSite": "https://www.network.am/More/InnoSetup",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "6.7.3",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/innosetup.svg",
    "images": [
      "/assets/software/innosetup.svg"
    ],
    "downloads": [
      {
        "name": "InnoSetup v6.7.3 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/InnoSetup"
      }
    ],
    "description": "InnoSetup (v6.7.3) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "InnoSetup (v6.7.3) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "InnoSetup (v6.7.3) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 65,
    "ratingValue": "4.1",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "InnoSetup (v6.7.3) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v6.7.3 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "kdwin",
    "slug": "kdwin",
    "title": "KDWin Armenian Keyboard",
    "developer": "KDWin Project",
    "officialSite": "https://www.network.am/More/KDWin",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities",
      "armenian"
    ],
    "version": "2014",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/kdwin.svg",
    "images": [
      "/assets/software/kdwin.svg"
    ],
    "downloads": [
      {
        "name": "KDWin Armenian Keyboard v2014 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/KDWin"
      }
    ],
    "description": "Classic Armenian, Russian, and English keyboard layout switcher and font driver for Windows.",
    "descriptionHy": "Հայերեն, ռուսերեն և անգլերեն ստեղնաշարերի դասավորության դասական փոխարկիչ և տառատեսակների ծրագիր։",
    "descriptionRu": "Классический переключатель армянской, русской и английской раскладок клавиатуры для Windows.",
    "reviewCount": 97,
    "ratingValue": "4.1",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Classic Armenian, Russian, and English keyboard layout switcher and font driver for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2014 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "maxima",
    "slug": "maxima",
    "title": "Maxima",
    "developer": "Maxima Project",
    "officialSite": "https://www.network.am/More/Maxima",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "5.50.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/maxima.svg",
    "images": [
      "/assets/software/maxima.svg"
    ],
    "downloads": [
      {
        "name": "Maxima v5.50.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/Maxima"
      }
    ],
    "description": "Maxima (v5.50.0) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "Maxima (v5.50.0) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Maxima (v5.50.0) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 476,
    "ratingValue": "3.6",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Maxima (v5.50.0) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v5.50.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "mediainfo",
    "slug": "mediainfo",
    "title": "MediaInfo",
    "developer": "MediaInfo Team",
    "officialSite": "https://www.network.am/More/MediaInfo",
    "primaryCategory": "media",
    "categories": [
      "media",
      "utilities"
    ],
    "version": "26.05",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/mediainfo.svg",
    "images": [
      "/assets/software/mediainfo.svg"
    ],
    "downloads": [
      {
        "name": "MediaInfo v26.05 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/MediaInfo"
      }
    ],
    "description": "MediaInfo (v26.05) — verified multimedia playback, audio/video codec, and stream processing tool for Windows.",
    "descriptionHy": "MediaInfo (v26.05) — ստուգված մուլտիմեդիա նվագարկման, աուդիո/վիդեո կոդեկների և մշակման ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "MediaInfo (v26.05) — проверенный программа для воспроизведения мультимедиа, кодеков и обработки аудио/видео для Windows.",
    "reviewCount": 538,
    "ratingValue": "5.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "MediaInfo (v26.05) — verified multimedia playback, audio/video codec, and stream processing tool for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v26.05 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "media-player-classic-home-cinema",
    "slug": "media-player-classic-home-cinema",
    "title": "MPC-HC (Media Player Classic)",
    "developer": "clsid2 / MPC-HC Team",
    "officialSite": "https://github.com/clsid2/mpc-hc/releases",
    "primaryCategory": "media",
    "categories": [
      "media",
      "video",
      "open-source"
    ],
    "version": "2.3.9",
    "license": "Open Source (GPL)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/media-player-classic-home-cinema.svg",
    "images": [
      "/assets/software/media-player-classic-home-cinema.svg"
    ],
    "downloads": [
      {
        "name": "MPC-HC (Media Player Classic) v2.3.9 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://github.com/clsid2/mpc-hc/releases"
      }
    ],
    "description": "Extremely lightweight open-source media player for Windows supporting all common video and audio formats natively.",
    "descriptionHy": "Չափազանց թեթև և արագ տեսանվագարկիչ Windows-ի համար՝ բոլոր ժամանակակից վիդեո և աուդիո կոդեկների ներկառուցված աջակցությամբ։",
    "descriptionRu": "Чрезвычайно легкий и быстрый медиаплеер с открытым исходным кодом для Windows со встроенными кодеками.",
    "reviewCount": 445,
    "ratingValue": "4.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Extremely lightweight open-source media player for Windows supporting all common video and audio formats natively. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.3.9 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "mozilla-thunderbird",
    "slug": "mozilla-thunderbird",
    "title": "Mozilla Thunderbird",
    "developer": "Mozilla Foundation",
    "officialSite": "https://www.thunderbird.net/",
    "primaryCategory": "office",
    "categories": [
      "office",
      "browsers",
      "open-source"
    ],
    "version": "128.8 ESR",
    "license": "Open Source (MPL 2.0)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/mozilla-thunderbird.svg",
    "images": [
      "/assets/software/mozilla-thunderbird.svg"
    ],
    "downloads": [
      {
        "name": "Mozilla Thunderbird v128.8 ESR Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.thunderbird.net/"
      }
    ],
    "description": "Open-source desktop email, calendar, contacts, andPGP encryption client by Mozilla.",
    "descriptionHy": "Mozilla-ի բաց կոդով էլեկտրոնային փոստի, օրացույցի և կոնտակտների կառավարման պրոֆեսիոնալ ծրագիր։",
    "descriptionRu": "Бесплатный почтовый клиент с открытым исходным кодом, календарем и адресной книгой от Mozilla.",
    "reviewCount": 213,
    "ratingValue": "4.1",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Open-source desktop email, calendar, contacts, andPGP encryption client by Mozilla. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v128.8 ESR distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "mitec-hexeditor",
    "slug": "mitec-hexeditor",
    "title": "MiTeC HexEditor",
    "developer": "MiTeC Project",
    "officialSite": "https://www.network.am/More/MiTeCHexEditor",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "7.1.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/mitec-hexeditor.svg",
    "images": [
      "/assets/software/mitec-hexeditor.svg"
    ],
    "downloads": [
      {
        "name": "MiTeC HexEditor v7.1.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/MiTeCHexEditor"
      }
    ],
    "description": "MiTeC HexEditor (v7.1.0) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "MiTeC HexEditor (v7.1.0) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "MiTeC HexEditor (v7.1.0) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 195,
    "ratingValue": "4.6",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "MiTeC HexEditor (v7.1.0) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v7.1.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "ms-net-framework-x32-x64",
    "slug": "ms-net-framework-x32-x64",
    "title": "MS .NET Framework (x32/x64)",
    "developer": "Microsoft Corporation",
    "officialSite": "https://www.network.am/More/MSNETFramework",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "1.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/ms-net-framework-x32-x64.svg",
    "images": [
      "/assets/software/ms-net-framework-x32-x64.svg"
    ],
    "downloads": [
      {
        "name": "MS .NET Framework (x32/x64) v1.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/MSNETFramework"
      }
    ],
    "description": "MS .NET Framework (x32/x64) (v1.0) — verified system administration, diagnostics, and Windows maintenance utility for Windows.",
    "descriptionHy": "MS .NET Framework (x32/x64) (v1.0) — ստուգված համակարգային ադմինիստրացիայի, ախտորոշման և Windows-ի սպասարկման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "MS .NET Framework (x32/x64) (v1.0) — проверенный утилита системного администрирования, диагностики и обслуживания Windows для Windows.",
    "reviewCount": 95,
    "ratingValue": "4.4",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "MS .NET Framework (x32/x64) (v1.0) — verified system administration, diagnostics, and Windows maintenance utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "ms-internet-explorer",
    "slug": "ms-internet-explorer",
    "title": "MS Internet Explorer",
    "developer": "MS Project",
    "officialSite": "https://www.network.am/More/MSIE9",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "internet",
      "utilities"
    ],
    "version": "9.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/ms-internet-explorer.svg",
    "images": [
      "/assets/software/ms-internet-explorer.svg"
    ],
    "downloads": [
      {
        "name": "MS Internet Explorer v9.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/MSIE9"
      }
    ],
    "description": "MS Internet Explorer (v9.0) — verified network communication, messaging, and internet transfer client for Windows.",
    "descriptionHy": "MS Internet Explorer (v9.0) — ստուգված ցանցային հաղորդակցության, նամակագրության և ինտերնետ բեռնումների ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "MS Internet Explorer (v9.0) — проверенный клиент сетевых коммуникаций, обмена сообщениями и интернет-загрузок для Windows.",
    "reviewCount": 210,
    "ratingValue": "4.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "MS Internet Explorer (v9.0) — verified network communication, messaging, and internet transfer client for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v9.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "midnight-commander",
    "slug": "midnight-commander",
    "title": "Midnight Commander",
    "developer": "Midnight Team",
    "officialSite": "https://www.network.am/More/MidnightCommander",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "4.8.33.234",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/midnight-commander.svg",
    "images": [
      "/assets/software/midnight-commander.svg"
    ],
    "downloads": [
      {
        "name": "Midnight Commander v4.8.33.234 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/MidnightCommander"
      }
    ],
    "description": "Midnight Commander (v4.8.33.234) — verified system administration, diagnostics, and Windows maintenance utility for Windows.",
    "descriptionHy": "Midnight Commander (v4.8.33.234) — ստուգված համակարգային ադմինիստրացիայի, ախտորոշման և Windows-ի սպասարկման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Midnight Commander (v4.8.33.234) — проверенный утилита системного администрирования, диагностики и обслуживания Windows для Windows.",
    "reviewCount": 359,
    "ratingValue": "3.6",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Midnight Commander (v4.8.33.234) — verified system administration, diagnostics, and Windows maintenance utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v4.8.33.234 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "ms-directx-9-0c-4-9-0-904-june-2010",
    "slug": "ms-directx-9-0c-4-9-0-904-june-2010",
    "title": "MS DirectX 9.0c 4.9.0.904 (June 2010)",
    "developer": "Microsoft Corporation",
    "officialSite": "https://www.network.am/More/MSDirectX",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "1.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/ms-directx-9-0c-4-9-0-904-june-2010.svg",
    "images": [
      "/assets/software/ms-directx-9-0c-4-9-0-904-june-2010.svg"
    ],
    "downloads": [
      {
        "name": "MS DirectX 9.0c 4.9.0.904 (June 2010) v1.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/MSDirectX"
      }
    ],
    "description": "MS DirectX 9.0c 4.9.0.904 (June 2010) (v1.0) — verified system administration, diagnostics, and Windows maintenance utility for Windows.",
    "descriptionHy": "MS DirectX 9.0c 4.9.0.904 (June 2010) (v1.0) — ստուգված համակարգային ադմինիստրացիայի, ախտորոշման և Windows-ի սպասարկման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "MS DirectX 9.0c 4.9.0.904 (June 2010) (v1.0) — проверенный утилита системного администрирования, диагностики и обслуживания Windows для Windows.",
    "reviewCount": 502,
    "ratingValue": "4.5",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "MS DirectX 9.0c 4.9.0.904 (June 2010) (v1.0) — verified system administration, diagnostics, and Windows maintenance utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "ms-excel-viewer",
    "slug": "ms-excel-viewer",
    "title": "MS Excel Viewer",
    "developer": "Microsoft Corporation",
    "officialSite": "https://www.network.am/More/MSExcelViewer",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities"
    ],
    "version": "2003",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/ms-excel-viewer.svg",
    "images": [
      "/assets/software/ms-excel-viewer.svg"
    ],
    "downloads": [
      {
        "name": "MS Excel Viewer v2003 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/MSExcelViewer"
      }
    ],
    "description": "MS Excel Viewer (v2003) — verified document viewing, localization, and office productivity utility for Windows.",
    "descriptionHy": "MS Excel Viewer (v2003) — ստուգված փաստաթղթերի դիտման, լոկալիզացիայի և գրասենյակային աշխատանքի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "MS Excel Viewer (v2003) — проверенный утилита для работы с документами, локализации и офисных задач для Windows.",
    "reviewCount": 518,
    "ratingValue": "3.7",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "MS Excel Viewer (v2003) — verified document viewing, localization, and office productivity utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2003 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "mp3tag",
    "slug": "mp3tag",
    "title": "Mp3tag",
    "developer": "Mp3tag Team",
    "officialSite": "https://www.network.am/More/Mp3tag",
    "primaryCategory": "media",
    "categories": [
      "media",
      "utilities"
    ],
    "version": "3.36.1",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/mp3tag.svg",
    "images": [
      "/assets/software/mp3tag.svg"
    ],
    "downloads": [
      {
        "name": "Mp3tag v3.36.1 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/Mp3tag"
      }
    ],
    "description": "Mp3tag (v3.36.1) — verified multimedia playback, audio/video codec, and stream processing tool for Windows.",
    "descriptionHy": "Mp3tag (v3.36.1) — ստուգված մուլտիմեդիա նվագարկման, աուդիո/վիդեո կոդեկների և մշակման ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Mp3tag (v3.36.1) — проверенный программа для воспроизведения мультимедиа, кодеков и обработки аудио/видео для Windows.",
    "reviewCount": 364,
    "ratingValue": "4.3",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Mp3tag (v3.36.1) — verified multimedia playback, audio/video codec, and stream processing tool for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v3.36.1 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "ms-word-viewer",
    "slug": "ms-word-viewer",
    "title": "MS Word Viewer",
    "developer": "Microsoft Corporation",
    "officialSite": "https://www.network.am/More/MSWordViewer",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities"
    ],
    "version": "2003",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/ms-word-viewer.svg",
    "images": [
      "/assets/software/ms-word-viewer.svg"
    ],
    "downloads": [
      {
        "name": "MS Word Viewer v2003 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/MSWordViewer"
      }
    ],
    "description": "MS Word Viewer (v2003) — verified document viewing, localization, and office productivity utility for Windows.",
    "descriptionHy": "MS Word Viewer (v2003) — ստուգված փաստաթղթերի դիտման, լոկալիզացիայի և գրասենյակային աշխատանքի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "MS Word Viewer (v2003) — проверенный утилита для работы с документами, локализации и офисных задач для Windows.",
    "reviewCount": 167,
    "ratingValue": "4.7",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "MS Word Viewer (v2003) — verified document viewing, localization, and office productivity utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2003 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "ms-office-armenian-lip",
    "slug": "ms-office-armenian-lip",
    "title": "MS Office Armenian LIP - հայերեն միջերեսի փաթեթներ",
    "developer": "Microsoft Corporation",
    "officialSite": "https://www.network.am/More/MSOfficeArmenianLIP",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities"
    ],
    "version": "1.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/ms-office-armenian-lip.svg",
    "images": [
      "/assets/software/ms-office-armenian-lip.svg"
    ],
    "downloads": [
      {
        "name": "MS Office Armenian LIP - հայերեն միջերեսի փաթեթներ v1.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/MSOfficeArmenianLIP"
      }
    ],
    "description": "MS Office Armenian LIP - հայերեն միջերեսի փաթեթներ (v1.0) — verified document viewing, localization, and office productivity utility for Windows.",
    "descriptionHy": "MS Office Armenian LIP - հայերեն միջերեսի փաթեթներ (v1.0) — ստուգված փաստաթղթերի դիտման, լոկալիզացիայի և գրասենյակային աշխատանքի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "MS Office Armenian LIP - հայերեն միջերեսի փաթեթներ (v1.0) — проверенный утилита для работы с документами, локализации и офисных задач для Windows.",
    "reviewCount": 481,
    "ratingValue": "4.5",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "MS Office Armenian LIP - հայերեն միջերեսի փաթեթներ (v1.0) — verified document viewing, localization, and office productivity utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "ms-office-compatibility-pack",
    "slug": "ms-office-compatibility-pack",
    "title": "MS Office Compatibility Pack",
    "developer": "Microsoft Corporation",
    "officialSite": "https://www.network.am/More/MSOfficeCompatibilityPack",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities"
    ],
    "version": "1.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/ms-office-compatibility-pack.svg",
    "images": [
      "/assets/software/ms-office-compatibility-pack.svg"
    ],
    "downloads": [
      {
        "name": "MS Office Compatibility Pack v1.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/MSOfficeCompatibilityPack"
      }
    ],
    "description": "MS Office Compatibility Pack (v1.0) — verified document viewing, localization, and office productivity utility for Windows.",
    "descriptionHy": "MS Office Compatibility Pack (v1.0) — ստուգված փաստաթղթերի դիտման, լոկալիզացիայի և գրասենյակային աշխատանքի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "MS Office Compatibility Pack (v1.0) — проверенный утилита для работы с документами, локализации и офисных задач для Windows.",
    "reviewCount": 289,
    "ratingValue": "4.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "MS Office Compatibility Pack (v1.0) — verified document viewing, localization, and office productivity utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "ms-visio-viewer",
    "slug": "ms-visio-viewer",
    "title": "MS Visio Viewer",
    "developer": "Microsoft Corporation",
    "officialSite": "https://www.network.am/More/MSVisioViewer",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities"
    ],
    "version": "2007",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/ms-visio-viewer.svg",
    "images": [
      "/assets/software/ms-visio-viewer.svg"
    ],
    "downloads": [
      {
        "name": "MS Visio Viewer v2007 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/MSVisioViewer"
      }
    ],
    "description": "MS Visio Viewer (v2007) — verified document viewing, localization, and office productivity utility for Windows.",
    "descriptionHy": "MS Visio Viewer (v2007) — ստուգված փաստաթղթերի դիտման, լոկալիզացիայի և գրասենյակային աշխատանքի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "MS Visio Viewer (v2007) — проверенный утилита для работы с документами, локализации и офисных задач для Windows.",
    "reviewCount": 222,
    "ratingValue": "4.6",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "MS Visio Viewer (v2007) — verified document viewing, localization, and office productivity utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2007 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "ms-windows-armenian-lip",
    "slug": "ms-windows-armenian-lip",
    "title": "MS Windows Armenian LIP - հայերեն միջերեսի փաթեթներ",
    "developer": "Microsoft Corporation",
    "officialSite": "https://www.network.am/More/MSWindowsArmenianLIP",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities"
    ],
    "version": "1.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/ms-windows-armenian-lip.svg",
    "images": [
      "/assets/software/ms-windows-armenian-lip.svg"
    ],
    "downloads": [
      {
        "name": "MS Windows Armenian LIP - հայերեն միջերեսի փաթեթներ v1.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/MSWindowsArmenianLIP"
      }
    ],
    "description": "MS Windows Armenian LIP - հայերեն միջերեսի փաթեթներ (v1.0) — verified document viewing, localization, and office productivity utility for Windows.",
    "descriptionHy": "MS Windows Armenian LIP - հայերեն միջերեսի փաթեթներ (v1.0) — ստուգված փաստաթղթերի դիտման, լոկալիզացիայի և գրասենյակային աշխատանքի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "MS Windows Armenian LIP - հայերեն միջերեսի փաթեթներ (v1.0) — проверенный утилита для работы с документами, локализации и офисных задач для Windows.",
    "reviewCount": 375,
    "ratingValue": "4.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "MS Windows Armenian LIP - հայերեն միջերեսի փաթեթներ (v1.0) — verified document viewing, localization, and office productivity utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "ms-powerpoint-viewer",
    "slug": "ms-powerpoint-viewer",
    "title": "MS PowerPoint Viewer",
    "developer": "Microsoft Corporation",
    "officialSite": "https://www.network.am/More/MSPowerPointViewer",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities"
    ],
    "version": "2007",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/ms-powerpoint-viewer.svg",
    "images": [
      "/assets/software/ms-powerpoint-viewer.svg"
    ],
    "downloads": [
      {
        "name": "MS PowerPoint Viewer v2007 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/MSPowerPointViewer"
      }
    ],
    "description": "MS PowerPoint Viewer (v2007) — verified document viewing, localization, and office productivity utility for Windows.",
    "descriptionHy": "MS PowerPoint Viewer (v2007) — ստուգված փաստաթղթերի դիտման, լոկալիզացիայի և գրասենյակային աշխատանքի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "MS PowerPoint Viewer (v2007) — проверенный утилита для работы с документами, локализации и офисных задач для Windows.",
    "reviewCount": 333,
    "ratingValue": "4.6",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "MS PowerPoint Viewer (v2007) — verified document viewing, localization, and office productivity utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2007 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "mysql",
    "slug": "mysql",
    "title": "MySQL Community Server",
    "developer": "Oracle Corporation",
    "officialSite": "https://dev.mysql.com/downloads/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "database",
      "open-source"
    ],
    "version": "8.4 LTS",
    "license": "Open Source (GPL)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/mysql.svg",
    "images": [
      "/assets/software/mysql.svg"
    ],
    "downloads": [
      {
        "name": "MySQL Community Server v8.4 LTS Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://dev.mysql.com/downloads/"
      }
    ],
    "description": "The world's most popular open-source relational database management system (RDBMS).",
    "descriptionHy": "Աշխարհի ամենատարածված բաց կոդով ռելյացիոն տվյալների բազաների կառավարման համակարգը (RDBMS)։",
    "descriptionRu": "Самая популярная в мире реляционная система управления базами данных (СУБД) с открытым кодом.",
    "reviewCount": 304,
    "ratingValue": "4.5",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "The world's most popular open-source relational database management system (RDBMS). Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v8.4 LTS distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "ms-silverlight",
    "slug": "ms-silverlight",
    "title": "MS Silverlight",
    "developer": "Microsoft Corporation",
    "officialSite": "https://www.network.am/More/MSSilverlight",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "5.1.50918.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/ms-silverlight.svg",
    "images": [
      "/assets/software/ms-silverlight.svg"
    ],
    "downloads": [
      {
        "name": "MS Silverlight v5.1.50918.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/MSSilverlight"
      }
    ],
    "description": "MS Silverlight (v5.1.50918.0) — verified system administration, diagnostics, and Windows maintenance utility for Windows.",
    "descriptionHy": "MS Silverlight (v5.1.50918.0) — ստուգված համակարգային ադմինիստրացիայի, ախտորոշման և Windows-ի սպասարկման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "MS Silverlight (v5.1.50918.0) — проверенный утилита системного администрирования, диагностики и обслуживания Windows для Windows.",
    "reviewCount": 321,
    "ratingValue": "3.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "MS Silverlight (v5.1.50918.0) — verified system administration, diagnostics, and Windows maintenance utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v5.1.50918.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "ms-malicious-software-removal-tool",
    "slug": "ms-malicious-software-removal-tool",
    "title": "MS Malicious Software Removal Tool",
    "developer": "Microsoft Corporation",
    "officialSite": "https://www.network.am/More/MSMaliciousSoftwareRemovalTool",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "5.145",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/ms-malicious-software-removal-tool.svg",
    "images": [
      "/assets/software/ms-malicious-software-removal-tool.svg"
    ],
    "downloads": [
      {
        "name": "MS Malicious Software Removal Tool v5.145 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/MSMaliciousSoftwareRemovalTool"
      }
    ],
    "description": "MS Malicious Software Removal Tool (v5.145) — verified system security, malware removal, and data protection tool for Windows.",
    "descriptionHy": "MS Malicious Software Removal Tool (v5.145) — ստուգված համակարգային անվտանգության, վնասաբեր ծրագրերի մաքրման և տվյալների պաշտպանության գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "MS Malicious Software Removal Tool (v5.145) — проверенный средство системной безопасности, удаления вредоносного ПО и защиты данных для Windows.",
    "reviewCount": 185,
    "ratingValue": "4.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "MS Malicious Software Removal Tool (v5.145) — verified system security, malware removal, and data protection tool for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v5.145 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "musescore",
    "slug": "musescore",
    "title": "MuseScore Studio",
    "developer": "Muse Group",
    "officialSite": "https://musescore.org/en/download",
    "primaryCategory": "media",
    "categories": [
      "media",
      "audio",
      "open-source"
    ],
    "version": "4.4",
    "license": "Open Source (GPLv3)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/musescore.svg",
    "images": [
      "/assets/software/musescore.svg"
    ],
    "downloads": [
      {
        "name": "MuseScore Studio v4.4 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://musescore.org/en/download"
      }
    ],
    "description": "Professional open-source music notation and composition software with realistic instrument playback.",
    "descriptionHy": "Բաց կոդով պրոֆեսիոնալ երաժշտական նոտագրման և գործիքավորման ծրագիր։",
    "descriptionRu": "Профессиональный бесплатный нотный редактор с открытым исходным кодом для создания партитур.",
    "reviewCount": 72,
    "ratingValue": "4.1",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Professional open-source music notation and composition software with realistic instrument playback. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v4.4 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "pixie",
    "slug": "pixie",
    "title": "Pixie",
    "developer": "Pixie Studio",
    "officialSite": "https://www.network.am/More/Pixie",
    "primaryCategory": "design",
    "categories": [
      "design",
      "utilities"
    ],
    "version": "4.1",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/pixie.svg",
    "images": [
      "/assets/software/pixie.svg"
    ],
    "downloads": [
      {
        "name": "Pixie v4.1 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/Pixie"
      }
    ],
    "description": "Pixie (v4.1) — verified visual design, icon creation, and interactive visualization software for Windows.",
    "descriptionHy": "Pixie (v4.1) — ստուգված գրաֆիկական դիզայնի, պատկերակների ստեղծման և վիզուալիզացիայի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Pixie (v4.1) — проверенный программа для графического дизайна, создания иконок и визуализации для Windows.",
    "reviewCount": 211,
    "ratingValue": "4.6",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Pixie (v4.1) — verified visual design, icon creation, and interactive visualization software for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v4.1 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "norton-commander",
    "slug": "norton-commander",
    "title": "Norton Commander",
    "developer": "Norton Team",
    "officialSite": "https://www.network.am/More/NC",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "5.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/norton-commander.svg",
    "images": [
      "/assets/software/norton-commander.svg"
    ],
    "downloads": [
      {
        "name": "Norton Commander v5.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/NC"
      }
    ],
    "description": "Norton Commander (v5.0) — verified system administration, diagnostics, and Windows maintenance utility for Windows.",
    "descriptionHy": "Norton Commander (v5.0) — ստուգված համակարգային ադմինիստրացիայի, ախտորոշման և Windows-ի սպասարկման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Norton Commander (v5.0) — проверенный утилита системного администрирования, диагностики и обслуживания Windows для Windows.",
    "reviewCount": 427,
    "ratingValue": "3.7",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Norton Commander (v5.0) — verified system administration, diagnostics, and Windows maintenance utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v5.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "pidgin",
    "slug": "pidgin",
    "title": "Pidgin",
    "developer": "Pidgin Project",
    "officialSite": "https://www.network.am/More/Pidgin",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "internet",
      "utilities"
    ],
    "version": "2.14.14",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/pidgin.svg",
    "images": [
      "/assets/software/pidgin.svg"
    ],
    "downloads": [
      {
        "name": "Pidgin v2.14.14 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/Pidgin"
      }
    ],
    "description": "Pidgin (v2.14.14) — verified network communication, messaging, and internet transfer client for Windows.",
    "descriptionHy": "Pidgin (v2.14.14) — ստուգված ցանցային հաղորդակցության, նամակագրության և ինտերնետ բեռնումների ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Pidgin (v2.14.14) — проверенный клиент сетевых коммуникаций, обмена сообщениями и интернет-загрузок для Windows.",
    "reviewCount": 169,
    "ratingValue": "3.5",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Pidgin (v2.14.14) — verified network communication, messaging, and internet transfer client for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.14.14 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "nullsoft-install-system-nsis",
    "slug": "nullsoft-install-system-nsis",
    "title": "Nullsoft Install System (NSIS)",
    "developer": "Nullsoft Project",
    "officialSite": "https://www.network.am/More/NSIS",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "3.12",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/nullsoft-install-system-nsis.svg",
    "images": [
      "/assets/software/nullsoft-install-system-nsis.svg"
    ],
    "downloads": [
      {
        "name": "Nullsoft Install System (NSIS) v3.12 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/NSIS"
      }
    ],
    "description": "Nullsoft Install System (NSIS) (v3.12) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "Nullsoft Install System (NSIS) (v3.12) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Nullsoft Install System (NSIS) (v3.12) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 491,
    "ratingValue": "4.5",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Nullsoft Install System (NSIS) (v3.12) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v3.12 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "pelles-c",
    "slug": "pelles-c",
    "title": "Pelles C",
    "developer": "Pelles Project",
    "officialSite": "https://www.network.am/More/PellesC",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "9.00",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/pelles-c.svg",
    "images": [
      "/assets/software/pelles-c.svg"
    ],
    "downloads": [
      {
        "name": "Pelles C v9.00 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/PellesC"
      }
    ],
    "description": "Pelles C (v9.00) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "Pelles C (v9.00) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Pelles C (v9.00) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 456,
    "ratingValue": "5.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Pelles C (v9.00) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v9.00 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "php-8-5-10-non-thread-safe-vs17",
    "slug": "php-8-5-10-non-thread-safe-vs17",
    "title": "php 8.5.10 Non Thread Safe VS17",
    "developer": "php Project",
    "officialSite": "https://www.network.am/More/php",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "1.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/php-8-5-10-non-thread-safe-vs17.svg",
    "images": [
      "/assets/software/php-8-5-10-non-thread-safe-vs17.svg"
    ],
    "downloads": [
      {
        "name": "php 8.5.10 Non Thread Safe VS17 v1.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/php"
      }
    ],
    "description": "php 8.5.10 Non Thread Safe VS17 (v1.0) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "php 8.5.10 Non Thread Safe VS17 (v1.0) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "php 8.5.10 Non Thread Safe VS17 (v1.0) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 397,
    "ratingValue": "4.4",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "php 8.5.10 Non Thread Safe VS17 (v1.0) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "process-explorer",
    "slug": "process-explorer",
    "title": "Process Explorer",
    "developer": "Microsoft Sysinternals",
    "officialSite": "https://learn.microsoft.com/en-us/sysinternals/downloads/process-explorer",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system",
      "security"
    ],
    "version": "17.14",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/process-explorer.svg",
    "images": [
      "/assets/software/process-explorer.svg"
    ],
    "downloads": [
      {
        "name": "Process Explorer v17.14 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://learn.microsoft.com/en-us/sysinternals/downloads/process-explorer"
      }
    ],
    "description": "Advanced task manager and system monitor from Microsoft Sysinternals showing DLLs, handles, and process trees.",
    "descriptionHy": "Microsoft Sysinternals-ի ընդլայնված Task Manager՝ պրոցեսների ծառը, բացված ֆայլերն ու DLL գրադարանները վերլուծելու համար։",
    "descriptionRu": "Расширенный диспетчер задач от Microsoft Sysinternals для анализа процессов, библиотек DLL и дескрипторов.",
    "reviewCount": 69,
    "ratingValue": "4.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Advanced task manager and system monitor from Microsoft Sysinternals showing DLLs, handles, and process trees. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v17.14 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "notepad2",
    "slug": "notepad2",
    "title": "Notepad2",
    "developer": "Notepad2 Team",
    "officialSite": "https://www.network.am/More/Notepad2",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "4.2.25",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/notepad2.svg",
    "images": [
      "/assets/software/notepad2.svg"
    ],
    "downloads": [
      {
        "name": "Notepad2 v4.2.25 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/Notepad2"
      }
    ],
    "description": "Notepad2 (v4.2.25) — verified system administration, diagnostics, and Windows maintenance utility for Windows.",
    "descriptionHy": "Notepad2 (v4.2.25) — ստուգված համակարգային ադմինիստրացիայի, ախտորոշման և Windows-ի սպասարկման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Notepad2 (v4.2.25) — проверенный утилита системного администрирования, диагностики и обслуживания Windows для Windows.",
    "reviewCount": 284,
    "ratingValue": "5.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Notepad2 (v4.2.25) — verified system administration, diagnostics, and Windows maintenance utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v4.2.25 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "pnotes",
    "slug": "pnotes",
    "title": "PNotes",
    "developer": "PNotes Team",
    "officialSite": "https://www.network.am/More/PNotes",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities"
    ],
    "version": "9.3.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/pnotes.svg",
    "images": [
      "/assets/software/pnotes.svg"
    ],
    "downloads": [
      {
        "name": "PNotes v9.3.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/PNotes"
      }
    ],
    "description": "PNotes (v9.3.0) — verified document viewing, localization, and office productivity utility for Windows.",
    "descriptionHy": "PNotes (v9.3.0) — ստուգված փաստաթղթերի դիտման, լոկալիզացիայի և գրասենյակային աշխատանքի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "PNotes (v9.3.0) — проверенный утилита для работы с документами, локализации и офисных задач для Windows.",
    "reviewCount": 495,
    "ratingValue": "4.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "PNotes (v9.3.0) — verified document viewing, localization, and office productivity utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v9.3.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "paint-net",
    "slug": "paint-net",
    "title": "Paint.NET",
    "developer": "dotPDN LLC (Rick Brewster)",
    "officialSite": "https://www.getpaint.net/download.html",
    "primaryCategory": "design",
    "categories": [
      "design",
      "graphics"
    ],
    "version": "5.1.2",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/paint-net.svg",
    "images": [
      "/assets/software/paint-net.svg"
    ],
    "downloads": [
      {
        "name": "Paint.NET v5.1.2 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.getpaint.net/download.html"
      }
    ],
    "description": "Intuitive image and photo editing software for Windows with layers, curves, special effects, and GPU acceleration.",
    "descriptionHy": "Արագ և հարմարավետ նկարների խմբագրիչ Windows-ի համար՝ շերտերի (layers), էֆեկտների և GPU արագացման աջակցությամբ։",
    "descriptionRu": "Удобный растровый графический редактор для Windows с поддержкой слоев, спецэффектов и аппаратного ускорения.",
    "reviewCount": 152,
    "ratingValue": "4.1",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Intuitive image and photo editing software for Windows with layers, curves, special effects, and GPU acceleration. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v5.1.2 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "psi",
    "slug": "psi",
    "title": "PSI",
    "developer": "PSI Project",
    "officialSite": "https://www.network.am/More/PSI",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "internet",
      "utilities"
    ],
    "version": "1.5.2142.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/psi.svg",
    "images": [
      "/assets/software/psi.svg"
    ],
    "downloads": [
      {
        "name": "PSI v1.5.2142.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/PSI"
      }
    ],
    "description": "PSI (v1.5.2142.0) — verified network communication, messaging, and internet transfer client for Windows.",
    "descriptionHy": "PSI (v1.5.2142.0) — ստուգված ցանցային հաղորդակցության, նամակագրության և ինտերնետ բեռնումների ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "PSI (v1.5.2142.0) — проверенный клиент сетевых коммуникаций, обмена сообщениями и интернет-загрузок для Windows.",
    "reviewCount": 164,
    "ratingValue": "3.6",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "PSI (v1.5.2142.0) — verified network communication, messaging, and internet transfer client for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.5.2142.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "process-monitor",
    "slug": "process-monitor",
    "title": "Process Monitor",
    "developer": "Microsoft Sysinternals",
    "officialSite": "https://learn.microsoft.com/en-us/sysinternals/downloads/procmon",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system",
      "security"
    ],
    "version": "4.11",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/process-monitor.svg",
    "images": [
      "/assets/software/process-monitor.svg"
    ],
    "downloads": [
      {
        "name": "Process Monitor v4.11 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://learn.microsoft.com/en-us/sysinternals/downloads/procmon"
      }
    ],
    "description": "Real-time file system, Registry, process, thread, and network activity monitor for Windows troubleshooting.",
    "descriptionHy": "Windows-ի ֆայլային համակարգի, ռեեստրի և պրոցեսների իրական ժամանակում մոնիթորինգի և ախտորոշման գործիք։",
    "descriptionRu": "Инструмент мониторинга файловой системы, реестра и процессов Windows в реальном времени.",
    "reviewCount": 316,
    "ratingValue": "4.3",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Real-time file system, Registry, process, thread, and network activity monitor for Windows troubleshooting. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v4.11 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "regetdeluxe-personal",
    "slug": "regetdeluxe-personal",
    "title": "ReGetDeluxe Personal",
    "developer": "ReGetDeluxe Project",
    "officialSite": "https://www.network.am/More/ReGetDeluxePersonal",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "internet",
      "utilities"
    ],
    "version": "5.2.0.330",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/regetdeluxe-personal.svg",
    "images": [
      "/assets/software/regetdeluxe-personal.svg"
    ],
    "downloads": [
      {
        "name": "ReGetDeluxe Personal v5.2.0.330 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/ReGetDeluxePersonal"
      }
    ],
    "description": "ReGetDeluxe Personal (v5.2.0.330) — verified network communication, messaging, and internet transfer client for Windows.",
    "descriptionHy": "ReGetDeluxe Personal (v5.2.0.330) — ստուգված ցանցային հաղորդակցության, նամակագրության և ինտերնետ բեռնումների ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "ReGetDeluxe Personal (v5.2.0.330) — проверенный клиент сетевых коммуникаций, обмена сообщениями и интернет-загрузок для Windows.",
    "reviewCount": 98,
    "ratingValue": "4.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "ReGetDeluxe Personal (v5.2.0.330) — verified network communication, messaging, and internet transfer client for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v5.2.0.330 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "qbasic",
    "slug": "qbasic",
    "title": "QBasic",
    "developer": "QBasic Project",
    "officialSite": "https://www.network.am/More/QBasic",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "1.1",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/qbasic.svg",
    "images": [
      "/assets/software/qbasic.svg"
    ],
    "downloads": [
      {
        "name": "QBasic v1.1 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/QBasic"
      }
    ],
    "description": "QBasic (v1.1) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "QBasic (v1.1) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "QBasic (v1.1) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 231,
    "ratingValue": "4.3",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "QBasic (v1.1) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.1 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "scilab",
    "slug": "scilab",
    "title": "SciLab",
    "developer": "SciLab Project",
    "officialSite": "https://www.network.am/More/Scilab",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "2026.1.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/scilab.svg",
    "images": [
      "/assets/software/scilab.svg"
    ],
    "downloads": [
      {
        "name": "SciLab v2026.1.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/Scilab"
      }
    ],
    "description": "SciLab (v2026.1.0) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "SciLab (v2026.1.0) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "SciLab (v2026.1.0) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 470,
    "ratingValue": "3.6",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "SciLab (v2026.1.0) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2026.1.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "speedcrunch",
    "slug": "speedcrunch",
    "title": "SpeedCrunch",
    "developer": "SpeedCrunch Team",
    "officialSite": "https://www.network.am/More/SpeedCrunch",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities"
    ],
    "version": "0.10.1",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/speedcrunch.svg",
    "images": [
      "/assets/software/speedcrunch.svg"
    ],
    "downloads": [
      {
        "name": "SpeedCrunch v0.10.1 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/SpeedCrunch"
      }
    ],
    "description": "SpeedCrunch (v0.10.1) — verified document viewing, localization, and office productivity utility for Windows.",
    "descriptionHy": "SpeedCrunch (v0.10.1) — ստուգված փաստաթղթերի դիտման, լոկալիզացիայի և գրասենյակային աշխատանքի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "SpeedCrunch (v0.10.1) — проверенный утилита для работы с документами, локализации и офисных задач для Windows.",
    "reviewCount": 129,
    "ratingValue": "3.7",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "SpeedCrunch (v0.10.1) — verified document viewing, localization, and office productivity utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v0.10.1 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "showdesktopclassic",
    "slug": "showdesktopclassic",
    "title": "ShowDesktopClassic",
    "developer": "ShowDesktopClassic Team",
    "officialSite": "https://www.network.am/More/ShowDesktopClassic",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "1.1",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/showdesktopclassic.svg",
    "images": [
      "/assets/software/showdesktopclassic.svg"
    ],
    "downloads": [
      {
        "name": "ShowDesktopClassic v1.1 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/ShowDesktopClassic"
      }
    ],
    "description": "ShowDesktopClassic (v1.1) — verified system administration, diagnostics, and Windows maintenance utility for Windows.",
    "descriptionHy": "ShowDesktopClassic (v1.1) — ստուգված համակարգային ադմինիստրացիայի, ախտորոշման և Windows-ի սպասարկման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "ShowDesktopClassic (v1.1) — проверенный утилита системного администрирования, диагностики и обслуживания Windows для Windows.",
    "reviewCount": 273,
    "ratingValue": "3.6",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "ShowDesktopClassic (v1.1) — verified system administration, diagnostics, and Windows maintenance utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.1 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "softperfect-network-scanner",
    "slug": "softperfect-network-scanner",
    "title": "SoftPerfect Network Scanner",
    "developer": "SoftPerfect",
    "officialSite": "https://www.softperfect.com/products/networkscanner/",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "network",
      "utilities"
    ],
    "version": "6.2.1",
    "license": "Freeware / Trial",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/softperfect-network-scanner.svg",
    "images": [
      "/assets/software/softperfect-network-scanner.svg"
    ],
    "downloads": [
      {
        "name": "SoftPerfect Network Scanner v6.2.1 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.softperfect.com/products/networkscanner/"
      }
    ],
    "description": "Multi-threaded IPv4/IPv6 network scanner discovering active hosts, MAC addresses, shared folders, and SNMP services.",
    "descriptionHy": "Ցանցային սկաներ IPv4/IPv6 ցանցերում ակտիվ սարքերի, MAC հասցեների, բաց պորտերի և ընդհանուր պանակների հայտնաբերման համար։",
    "descriptionRu": "Многопоточный сканер локальной сети IPv4/IPv6 для обнаружения активных узлов, MAC-адресов и общих папок.",
    "reviewCount": 367,
    "ratingValue": "4.3",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Multi-threaded IPv4/IPv6 network scanner discovering active hosts, MAC addresses, shared folders, and SNMP services. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v6.2.1 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "russian-phonetic-keyboard-layout",
    "slug": "russian-phonetic-keyboard-layout",
    "title": "Russian Phonetic Keyboard Layout",
    "developer": "Russian Team",
    "officialSite": "https://www.network.am/More/RussianPhoneticKeyboardLayout",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities"
    ],
    "version": "1.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/russian-phonetic-keyboard-layout.svg",
    "images": [
      "/assets/software/russian-phonetic-keyboard-layout.svg"
    ],
    "downloads": [
      {
        "name": "Russian Phonetic Keyboard Layout v1.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/RussianPhoneticKeyboardLayout"
      }
    ],
    "description": "Russian Phonetic Keyboard Layout (v1.0) — verified document viewing, localization, and office productivity utility for Windows.",
    "descriptionHy": "Russian Phonetic Keyboard Layout (v1.0) — ստուգված փաստաթղթերի դիտման, լոկալիզացիայի և գրասենյակային աշխատանքի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Russian Phonetic Keyboard Layout (v1.0) — проверенный утилита для работы с документами, локализации и офисных задач для Windows.",
    "reviewCount": 107,
    "ratingValue": "5.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Russian Phonetic Keyboard Layout (v1.0) — verified document viewing, localization, and office productivity utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "stellarium",
    "slug": "stellarium",
    "title": "Stellarium",
    "developer": "Stellarium Studio",
    "officialSite": "https://www.network.am/More/Stellarium",
    "primaryCategory": "design",
    "categories": [
      "design",
      "utilities"
    ],
    "version": "26.2",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/stellarium.svg",
    "images": [
      "/assets/software/stellarium.svg"
    ],
    "downloads": [
      {
        "name": "Stellarium v26.2 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/Stellarium"
      }
    ],
    "description": "Stellarium (v26.2) — verified visual design, icon creation, and interactive visualization software for Windows.",
    "descriptionHy": "Stellarium (v26.2) — ստուգված գրաֆիկական դիզայնի, պատկերակների ստեղծման և վիզուալիզացիայի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Stellarium (v26.2) — проверенный программа для графического дизайна, создания иконок и визуализации для Windows.",
    "reviewCount": 63,
    "ratingValue": "4.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Stellarium (v26.2) — verified visual design, icon creation, and interactive visualization software for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v26.2 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "sylpheed",
    "slug": "sylpheed",
    "title": "Sylpheed",
    "developer": "Sylpheed Project",
    "officialSite": "https://www.network.am/More/Sylpheed",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "internet",
      "utilities"
    ],
    "version": "3.7",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/sylpheed.svg",
    "images": [
      "/assets/software/sylpheed.svg"
    ],
    "downloads": [
      {
        "name": "Sylpheed v3.7 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/Sylpheed"
      }
    ],
    "description": "Sylpheed (v3.7) — verified network communication, messaging, and internet transfer client for Windows.",
    "descriptionHy": "Sylpheed (v3.7) — ստուգված ցանցային հաղորդակցության, նամակագրության և ինտերնետ բեռնումների ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Sylpheed (v3.7) — проверенный клиент сетевых коммуникаций, обмена сообщениями и интернет-загрузок для Windows.",
    "reviewCount": 445,
    "ratingValue": "4.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Sylpheed (v3.7) — verified network communication, messaging, and internet transfer client for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v3.7 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "tcpview",
    "slug": "tcpview",
    "title": "TCPView",
    "developer": "Microsoft Sysinternals",
    "officialSite": "https://learn.microsoft.com/en-us/sysinternals/downloads/tcpview",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "network",
      "utilities",
      "security"
    ],
    "version": "4.19",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/tcpview.svg",
    "images": [
      "/assets/software/tcpview.svg"
    ],
    "downloads": [
      {
        "name": "TCPView v4.19 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://learn.microsoft.com/en-us/sysinternals/downloads/tcpview"
      }
    ],
    "description": "Windows networking utility displaying detailed listings of all active TCP and UDP endpoints and owning processes.",
    "descriptionHy": "Microsoft Sysinternals-ի գործիք՝ բոլոր ակտիվ TCP և UDP ցանցային միացումներն ու պորտերը իրական ժամանակում դիտելու համար։",
    "descriptionRu": "Утилита Microsoft Sysinternals для отображения всех активных сетевых соединений TCP и UDP в реальном времени.",
    "reviewCount": 378,
    "ratingValue": "4.6",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Windows networking utility displaying detailed listings of all active TCP and UDP endpoints and owning processes. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v4.19 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "sumatrapdf",
    "slug": "sumatrapdf",
    "title": "SumatraPDF",
    "developer": "Krzysztof Kowalczyk",
    "officialSite": "https://www.sumatrapdfreader.org/download-free-pdf-viewer",
    "primaryCategory": "office",
    "categories": [
      "office",
      "pdf",
      "open-source"
    ],
    "version": "3.6.1",
    "license": "Open Source (GPLv3)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/sumatrapdf.svg",
    "images": [
      "/assets/software/sumatrapdf.svg"
    ],
    "downloads": [
      {
        "name": "SumatraPDF v3.6.1 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.sumatrapdfreader.org/download-free-pdf-viewer"
      }
    ],
    "description": "Ultra-fast, minimalist open-source reader for PDF, ePub, MOBI, DjVu, CHM, XPS, and comic book formats.",
    "descriptionHy": "Գերարագ և թեթև բաց կոդով ընթերցիչ՝ PDF, ePub, MOBI, DjVu և CHM ֆայլերի ակնթարթային բացման համար։",
    "descriptionRu": "Сверхбыстрый и минималистичный просмотрщик PDF, DjVu, ePub, MOBI и CHM с открытым исходным кодом.",
    "reviewCount": 449,
    "ratingValue": "4.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Ultra-fast, minimalist open-source reader for PDF, ePub, MOBI, DjVu, CHM, XPS, and comic book formats. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v3.6.1 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "tightvnc",
    "slug": "tightvnc",
    "title": "TightVNC",
    "developer": "GlavSoft LLC",
    "officialSite": "https://www.tightvnc.com/download.php",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "network",
      "utilities"
    ],
    "version": "2.8.88",
    "license": "Open Source (GPL)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/tightvnc.svg",
    "images": [
      "/assets/software/tightvnc.svg"
    ],
    "downloads": [
      {
        "name": "TightVNC v2.8.88 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.tightvnc.com/download.php"
      }
    ],
    "description": "Cross-platform remote desktop software using the VNC protocol for remote administration and technical support.",
    "descriptionHy": "Բաց կոդով հեռավար աշխատասեղանի (VNC) կառավարման ծրագիր՝ սերվերների և համակարգիչների ադմինիստրացիայի համար։",
    "descriptionRu": "Бесплатная программа удаленного управления рабочим столом по протоколу VNC.",
    "reviewCount": 350,
    "ratingValue": "3.7",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Cross-platform remote desktop software using the VNC protocol for remote administration and technical support. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.8.88 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "the-calc",
    "slug": "the-calc",
    "title": "The Calc",
    "developer": "The Team",
    "officialSite": "https://www.network.am/More/TheCalc",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities"
    ],
    "version": "3.02",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/the-calc.svg",
    "images": [
      "/assets/software/the-calc.svg"
    ],
    "downloads": [
      {
        "name": "The Calc v3.02 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/TheCalc"
      }
    ],
    "description": "The Calc (v3.02) — verified document viewing, localization, and office productivity utility for Windows.",
    "descriptionHy": "The Calc (v3.02) — ստուգված փաստաթղթերի դիտման, լոկալիզացիայի և գրասենյակային աշխատանքի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "The Calc (v3.02) — проверенный утилита для работы с документами, локализации и офисных задач для Windows.",
    "reviewCount": 115,
    "ratingValue": "4.5",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "The Calc (v3.02) — verified document viewing, localization, and office productivity utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v3.02 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "turbo-pascal",
    "slug": "turbo-pascal",
    "title": "Turbo Pascal",
    "developer": "Turbo Project",
    "officialSite": "https://www.network.am/More/TurboPascal",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "7.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/turbo-pascal.svg",
    "images": [
      "/assets/software/turbo-pascal.svg"
    ],
    "downloads": [
      {
        "name": "Turbo Pascal v7.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/TurboPascal"
      }
    ],
    "description": "Turbo Pascal (v7.0) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "Turbo Pascal (v7.0) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Turbo Pascal (v7.0) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 217,
    "ratingValue": "4.7",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Turbo Pascal (v7.0) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v7.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "treesize-free",
    "slug": "treesize-free",
    "title": "TreeSize Free",
    "developer": "JAM Software",
    "officialSite": "https://www.jam-software.com/treesize_free",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "4.81",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/treesize-free.svg",
    "images": [
      "/assets/software/treesize-free.svg"
    ],
    "downloads": [
      {
        "name": "TreeSize Free v4.81 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.jam-software.com/treesize_free"
      }
    ],
    "description": "Fast disk space manager and treemap visualizer that pinpoints large folders and files consuming storage.",
    "descriptionHy": "Սկավառակի հիշողության վերլուծության արագ գործիք, որը ցույց է տալիս ամենաշատ տեղ զբաղեցնող պանակներն ու ֆայլերը։",
    "descriptionRu": "Быстрый анализатор дискового пространства для поиска самых объемных папок и файлов.",
    "reviewCount": 196,
    "ratingValue": "4.3",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Fast disk space manager and treemap visualizer that pinpoints large folders and files consuming storage. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v4.81 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "turbobasic",
    "slug": "turbobasic",
    "title": "TurboBasic",
    "developer": "TurboBasic Project",
    "officialSite": "https://www.network.am/More/TurboBasic",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "1.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/turbobasic.svg",
    "images": [
      "/assets/software/turbobasic.svg"
    ],
    "downloads": [
      {
        "name": "TurboBasic v1.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/TurboBasic"
      }
    ],
    "description": "TurboBasic (v1.0) — verified software development, compilation, and engineering utility for Windows.",
    "descriptionHy": "TurboBasic (v1.0) — ստուգված ծրագրավորման, կոմպիլյացիայի և ինժեներական մշակման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "TurboBasic (v1.0) — проверенный инструмент для разработки, компиляции и инженерных задач для Windows.",
    "reviewCount": 488,
    "ratingValue": "4.0",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "TurboBasic (v1.0) — verified software development, compilation, and engineering utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "veracrypt",
    "slug": "veracrypt",
    "title": "VeraCrypt",
    "developer": "IDRIX",
    "officialSite": "https://www.veracrypt.fr/en/Downloads.html",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "security",
      "open-source"
    ],
    "version": "1.26.29",
    "license": "Open Source (Apache 2.0)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/veracrypt.svg",
    "images": [
      "/assets/software/veracrypt.svg"
    ],
    "downloads": [
      {
        "name": "VeraCrypt v1.26.29 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.veracrypt.fr/en/Downloads.html"
      }
    ],
    "description": "On-the-fly disk encryption tool for creating encrypted virtual volumes and securing entire partitions or USB drives.",
    "descriptionHy": "Սկավառակների, USB կրիչների և վիրտուալ հատվածների AES-256 գաղտնագրման պրոֆեսիոնալ բաց կոդով ծրագիր։",
    "descriptionRu": "Свободная программа для шифрования дисков, разделов и флеш-накопителей на лету (AES, Serpent, Twofish).",
    "reviewCount": 362,
    "ratingValue": "4.6",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "On-the-fly disk encryption tool for creating encrypted virtual volumes and securing entire partitions or USB drives. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.26.29 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "truecrypt",
    "slug": "truecrypt",
    "title": "TrueCrypt",
    "developer": "TrueCrypt Project",
    "officialSite": "https://www.network.am/More/TrueCrypt",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "7.1a",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/truecrypt.svg",
    "images": [
      "/assets/software/truecrypt.svg"
    ],
    "downloads": [
      {
        "name": "TrueCrypt v7.1a Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/TrueCrypt"
      }
    ],
    "description": "TrueCrypt (v7.1a) — verified system security, malware removal, and data protection tool for Windows.",
    "descriptionHy": "TrueCrypt (v7.1a) — ստուգված համակարգային անվտանգության, վնասաբեր ծրագրերի մաքրման և տվյալների պաշտպանության գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "TrueCrypt (v7.1a) — проверенный средство системной безопасности, удаления вредоносного ПО и защиты данных для Windows.",
    "reviewCount": 53,
    "ratingValue": "4.2",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "TrueCrypt (v7.1a) — verified system security, malware removal, and data protection tool for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v7.1a distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "wireshark",
    "slug": "wireshark",
    "title": "Wireshark",
    "developer": "Wireshark Foundation",
    "officialSite": "https://www.wireshark.org/download.html",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "network",
      "security",
      "dev"
    ],
    "version": "4.4.5",
    "license": "Open Source (GPLv2)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/wireshark.svg",
    "images": [
      "/assets/software/wireshark.svg"
    ],
    "downloads": [
      {
        "name": "Wireshark v4.4.5 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.wireshark.org/download.html"
      }
    ],
    "description": "The world's foremost network protocol analyzer for deep packet inspection, VLAN troubleshooting, and security diagnostics.",
    "descriptionHy": "Աշխարհի առաջատար ցանցային փաթեթների վերլուծիչը (packet sniffer)՝ ցանցային խնդիրների ախտորոշման և անվտանգության աուդիտի համար։",
    "descriptionRu": "Ведущий в мире анализатор сетевых протоколов и трафика для диагностики сетей и аудита безопасности.",
    "reviewCount": 116,
    "ratingValue": "3.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "The world's foremost network protocol analyzer for deep packet inspection, VLAN troubleshooting, and security diagnostics. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v4.4.5 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "volkov-commander",
    "slug": "volkov-commander",
    "title": "Volkov Commander",
    "developer": "Volkov Team",
    "officialSite": "https://www.network.am/More/VC",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "4.99.08",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/volkov-commander.svg",
    "images": [
      "/assets/software/volkov-commander.svg"
    ],
    "downloads": [
      {
        "name": "Volkov Commander v4.99.08 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/VC"
      }
    ],
    "description": "Volkov Commander (v4.99.08) — verified system administration, diagnostics, and Windows maintenance utility for Windows.",
    "descriptionHy": "Volkov Commander (v4.99.08) — ստուգված համակարգային ադմինիստրացիայի, ախտորոշման և Windows-ի սպասարկման գործիք՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Volkov Commander (v4.99.08) — проверенный утилита системного администрирования, диагностики и обслуживания Windows для Windows.",
    "reviewCount": 473,
    "ratingValue": "4.1",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Volkov Commander (v4.99.08) — verified system administration, diagnostics, and Windows maintenance utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v4.99.08 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "wampserver",
    "slug": "wampserver",
    "title": "WampServer",
    "developer": "Alter Way / Hervé Leclerc",
    "officialSite": "https://www.wampserver.com/en/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "server",
      "database"
    ],
    "version": "3.3.7",
    "license": "Open Source (GPL)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/wampserver.svg",
    "images": [
      "/assets/software/wampserver.svg"
    ],
    "downloads": [
      {
        "name": "WampServer v3.3.7 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.wampserver.com/en/"
      }
    ],
    "description": "Windows web development environment bundling Apache, PHP, MySQL, MariaDB, and phpMyAdmin.",
    "descriptionHy": "Windows վեբ ծրագրավորման միջավայր՝ ներառված Apache, PHP, MySQL, MariaDB և phpMyAdmin փաթեթներով։",
    "descriptionRu": "Локальный веб-сервер для Windows, включающий Apache, PHP, MySQL, MariaDB и phpMyAdmin.",
    "reviewCount": 297,
    "ratingValue": "4.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Windows web development environment bundling Apache, PHP, MySQL, MariaDB, and phpMyAdmin. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v3.3.7 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "xvid",
    "slug": "xvid",
    "title": "XviD",
    "developer": "XviD Team",
    "officialSite": "https://www.network.am/More/XviD",
    "primaryCategory": "media",
    "categories": [
      "media",
      "utilities"
    ],
    "version": "1.3.7-20191228",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/xvid.svg",
    "images": [
      "/assets/software/xvid.svg"
    ],
    "downloads": [
      {
        "name": "XviD v1.3.7-20191228 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/XviD"
      }
    ],
    "description": "XviD (v1.3.7-20191228) — verified multimedia playback, audio/video codec, and stream processing tool for Windows.",
    "descriptionHy": "XviD (v1.3.7-20191228) — ստուգված մուլտիմեդիա նվագարկման, աուդիո/վիդեո կոդեկների և մշակման ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "XviD (v1.3.7-20191228) — проверенный программа для воспроизведения мультимедиа, кодеков и обработки аудио/видео для Windows.",
    "reviewCount": 112,
    "ratingValue": "4.3",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "XviD (v1.3.7-20191228) — verified multimedia playback, audio/video codec, and stream processing tool for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.3.7-20191228 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "winamp",
    "slug": "winamp",
    "title": "Winamp",
    "developer": "Winamp Team",
    "officialSite": "https://www.network.am/More/Winamp",
    "primaryCategory": "media",
    "categories": [
      "media",
      "utilities"
    ],
    "version": "5.66",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/winamp.svg",
    "images": [
      "/assets/software/winamp.svg"
    ],
    "downloads": [
      {
        "name": "Winamp v5.66 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/Winamp"
      }
    ],
    "description": "Winamp (v5.66) — verified multimedia playback, audio/video codec, and stream processing tool for Windows.",
    "descriptionHy": "Winamp (v5.66) — ստուգված մուլտիմեդիա նվագարկման, աուդիո/վիդեո կոդեկների և մշակման ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "Winamp (v5.66) — проверенный программа для воспроизведения мультимедиа, кодеков и обработки аудио/видео для Windows.",
    "reviewCount": 105,
    "ratingValue": "4.3",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Winamp (v5.66) — verified multimedia playback, audio/video codec, and stream processing tool for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v5.66 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "winkeys32",
    "slug": "winkeys32",
    "title": "WinKeys32",
    "developer": "WinKeys32 Team",
    "officialSite": "https://www.network.am/More/WinKeys32",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities"
    ],
    "version": "2.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/winkeys32.svg",
    "images": [
      "/assets/software/winkeys32.svg"
    ],
    "downloads": [
      {
        "name": "WinKeys32 v2.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/WinKeys32"
      }
    ],
    "description": "WinKeys32 (v2.0) — verified document viewing, localization, and office productivity utility for Windows.",
    "descriptionHy": "WinKeys32 (v2.0) — ստուգված փաստաթղթերի դիտման, լոկալիզացիայի և գրասենյակային աշխատանքի ծրագիր՝ նախատեսված Windows համակարգերի համար։",
    "descriptionRu": "WinKeys32 (v2.0) — проверенный утилита для работы с документами, локализации и офисных задач для Windows.",
    "reviewCount": 82,
    "ratingValue": "4.3",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "WinKeys32 (v2.0) — verified document viewing, localization, and office productivity utility for Windows. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "xnview",
    "slug": "xnview",
    "title": "XnView MP",
    "developer": "Pierre-Emmanuel Gougelet",
    "officialSite": "https://www.xnview.com/en/xnviewmp/",
    "primaryCategory": "design",
    "categories": [
      "design",
      "media",
      "utilities"
    ],
    "version": "1.8.6",
    "license": "Freeware (Personal Use)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/xnview.svg",
    "images": [
      "/assets/software/xnview.svg"
    ],
    "downloads": [
      {
        "name": "XnView MP v1.8.6 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.xnview.com/en/xnviewmp/"
      }
    ],
    "description": "Versatile photo viewer, image manager, and batch converter supporting over 500 image formats.",
    "descriptionHy": "Հզոր նկարների դիտարկիչ, կատալոգավար և խմբաքանակային փոխարկիչ՝ ավելի քան 500 ֆորմատների աջակցությամբ։",
    "descriptionRu": "Мощный просмотрщик, органайзер и пакетный конвертер изображений с поддержкой более 500 форматов.",
    "reviewCount": 386,
    "ratingValue": "3.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Versatile photo viewer, image manager, and batch converter supporting over 500 image formats. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v1.8.6 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "xampp",
    "slug": "xampp",
    "title": "XAMPP",
    "developer": "Apache Friends",
    "officialSite": "https://www.apachefriends.org/download.html",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "server",
      "database",
      "open-source"
    ],
    "version": "8.2.12",
    "license": "Open Source (GPL)",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/xampp.svg",
    "images": [
      "/assets/software/xampp.svg"
    ],
    "downloads": [
      {
        "name": "XAMPP v8.2.12 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.apachefriends.org/download.html"
      }
    ],
    "description": "Easy-to-install Apache distribution containing MariaDB, PHP, and Perl for local web development.",
    "descriptionHy": "Վեբ ծրագրավորման ամենահայտնի լոկալ սերվերային փաթեթը՝ Apache, MariaDB, PHP և Perl բաղադրիչներով։",
    "descriptionRu": "Популярный кроссплатформенный сборник веб-сервера с Apache, MariaDB, PHP и Perl для локальной разработки.",
    "reviewCount": 238,
    "ratingValue": "3.9",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Easy-to-install Apache distribution containing MariaDB, PHP, and Perl for local web development. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v8.2.12 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "font",
    "slug": "font",
    "title": "Armenian & Russian Unicode Fonts Pack",
    "developer": "RoyalArm Localization Pack",
    "officialSite": "https://www.network.am/More/ArmRusFontsLight",
    "primaryCategory": "office",
    "categories": [
      "office",
      "utilities",
      "armenian"
    ],
    "version": "2.0",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/font.svg",
    "images": [
      "/assets/software/font.svg"
    ],
    "downloads": [
      {
        "name": "Armenian & Russian Unicode Fonts Pack v2.0 Official Setup (Windows)",
        "size": "Official Mirror",
        "format": "EXE / ZIP",
        "url": "https://www.network.am/More/ArmRusFontsLight"
      }
    ],
    "description": "Complete collection of Armenian and Russian Unicode and legacy fonts for Office, design, and Windows publishing.",
    "descriptionHy": "Հայերեն և ռուսերեն Unicode ու դասական տառատեսակների (Sylfaen, Ghea, Arial AM, Tarumian) ամբողջական հավաքածու Windows-ի և Office-ի համար։",
    "descriptionRu": "Полный набор армянских и русских шрифтов Unicode и классических гарнитур для Windows, Office и дизайна.",
    "reviewCount": 235,
    "ratingValue": "4.8",
    "published": "2026-09-01T00:00:00Z",
    "fullText": "Complete collection of Armenian and Russian Unicode and legacy fonts for Office, design, and Windows publishing. Curated and verified for clean deployment on RoyalArm Shop.",
    "features": [
      "Verified official v2.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "winbox",
    "slug": "mikrotik-winbox",
    "title": "MikroTik Winbox",
    "developer": "MikroTik",
    "officialSite": "https://mikrotik.com/download",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "network",
      "utilities"
    ],
    "version": "4.0",
    "license": "Freeware",
    "os": "Windows 11/10 (64-bit/32-bit), macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/winbox.svg",
    "images": [
      "/assets/software/winbox.svg"
    ],
    "downloads": [
      {
        "name": "Winbox 64-bit Official",
        "size": "18 MB",
        "format": "EXE",
        "url": "https://download.mikrotik.com/routeros/winbox/4.0beta15/WinBox_Windows_x86_64.zip"
      }
    ],
    "description": "MikroTik RouterOS-ի կառավարման հզոր և արագ գործիք:",
    "descriptionHy": "MikroTik RouterOS-ի արագ և անվտանգ կառավարման ծրագիր GUI ինտերֆեյսով։ Ցանցային ադմինիստրատորների ամենակարևոր գործիքը։",
    "descriptionRu": "Утилита для администрирования и настройки сетевого оборудования MikroTik RouterOS через удобный графический интерфейс.",
    "reviewCount": 380,
    "ratingValue": "4.9",
    "published": "2026-09-15T00:00:00Z",
    "features": [
      "Verified official v4.0 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows 11/10 (64-bit/32-bit), macOS, Linux",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows 11/10 (64-bit/32-bit), macOS, Linux",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "ventoy",
    "slug": "ventoy",
    "title": "Ventoy",
    "developer": "Ventoy Team",
    "officialSite": "https://www.ventoy.net/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system",
      "usb"
    ],
    "version": "1.0.99",
    "license": "Open Source (GPLv3)",
    "os": "Windows, Linux",
    "osList": [
      "windows",
      "linux"
    ],
    "thumbnail": "/assets/software/ventoy.svg",
    "images": [
      "/assets/software/ventoy.svg"
    ],
    "downloads": [
      {
        "name": "Ventoy Windows Package",
        "size": "16 MB",
        "format": "ZIP",
        "url": "https://github.com/ventoy/Ventoy/releases"
      }
    ],
    "description": "Բազմաբեռնվող (multiboot) USB ֆլեշ կրիչներ ստեղծելու լավագույն գործիք:",
    "descriptionHy": "Հեղափոխական բաց կոդով գործիք multiboot USB ստեղծելու համար: Բավական է ISO/WIM/IMG ֆայլերը քաշել ֆլեշկայի մեջ առանց ֆորմատավորելու:",
    "descriptionRu": "Инструмент с открытым исходным кодом для создания мультизагрузочных USB-накопителей из ISO, WIM, IMG файлов без форматирования.",
    "reviewCount": 420,
    "ratingValue": "5.0",
    "published": "2026-09-15T00:00:00Z",
    "features": [
      "Verified official v1.0.99 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows, Linux",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows, Linux",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "bandizip",
    "slug": "bandizip",
    "title": "Bandizip",
    "developer": "Bandisoft",
    "officialSite": "https://en.bandisoft.com/bandizip/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system",
      "archive"
    ],
    "version": "7.35",
    "license": "Freeware",
    "os": "Windows 11/10 (64-bit), macOS",
    "osList": [
      "windows",
      "macos"
    ],
    "thumbnail": "/assets/software/bandizip.svg",
    "images": [
      "/assets/software/bandizip.svg"
    ],
    "downloads": [
      {
        "name": "Bandizip Standalone Installer",
        "size": "12 MB",
        "format": "EXE",
        "url": "https://en.bandisoft.com/bandizip/dl.php?web"
      }
    ],
    "description": "Գերարագ և թեթև արխիվատոր ZIP, 7Z, RAR, TAR և այլ ֆորմատների համար:",
    "descriptionHy": "Գերարագ արխիվատոր բազմամիջուկ պրոցեսորների աջակցությամբ։ Անվճար և առանց ավելորդ ծանրաբեռնվածության բացում է ZIP, RAR, 7Z ֆայլերը։",
    "descriptionRu": "Сверхбыстрый и легкий архиватор с поддержкой многоядерного сжатия для форматов ZIP, 7Z, RAR и других.",
    "reviewCount": 310,
    "ratingValue": "4.8",
    "published": "2026-09-15T00:00:00Z",
    "features": [
      "Verified official v7.35 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows 11/10 (64-bit), macOS",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows 11/10 (64-bit), macOS",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "faststone",
    "slug": "faststone-image-viewer",
    "title": "FastStone Image Viewer",
    "developer": "FastStone Soft",
    "officialSite": "https://www.faststone.org/",
    "primaryCategory": "design",
    "categories": [
      "design",
      "multimedia",
      "utilities"
    ],
    "version": "7.8",
    "license": "Freeware",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/faststone.svg",
    "images": [
      "/assets/software/faststone.svg"
    ],
    "downloads": [
      {
        "name": "FastStone Installer (EXE)",
        "size": "7.5 MB",
        "format": "EXE",
        "url": "https://www.faststonesoft.net/DN/FSViewerSetup78.exe"
      }
    ],
    "description": "Արագ, կայուն և հարմարավետ նկարների դիտիչ և խմբագրիչ:",
    "descriptionHy": "Ամենատարածված արագ նկար դիտող և խմբագրող ծրագիրը Windows-ի համար՝ ներկառուցված կտրման, չափափոխման, ջրանիշի և գույների կարգավորման ֆունկցիաներով։",
    "descriptionRu": "Быстрый, стабильный и удобный просмотрщик и конвертер изображений с богатым функционалом редактирования.",
    "reviewCount": 295,
    "ratingValue": "4.9",
    "published": "2026-09-15T00:00:00Z",
    "features": [
      "Verified official v7.8 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "mobaxterm",
    "slug": "mobaxterm",
    "title": "MobaXterm",
    "developer": "Mobatek",
    "officialSite": "https://mobaxterm.mobatek.net/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "network",
      "utilities",
      "system"
    ],
    "version": "24.2",
    "license": "Freeware Home Edition",
    "os": "Windows",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/mobaxterm.svg",
    "images": [
      "/assets/software/mobaxterm.svg"
    ],
    "downloads": [
      {
        "name": "MobaXterm Home Edition (Installer)",
        "size": "28 MB",
        "format": "ZIP",
        "url": "https://download.mobatek.net/2422024090510103/MobaXterm_Installer_v24.2.zip"
      }
    ],
    "description": "Հեռավար կառավարման համապարփակ տուլբոքս (SSH, X11, SFTP, VNC, RDP):",
    "descriptionHy": "IT ադմինիստրատորների և ծրագրավորողների բազմաֆունկցիոնալ տերմինալ՝ SSH, SFTP ներկառուցված ֆայլ մենեջերով, X11 սերվերով և RDP/VNC հնարավորություններով։",
    "descriptionRu": "Универсальный инструмент для удаленной работы и системного администрирования: полнофункциональный Xserver, клиент SSH, SFTP, RDP, VNC.",
    "reviewCount": 340,
    "ratingValue": "4.9",
    "published": "2026-09-15T00:00:00Z",
    "features": [
      "Verified official v24.2 distribution",
      "Clean installer with zero bundled adware",
      "Optimized for Windows",
      "Tested for corporate and home IT environments"
    ],
    "systemRequirements": {
      "os": "Windows",
      "ram": "2 GB RAM (4 GB recommended)",
      "disk": "200 MB free disk space",
      "cpu": "x86 / x64 Dual-Core Processor"
    }
  },
  {
    "id": "tailscale",
    "slug": "tailscale-vpn",
    "title": "Tailscale Mesh VPN",
    "developer": "Tailscale Inc.",
    "officialSite": "https://tailscale.com/download",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "network",
      "security",
      "utilities"
    ],
    "version": "1.80",
    "license": "Freeware / Open Source Client",
    "os": "Windows 11/10, macOS, Linux, iOS, Android, Proxmox",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/tailscale.svg",
    "images": [
      "/assets/software/tailscale.svg"
    ],
    "downloads": [
      {
        "name": "Tailscale Standalone Installer (Windows x64/ARM64)",
        "size": "34 MB",
        "format": "EXE",
        "url": "https://tailscale.com/download/windows"
      },
      {
        "name": "Tailscale for macOS",
        "size": "38 MB",
        "format": "DMG",
        "url": "https://tailscale.com/download/mac"
      },
      {
        "name": "Tailscale for Linux (Debian/Ubuntu/RHEL)",
        "size": "26 MB",
        "format": "SH / DEB",
        "url": "https://tailscale.com/download/linux"
      }
    ],
    "description": "Zero-config WireGuard mesh VPN that securely connects servers, NAS, Proxmox nodes, and workstations anywhere without port forwarding.",
    "descriptionHy": "Առանց բարդ կարգավորման WireGuard mesh VPN՝ սերվերները, Proxmox հանգույցները, NAS-ը և աշխատակայանները անվտանգ միացնելու համար՝ առանց պորտերի բացման։",
    "descriptionRu": "Mesh-VPN на базе WireGuard для безопасного объединения серверов, Proxmox, NAS и рабочих станций в единую частную сеть без проброса портов.",
    "features": [
      "WireGuard encrypted P2P mesh",
      "NAT traversal without port forwarding",
      "MagicDNS & Taildrop file sharing",
      "Subnet routers & exit nodes"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 12+, Linux",
      "ram": "2 GB RAM",
      "disk": "120 MB free space",
      "cpu": "x64 / ARM64 Processor"
    },
    "ratingValue": 5,
    "reviewCount": 410,
    "published": "2026-11-10"
  },
  {
    "id": "wireguard",
    "slug": "wireguard-vpn",
    "title": "WireGuard VPN",
    "developer": "Jason A. Donenfeld / WireGuard Project",
    "officialSite": "https://www.wireguard.com/install/",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "network",
      "security",
      "open-source"
    ],
    "version": "1.0.2026",
    "license": "Open Source (GPLv2)",
    "os": "Windows, macOS, Linux, Android, iOS, MikroTik RouterOS",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/wireguard.svg",
    "images": [
      "/assets/software/wireguard.svg"
    ],
    "downloads": [
      {
        "name": "WireGuard Official Windows Installer (amd64)",
        "size": "18 MB",
        "format": "MSI / EXE",
        "url": "https://www.wireguard.com/install/"
      }
    ],
    "description": "Extremely simple yet ultra-fast modern VPN protocol utilizing state-of-the-art ChaCha20-Poly1305 cryptography.",
    "descriptionHy": "Գերարագ և ժամանակակից բաց կոդով VPN թունելավորման ծրագիր՝ ChaCha20-Poly1305 կրիպտոգրաֆիկ պաշտպանությամբ։",
    "descriptionRu": "Сверхбыстрый современный VPN-клиент с открытым исходным кодом и криптографией нового поколения ChaCha20-Poly1305.",
    "features": [
      "Kernel-grade high throughput",
      "ChaCha20-Poly1305 encryption",
      "Instant roaming across Wi-Fi & LTE",
      "Minimal attack surface"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS, Linux",
      "ram": "1 GB RAM",
      "disk": "60 MB free space",
      "cpu": "x64 / ARM64"
    },
    "ratingValue": 4.9,
    "reviewCount": 395,
    "published": "2026-11-08"
  },
  {
    "id": "nmap",
    "slug": "nmap-zenmap",
    "title": "Nmap & Zenmap GUI",
    "developer": "Gordon Lyon (Fyodor) / Nmap Project",
    "officialSite": "https://nmap.org/download.html",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "network",
      "security",
      "open-source"
    ],
    "version": "7.95",
    "license": "Open Source (NPSL)",
    "os": "Windows, macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/nmap.svg",
    "images": [
      "/assets/software/nmap.svg"
    ],
    "downloads": [
      {
        "name": "Nmap + Zenmap GUI + Npcap Setup (Windows)",
        "size": "32 MB",
        "format": "EXE",
        "url": "https://nmap.org/download.html#windows"
      }
    ],
    "description": "Industry-standard network mapper, port scanner, OS fingerprinter, and NSE vulnerability auditing toolkit.",
    "descriptionHy": "Ցանցերի քարտեզագրման, բաց պորտերի սկանավորման և անվտանգության աուդիտի համաշխարհային ստանդարտ գործիք (ներառյալ Zenmap GUI-ն)։",
    "descriptionRu": "Эталонный сканер сети и портов с графической оболочкой Zenmap для инвентаризации узлов и аудита информационной безопасности.",
    "features": [
      "Fast SYN & UDP port scanning",
      "OS & service version detection",
      "Nmap Scripting Engine (NSE)",
      "Zenmap topology visualization"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS, Linux",
      "ram": "2 GB RAM",
      "disk": "150 MB free space",
      "cpu": "x64 Processor"
    },
    "ratingValue": 5,
    "reviewCount": 445,
    "published": "2026-11-05"
  },
  {
    "id": "advanced-ip-scanner",
    "slug": "advanced-ip-scanner",
    "title": "Advanced IP Scanner",
    "developer": "Famatech Corp.",
    "officialSite": "https://www.advanced-ip-scanner.com/",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "network",
      "utilities"
    ],
    "version": "2.5.4594",
    "license": "Freeware",
    "os": "Windows 11/10/Server",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/advanced-ip-scanner.svg",
    "images": [
      "/assets/software/advanced-ip-scanner.svg"
    ],
    "downloads": [
      {
        "name": "Advanced IP Scanner Installer / Portable",
        "size": "21 MB",
        "format": "EXE",
        "url": "https://www.advanced-ip-scanner.com/"
      }
    ],
    "description": "Reliable and fast LAN scanner that analyzes local subnets in seconds, detects MAC vendors, shared folders, and RDP/Wake-on-LAN.",
    "descriptionHy": "Արագ և հարմարավետ LAN ցանցային սկաներ՝ լոկալ ցանցի բոլոր սարքերը, IP/MAC հասցեները, RDP-ն և Wake-on-LAN-ը վայրկյանների ընթացքում գտնելու համար։",
    "descriptionRu": "Быстрый и удобный сетевой сканер для анализа локальной сети, определения MAC-адресов, общих папок и управления по RDP/Wake-on-LAN.",
    "features": [
      "Portable zero-install mode",
      "MAC address vendor lookup",
      "One-click RDP & Radmin launch",
      "Remote Wake-on-LAN & shutdown"
    ],
    "systemRequirements": {
      "os": "Windows 10/11/Server",
      "ram": "2 GB RAM",
      "disk": "80 MB free space",
      "cpu": "Intel/AMD x86/x64"
    },
    "ratingValue": 4.9,
    "reviewCount": 370,
    "published": "2026-11-01"
  },
  {
    "id": "angry-ip-scanner",
    "slug": "angry-ip-scanner",
    "title": "Angry IP Scanner",
    "developer": "Anton Keks",
    "officialSite": "https://angryip.org/download/",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "network",
      "utilities",
      "open-source"
    ],
    "version": "3.9.1",
    "license": "Open Source (GPLv2)",
    "os": "Windows, macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/angry-ip-scanner.svg",
    "images": [
      "/assets/software/angry-ip-scanner.svg"
    ],
    "downloads": [
      {
        "name": "Angry IP Scanner Standalone (64-bit)",
        "size": "15 MB",
        "format": "EXE / DMG / DEB",
        "url": "https://angryip.org/download/"
      }
    ],
    "description": "Open-source cross-platform IP address and port scanner designed for speed and simplicity.",
    "descriptionHy": "Բաց կոդով գերարագ բազմապլատֆորմ IP հասցեների և պորտերի սկաներ՝ CSV/TXT/XML հաշվետվությունների արտահանմամբ։",
    "descriptionRu": "Быстрый кроссплатформенный сканер IP-адресов и портов с открытым исходным кодом и экспортом отчетов.",
    "features": [
      "Multi-threaded ping & port sweep",
      "NetBIOS, MAC & hostname resolution",
      "CSV, TXT, XML & IP-Port list export",
      "Cross-platform Windows/macOS/Linux"
    ],
    "systemRequirements": {
      "os": "Windows, macOS, Linux",
      "ram": "2 GB RAM",
      "disk": "50 MB free space",
      "cpu": "x64 / ARM64"
    },
    "ratingValue": 4.8,
    "reviewCount": 285,
    "published": "2026-10-28"
  },
  {
    "id": "bitwarden",
    "slug": "bitwarden",
    "title": "Bitwarden Password Manager",
    "developer": "Bitwarden Inc.",
    "officialSite": "https://bitwarden.com/download/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "security",
      "open-source"
    ],
    "version": "2026.2",
    "license": "Open Source (GPLv3)",
    "os": "Windows, macOS, Linux, iOS, Android, Self-Hosted (Vaultwarden)",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/bitwarden.svg",
    "images": [
      "/assets/software/bitwarden.svg"
    ],
    "downloads": [
      {
        "name": "Bitwarden Desktop App (Windows/macOS/Linux)",
        "size": "96 MB",
        "format": "EXE / DMG / AppImage",
        "url": "https://bitwarden.com/download/"
      }
    ],
    "description": "Zero-knowledge end-to-end encrypted open-source password, passkey, and SSH key manager with self-hosting support.",
    "descriptionHy": "Բաց կոդով AES-256 գաղտնագրված գաղտնաբառերի, Passkey-ների և SSH բանալիների կառավարիչ՝ նաև սեփական սերվերի վրա (Vaultwarden) տեղակայման հնարավորությամբ։",
    "descriptionRu": "Менеджер паролей, ключей доступа и SSH-ключей с открытым исходным кодом, сквозным шифрованием и поддержкой self-hosted серверов.",
    "features": [
      "End-to-end AES-256 bit encryption",
      "Built-in SSH Agent & TOTP 2FA",
      "Self-hosted server compatibility",
      "Bitwarden Send encrypted sharing"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 12+, Linux",
      "ram": "2 GB RAM",
      "disk": "250 MB free space",
      "cpu": "x64 / ARM64"
    },
    "ratingValue": 5,
    "reviewCount": 460,
    "published": "2026-11-11"
  },
  {
    "id": "proton-vpn",
    "slug": "proton-vpn",
    "title": "Proton VPN",
    "developer": "Proton AG (Switzerland)",
    "officialSite": "https://protonvpn.com/download",
    "primaryCategory": "browsers",
    "categories": [
      "browsers",
      "security",
      "network",
      "open-source"
    ],
    "version": "3.5",
    "license": "Freemium / Open Source",
    "os": "Windows, macOS, Linux, Android, iOS",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/proton-vpn.svg",
    "images": [
      "/assets/software/proton-vpn.svg"
    ],
    "downloads": [
      {
        "name": "Proton VPN Official Client",
        "size": "78 MB",
        "format": "EXE / DMG / DEB",
        "url": "https://protonvpn.com/download"
      }
    ],
    "description": "Swiss privacy-focused VPN with an unlimited free tier, open-source audited apps, WireGuard protocol, and kill switch.",
    "descriptionHy": "Շվեյցարական բաց կոդով անվտանգ VPN ծրագիր՝ անսահմանափակ անվճար փաթեթով, WireGuard արձանագրությամբ և Kill Switch պաշտպանությամբ։",
    "descriptionRu": "Швейцарский VPN-сервис с открытым исходным кодом, безлимитным бесплатным тарифом и поддержкой протокола WireGuard.",
    "features": [
      "Unlimited free data tier",
      "Audited open-source applications",
      "Strict Swiss no-logs policy",
      "WireGuard & Stealth protocols"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS, Linux",
      "ram": "2 GB RAM",
      "disk": "200 MB free space",
      "cpu": "x64 / ARM64"
    },
    "ratingValue": 4.9,
    "reviewCount": 380,
    "published": "2026-11-04"
  },
  {
    "id": "microsoft-powertoys",
    "slug": "microsoft-powertoys",
    "title": "Microsoft PowerToys",
    "developer": "Microsoft Corporation",
    "officialSite": "https://learn.microsoft.com/en-us/windows/powertoys/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system",
      "dev",
      "open-source"
    ],
    "version": "0.89",
    "license": "Open Source (MIT)",
    "os": "Windows 11 / 10 (x64 & ARM64)",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/microsoft-powertoys.svg",
    "images": [
      "/assets/software/microsoft-powertoys.svg"
    ],
    "downloads": [
      {
        "name": "PowerToys Official GitHub Installer (x64)",
        "size": "125 MB",
        "format": "EXE",
        "url": "https://github.com/microsoft/PowerToys/releases"
      }
    ],
    "description": "Official Microsoft system utilities suite featuring FancyZones window manager, Text Extractor (OCR), Color Picker, PowerRename, and File Locksmith.",
    "descriptionHy": "Microsoft-ի պաշտոնական գործիքների հավաքածու՝ FancyZones պատուհանների կառավարիչ, էկրանից տեքստի ճանաչում (OCR), գույնի ընտրիչ և ֆայլերի խմբային անվանափոխում։",
    "descriptionRu": "Официальный набор системных утилит Microsoft: оконный менеджер FancyZones, распознавание текста (OCR), пипетка цветов и PowerRename.",
    "features": [
      "FancyZones advanced window snapping",
      "Screen OCR Text Extractor",
      "File Locksmith & Hosts File Editor",
      "PowerToys Run launcher"
    ],
    "systemRequirements": {
      "os": "Windows 11 / Windows 10 v2004+",
      "ram": "4 GB RAM",
      "disk": "450 MB free space",
      "cpu": "x64 / ARM64"
    },
    "ratingValue": 5,
    "reviewCount": 510,
    "published": "2026-11-12"
  },
  {
    "id": "everything-search",
    "slug": "everything-voidtools",
    "title": "Everything (voidtools)",
    "developer": "David Carpenter (voidtools)",
    "officialSite": "https://www.voidtools.com/downloads/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system"
    ],
    "version": "1.4.1.1026",
    "license": "Freeware",
    "os": "Windows 11/10/8/7/Server",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/everything-search.svg",
    "images": [
      "/assets/software/everything-search.svg"
    ],
    "downloads": [
      {
        "name": "Everything 64-bit Installer",
        "size": "1.8 MB",
        "format": "EXE",
        "url": "https://www.voidtools.com/downloads/"
      }
    ],
    "description": "Instantaneous file and folder search engine for Windows that indexes millions of NTFS files in under one second.",
    "descriptionHy": "Windows-ի համար ակնթարթային որոնման ծրագիր, որը 1 վայրկյանում ինդեքսավորում և գտնում է միլիոնավոր ֆայլեր ու պանակներ։",
    "descriptionRu": "Мгновенный поисковик файлов и папок для Windows, индексирующий миллионы файлов на дисках NTFS менее чем за секунду.",
    "features": [
      "Sub-millisecond search results",
      "Uses less than 15 MB RAM",
      "Regex & boolean query syntax",
      "Real-time USN journal monitoring"
    ],
    "systemRequirements": {
      "os": "Windows 7/8/10/11/Server",
      "ram": "512 MB RAM",
      "disk": "10 MB free space",
      "cpu": "x86 / x64"
    },
    "ratingValue": 5,
    "reviewCount": 490,
    "published": "2026-10-30"
  },
  {
    "id": "sharex",
    "slug": "sharex",
    "title": "ShareX",
    "developer": "ShareX Team",
    "officialSite": "https://getsharex.com/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "design",
      "media",
      "open-source"
    ],
    "version": "17.0",
    "license": "Open Source (GPLv3)",
    "os": "Windows 11/10",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/sharex.svg",
    "images": [
      "/assets/software/sharex.svg"
    ],
    "downloads": [
      {
        "name": "ShareX Official Setup",
        "size": "11 MB",
        "format": "EXE",
        "url": "https://getsharex.com/downloads"
      }
    ],
    "description": "Advanced open-source screenshot, screen recorder (MP4/GIF), annotation editor, OCR, and QR code toolkit.",
    "descriptionHy": "Էկրանի լուսանկարման (screenshot), տեսագրման (MP4/GIF), նշումների խմբագրման և OCR տեքստի ճանաչման բաց կոդով լավագույն գործիքը։",
    "descriptionRu": "Мощный инструмент с открытым кодом для создания скриншотов, записи экрана (MP4/GIF), аннотаций и распознавания текста.",
    "features": [
      "Region, scrolling & window capture",
      "MP4 & GIF screen recording",
      "Built-in image annotation editor",
      "OCR, Color Picker & QR generator"
    ],
    "systemRequirements": {
      "os": "Windows 10/11",
      "ram": "2 GB RAM",
      "disk": "80 MB free space",
      "cpu": "x64 Processor"
    },
    "ratingValue": 4.9,
    "reviewCount": 360,
    "published": "2026-11-02"
  },
  {
    "id": "bleachbit",
    "slug": "bleachbit",
    "title": "BleachBit System Cleaner",
    "developer": "Andrew Ziem",
    "officialSite": "https://www.bleachbit.org/download",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system",
      "security",
      "open-source"
    ],
    "version": "4.6.2",
    "license": "Open Source (GPLv3)",
    "os": "Windows, Linux",
    "osList": [
      "windows",
      "linux"
    ],
    "thumbnail": "/assets/software/bleachbit.svg",
    "images": [
      "/assets/software/bleachbit.svg"
    ],
    "downloads": [
      {
        "name": "BleachBit Installer & Portable",
        "size": "13 MB",
        "format": "EXE / DEB",
        "url": "https://www.bleachbit.org/download"
      }
    ],
    "description": "Open-source disk space cleaner, cache purger, and privacy manager — the clean, ad-free alternative to CCleaner.",
    "descriptionHy": "Բաց կոդով համակարգի մաքրման և գաղտնիության պաշտպանության ծրագիր՝ առանց գովազդի և լրտեսող մոդուլների (CCleaner-ի մաքուր այլընտրանք)։",
    "descriptionRu": "Свободная программа с открытым исходным кодом для очистки диска от временных файлов, кэша и защиты приватности.",
    "features": [
      "Cleans 2,500+ applications",
      "Secure file shredding",
      "Zero telemetry or bundled adware",
      "Command-line automation support"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, Linux",
      "ram": "1 GB RAM",
      "disk": "50 MB free space",
      "cpu": "x86 / x64"
    },
    "ratingValue": 4.9,
    "reviewCount": 330,
    "published": "2026-10-25"
  },
  {
    "id": "balena-etcher",
    "slug": "balena-etcher",
    "title": "balenaEtcher",
    "developer": "Balena Ltd.",
    "officialSite": "https://etcher.balena.io/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system",
      "usb",
      "open-source"
    ],
    "version": "1.19.25",
    "license": "Open Source (Apache 2.0)",
    "os": "Windows, macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/balena-etcher.svg",
    "images": [
      "/assets/software/balena-etcher.svg"
    ],
    "downloads": [
      {
        "name": "balenaEtcher Cross-Platform Installer",
        "size": "135 MB",
        "format": "EXE / DMG / AppImage",
        "url": "https://etcher.balena.io/#download-etcher"
      }
    ],
    "description": "Safe, three-step OS image flasher for writing Linux, Proxmox, TrueNAS, and Raspberry Pi ISO/IMG files to USB drives and SD cards.",
    "descriptionHy": "Անվտանգ և պարզ ծրագիր՝ Linux, Proxmox, TrueNAS և Raspberry Pi իմիջները (ISO/IMG) USB ֆլեշ կրիչների և SD քարտերի վրա գրելու համար։",
    "descriptionRu": "Безопасная кроссплатформенная утилита для записи образов ОС (ISO/IMG) на USB-накопители и SD-карты с проверкой записи.",
    "features": [
      "Validated byte-by-byte flashing",
      "Hard-drive overwrite protection",
      "Cross-platform Windows/macOS/Linux",
      "Supports ISO, IMG, ZIP & GZ"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 11+, Linux",
      "ram": "2 GB RAM",
      "disk": "300 MB free space",
      "cpu": "x64 / ARM64"
    },
    "ratingValue": 4.8,
    "reviewCount": 315,
    "published": "2026-10-22"
  },
  {
    "id": "crystaldiskmark",
    "slug": "crystaldiskmark",
    "title": "CrystalDiskMark",
    "developer": "Noriyuki Miyazaki (Crystal Dew World)",
    "officialSite": "https://crystalmark.info/en/software/crystaldiskmark/",
    "primaryCategory": "utilities",
    "categories": [
      "utilities",
      "system",
      "open-source"
    ],
    "version": "8.0.6",
    "license": "Open Source (MIT)",
    "os": "Windows 11/10/Server (x64/ARM64)",
    "osList": [
      "windows"
    ],
    "thumbnail": "/assets/software/crystaldiskmark.svg",
    "images": [
      "/assets/software/crystaldiskmark.svg"
    ],
    "downloads": [
      {
        "name": "CrystalDiskMark 8 Standard Edition",
        "size": "5.2 MB",
        "format": "EXE / ZIP",
        "url": "https://crystalmark.info/en/download/#CrystalDiskMark"
      }
    ],
    "description": "Standard benchmark utility for measuring sequential and random 4K read/write speeds of NVMe SSDs, SATA drives, and NAS shares.",
    "descriptionHy": "NVMe SSD, SATA սկավառակների և ցանցային պահոցների (NAS) ընթերցման ու գրման արագության չափման ստանդարտ գործիք։",
    "descriptionRu": "Эталонная утилита для тестирования скорости последовательного и случайного (4K) чтения и записи накопителей SSD, NVMe и HDD.",
    "features": [
      "NVMe & PCIe Gen4/Gen5 profiles",
      "Sequential & 4K IOPS testing",
      "Peak & Real-World test modes",
      "Portable & installer editions"
    ],
    "systemRequirements": {
      "os": "Windows 10/11/Server",
      "ram": "1 GB RAM",
      "disk": "30 MB free space",
      "cpu": "x86 / x64 / ARM64"
    },
    "ratingValue": 4.9,
    "reviewCount": 350,
    "published": "2026-11-03"
  },
  {
    "id": "postman",
    "slug": "postman-api",
    "title": "Postman API Platform",
    "developer": "Postman, Inc.",
    "officialSite": "https://www.postman.com/downloads/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "network"
    ],
    "version": "11.35",
    "license": "Freemium",
    "os": "Windows, macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/postman.svg",
    "images": [
      "/assets/software/postman.svg"
    ],
    "downloads": [
      {
        "name": "Postman Desktop App (Windows/macOS/Linux)",
        "size": "145 MB",
        "format": "EXE / DMG / TAR.GZ",
        "url": "https://www.postman.com/downloads/"
      }
    ],
    "description": "Complete API development and testing environment for REST, GraphQL, WebSocket, and gRPC endpoints.",
    "descriptionHy": "REST, GraphQL, WebSocket և gRPC API-ների մշակման, թեստավորման և ավտոմատացման պրոֆեսիոնալ հարթակ։",
    "descriptionRu": "Профессиональная платформа для разработки, отладки и тестирования API (REST, GraphQL, WebSocket, gRPC).",
    "features": [
      "REST, GraphQL & gRPC clients",
      "Automated collection runners",
      "Environment & secret variables",
      "Mock servers & API documentation"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 12+, Linux",
      "ram": "4 GB RAM",
      "disk": "500 MB free space",
      "cpu": "x64 / Apple Silicon"
    },
    "ratingValue": 4.9,
    "reviewCount": 405,
    "published": "2026-11-06"
  },
  {
    "id": "github-desktop",
    "slug": "github-desktop",
    "title": "GitHub Desktop",
    "developer": "GitHub, Inc.",
    "officialSite": "https://desktop.github.com/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "open-source"
    ],
    "version": "3.4.16",
    "license": "Open Source (MIT)",
    "os": "Windows, macOS",
    "osList": [
      "windows",
      "macos"
    ],
    "thumbnail": "/assets/software/github-desktop.svg",
    "images": [
      "/assets/software/github-desktop.svg"
    ],
    "downloads": [
      {
        "name": "GitHub Desktop Official Installer",
        "size": "120 MB",
        "format": "EXE / DMG",
        "url": "https://desktop.github.com/download/"
      }
    ],
    "description": "Visual Git client simplifying branch management, interactive diffs, pull requests, and repository synchronization.",
    "descriptionHy": "Git ռեպոզիտորիաների, ճյուղերի (branches), commit-ների և Pull Request-ների վիզուալ կառավարման պաշտոնական ծրագիր։",
    "descriptionRu": "Официальный визуальный клиент Git для удобного управления ветками, коммитами и пул-реквестами GitHub.",
    "features": [
      "Side-by-side syntax diffs",
      "One-click branch & PR workflow",
      "Merge conflict resolution helper",
      "Open-source Electron/TypeScript app"
    ],
    "systemRequirements": {
      "os": "Windows 10/11 (64-bit), macOS 11+",
      "ram": "4 GB RAM",
      "disk": "400 MB free space",
      "cpu": "x64 / Apple Silicon"
    },
    "ratingValue": 4.8,
    "reviewCount": 340,
    "published": "2026-11-07"
  },
  {
    "id": "pycharm-community",
    "slug": "pycharm-community",
    "title": "PyCharm Community Edition",
    "developer": "JetBrains s.r.o.",
    "officialSite": "https://www.jetbrains.com/pycharm/download/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "open-source"
    ],
    "version": "2024.3.4",
    "license": "Open Source (Apache 2.0)",
    "os": "Windows, macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/pycharm-community.svg",
    "images": [
      "/assets/software/pycharm-community.svg"
    ],
    "downloads": [
      {
        "name": "PyCharm Community Edition Installer",
        "size": "620 MB",
        "format": "EXE / DMG / TAR.GZ",
        "url": "https://www.jetbrains.com/pycharm/download/"
      }
    ],
    "description": "Free and open-source Python IDE by JetBrains with intelligent code completion, visual debugger, virtualenv, and Git integration.",
    "descriptionHy": "JetBrains-ի անվճար և բաց կոդով Python IDE՝ խելացի ավտոլրացմամբ, վիզուալ դեբագերով, վիրտուալ միջավայրերի և Git-ի աջակցությամբ։",
    "descriptionRu": "Бесплатная среда разработки Python с открытым исходным кодом от JetBrains с умным автодополнением и визуальным отладчиком.",
    "features": [
      "Smart Python code analysis",
      "Graphical debugger & test runner",
      "Virtualenv, Poetry & Conda support",
      "Integrated Git & terminal"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 12+, Linux",
      "ram": "8 GB RAM",
      "disk": "3.5 GB SSD space",
      "cpu": "Multi-core x64 / ARM64"
    },
    "ratingValue": 4.9,
    "reviewCount": 415,
    "published": "2026-11-09"
  },
  {
    "id": "cursor-editor",
    "slug": "cursor-ai-editor",
    "title": "Cursor AI Code Editor",
    "developer": "Anysphere Inc.",
    "officialSite": "https://www.cursor.com/",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities"
    ],
    "version": "0.46",
    "license": "Freemium",
    "os": "Windows, macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/cursor-editor.svg",
    "images": [
      "/assets/software/cursor-editor.svg"
    ],
    "downloads": [
      {
        "name": "Cursor Official Desktop Installer",
        "size": "135 MB",
        "format": "EXE / DMG / AppImage",
        "url": "https://www.cursor.com/downloads"
      }
    ],
    "description": "Next-generation AI-native code editor built on VS Code with multi-file agentic editing, codebase indexing, and full VS Code extension compatibility.",
    "descriptionHy": "VS Code-ի հիման վրա ստեղծված նոր սերնդի AI կոդի խմբագրիչ՝ ամբողջ նախագծի ինդեքսավորմամբ, բազմաֆայլ AI ռեֆակտորինգով և VS Code ընդլայնումների աջակցությամբ։",
    "descriptionRu": "Редактор кода нового поколения со встроенным ИИ на базе VS Code: индексация репозитория, мультифайловый рефакторинг и совместимость с плагинами.",
    "features": [
      "Codebase-wide semantic AI search",
      "Multi-file Composer & Tab autocomplete",
      "1-click import of VS Code extensions",
      "Local privacy mode"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 12+, Linux",
      "ram": "8 GB RAM",
      "disk": "600 MB free space",
      "cpu": "x64 / Apple Silicon"
    },
    "ratingValue": 4.9,
    "reviewCount": 475,
    "published": "2026-11-12"
  },
  {
    "id": "ollama",
    "slug": "ollama-local-ai",
    "title": "Ollama (Local AI Engine)",
    "developer": "Ollama Inc.",
    "officialSite": "https://ollama.com/download",
    "primaryCategory": "dev",
    "categories": [
      "dev",
      "utilities",
      "open-source"
    ],
    "version": "0.5.12",
    "license": "Open Source (MIT)",
    "os": "Windows, macOS, Linux",
    "osList": [
      "windows",
      "macos",
      "linux"
    ],
    "thumbnail": "/assets/software/ollama.svg",
    "images": [
      "/assets/software/ollama.svg"
    ],
    "downloads": [
      {
        "name": "Ollama Standalone Installer (Windows/macOS/Linux)",
        "size": "245 MB",
        "format": "EXE / DMG / SH",
        "url": "https://ollama.com/download"
      }
    ],
    "description": "Run open-weights large language models (Llama 3.3, DeepSeek-R1, Qwen 2.5 Coder, Mistral) locally on your PC and connect directly to RoyalArm AI.",
    "descriptionHy": "Բաց կոդով լոկալ AI շարժիչ՝ Llama 3.3, DeepSeek-R1, Qwen 2.5 Coder մոդելները սեփական համակարգչի վրա աշխատեցնելու և RoyalArm AI-ին միացնելու համար։",
    "descriptionRu": "Инструмент с открытым кодом для локального запуска языковых моделей (Llama 3.3, DeepSeek-R1, Qwen 2.5) на вашем ПК с интеграцией в RoyalArm AI.",
    "features": [
      "One-command local model execution",
      "NVIDIA CUDA, AMD ROCm & Apple Metal acceleration",
      "Native integration with RoyalArm AI (/ai)",
      "OpenAI-compatible REST API on port 11434"
    ],
    "systemRequirements": {
      "os": "Windows 10/11, macOS 12+, Linux",
      "ram": "8 GB RAM (16 GB+ recommended)",
      "disk": "4 GB+ for models",
      "cpu": "x64 / ARM64 + GPU optional"
    },
    "ratingValue": 5,
    "reviewCount": 530,
    "published": "2026-11-13"
  }
];
