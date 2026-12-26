export type ControlLang = "hy" | "en" | "ru";

export interface NavItemDef {
  id: string;
  group: string;
  label: Record<ControlLang, string>;
}

export const SIDEBAR_GROUPS: ReadonlyArray<{
  id: string;
  title: Record<ControlLang, string>;
  items: readonly NavItemDef[];
}> = [
  {
    id: "overview",
    title: { hy: "ԸՆԴՀԱՆՈՒՐ", en: "OVERVIEW", ru: "ОБЗОР" },
    items: [
      { id: "dashboard", group: "overview", label: { hy: "Վահանակ", en: "Dashboard", ru: "Панель" } },
      { id: "analytics", group: "overview", label: { hy: "Գլոբալ անալիտիկա", en: "Global Analytics", ru: "Глобальная аналитика" } },
      { id: "health", group: "overview", label: { hy: "Համակարգի վիճակ", en: "System Health", ru: "Состояние системы" } },
      { id: "activity", group: "overview", label: { hy: "Live ակտիվություն", en: "Live Activity", ru: "Активность Live" } },
    ],
  },
  {
    id: "applications",
    title: { hy: "ՀԱՎԵԼՎԱԾՆԵՐ", en: "APPLICATIONS", ru: "ПРИЛОЖЕНИЯ" },
    items: [
      { id: "apps-all", group: "applications", label: { hy: "Բոլոր հավելվածները", en: "All Applications", ru: "Все приложения" } },
      { id: "apps-manage", group: "applications", label: { hy: "Հավելվածի կառավարում", en: "Application Management", ru: "Управление приложением" } },
      { id: "domains", group: "applications", label: { hy: "Դոմեյններ և DNS", en: "Domains & DNS", ru: "Домены и DNS" } },
      { id: "deployments", group: "applications", label: { hy: "Deployments", en: "Deployments", ru: "Деплои" } },
      { id: "api-mgmt", group: "applications", label: { hy: "API կառավարում", en: "API Management", ru: "Управление API" } },
      { id: "maintenance", group: "applications", label: { hy: "Սպասարկման ռեժիմ", en: "Maintenance Mode", ru: "Режим обслуживания" } },
    ],
  },
  {
    id: "users",
    title: { hy: "ՕԳՏԱՏԵՐԵՐ", en: "USERS", ru: "ПОЛЬЗОВАТЕЛИ" },
    items: [
      { id: "users-all", group: "users", label: { hy: "Բոլոր օգտատերերը", en: "All Users", ru: "Все пользователи" } },
      { id: "sessions", group: "users", label: { hy: "Ակտիվ սեսիաներ", en: "Active Sessions", ru: "Активные сессии" } },
      { id: "roles", group: "users", label: { hy: "Դերեր և իրավունքներ", en: "Roles & Permissions", ru: "Роли и права" } },
      { id: "blocked-users", group: "users", label: { hy: "Արգելափակվածներ", en: "Blocked Users", ru: "Заблокированные" } },
      { id: "reg-analytics", group: "users", label: { hy: "Գրանցումների անալիտիկա", en: "Registration Analytics", ru: "Аналитика регистраций" } },
    ],
  },
  {
    id: "infrastructure",
    title: { hy: "ԵՆԹԱԿԱՌՈՒՑՎԱԾՔ", en: "INFRASTRUCTURE", ru: "ИНФРАСТРУКТУРА" },
    items: [
      { id: "servers", group: "infrastructure", label: { hy: "Սերվերներ", en: "Servers", ru: "Серверы" } },
      { id: "databases", group: "infrastructure", label: { hy: "Տվյալների բազաներ", en: "Databases", ru: "Базы данных" } },
      { id: "storage", group: "infrastructure", label: { hy: "Պահեստավորում", en: "Storage", ru: "Хранилище" } },
      { id: "redis-cache", group: "infrastructure", label: { hy: "Redis և Cache", en: "Redis & Cache", ru: "Redis и кэш" } },
      { id: "jobs", group: "infrastructure", label: { hy: "Ֆոնային առաջադրանքներ", en: "Background Jobs", ru: "Фоновые задачи" } },
      { id: "network", group: "infrastructure", label: { hy: "Ցանցի մոնիթորինգ", en: "Network Monitoring", ru: "Мониторинг сети" } },
    ],
  },
  {
    id: "security",
    title: { hy: "ԱՆՎՏԱՆԳՈՒԹՅՈՒՆ", en: "SECURITY", ru: "БЕЗОПАСНОСТЬ" },
    items: [
      { id: "sec-dashboard", group: "security", label: { hy: "Անվտանգության վահանակ", en: "Security Dashboard", ru: "Панель безопасности" } },
      { id: "sec-auth", group: "security", label: { hy: "Նույնականացում", en: "Authentication", ru: "Аутентификация" } },
      { id: "firewall", group: "security", label: { hy: "Firewall իրադարձ.", en: "Firewall Events", ru: "События Firewall" } },
      { id: "rate-limits", group: "security", label: { hy: "Rate Limits", en: "Rate Limits", ru: "Лимиты запросов" } },
      { id: "suspicious", group: "security", label: { hy: "Կասկածելի ակտիվ.", en: "Suspicious Activity", ru: "Подозрит. активность" } },
      { id: "audit-logs", group: "security", label: { hy: "Audit Logs", en: "Audit Logs", ru: "Журнал аудита" } },
      { id: "api-keys", group: "security", label: { hy: "API բանալիներ", en: "API Keys", ru: "API-ключи" } },
      { id: "access-control", group: "security", label: { hy: "Մուտքի կառավարում", en: "Access Control", ru: "Контроль доступа" } },
    ],
  },
  {
    id: "communication",
    title: { hy: "ՀԱՂՈՐԴԱԿՑՈՒԹՅՈՒՆ", en: "COMMUNICATION", ru: "КОММУНИКАЦИИ" },
    items: [
      { id: "push", group: "communication", label: { hy: "Push ծանուցումներ", en: "Push Notifications", ru: "Push-уведомления" } },
      { id: "email", group: "communication", label: { hy: "Email ծանուցումներ", en: "Email Notifications", ru: "Email-уведомления" } },
      { id: "requests", group: "communication", label: { hy: "Օգտատերերի հայտեր", en: "User Requests", ru: "Заявки клиентов" } },
      { id: "tickets", group: "communication", label: { hy: "Մասնագետների դիմումներ", en: "Support Tickets", ru: "Заявки специалистов" } },
      { id: "announcements", group: "communication", label: { hy: "Հայտարարություններ", en: "Announcements", ru: "Объявления" } },
    ],
  },
  {
    id: "content",
    title: { hy: "ԲՈՎԱՆԴԱԿՈՒԹՅՈՒՆ", en: "CONTENT", ru: "КОНТЕНТ" },
    items: [
      { id: "content-search", group: "content", label: { hy: "Որոնման կառավարում", en: "Search Management", ru: "Управление поиском" } },
      { id: "content-ai", group: "content", label: { hy: "AI կառավարում", en: "AI Management", ru: "Управление AI" } },
      { id: "content-kino", group: "content", label: { hy: "KinoArm կառավարում", en: "KinoArm Management", ru: "Управление KinoArm" } },
      { id: "content-film", group: "content", label: { hy: "Film կառավարում", en: "Film Management", ru: "Управление Film" } },
      { id: "content-haylingo", group: "content", label: { hy: "HayLingo կառավարում", en: "HayLingo Management", ru: "Управление HayLingo" } },
      { id: "content-gen", group: "content", label: { hy: "GEN կառավարում", en: "GEN Management", ru: "Управление GEN" } },
      { id: "content-shop", group: "content", label: { hy: "Ծրագրերի կատալոգ", en: "Software Catalog", ru: "Каталог программ" } },
    ],
  },
  {
    id: "system",
    title: { hy: "ՀԱՄԱԿԱՐԳ", en: "SYSTEM", ru: "СИСТЕМА" },
    items: [
      { id: "github", group: "system", label: { hy: "GitHub ինտեգրացիա", en: "GitHub Integration", ru: "Интеграция GitHub" } },
      { id: "backups", group: "system", label: { hy: "Backups և վերականգնում", en: "Backups & Recovery", ru: "Резервные копии" } },
      { id: "sys-logs", group: "system", label: { hy: "Համակարգի լոգեր", en: "System Logs", ru: "Системные логи" } },
      { id: "sys-settings", group: "system", label: { hy: "Համակարգի կարգավորում.", en: "System Settings", ru: "Системные настройки" } },
      { id: "updates", group: "system", label: { hy: "Թարմացումներ", en: "Updates", ru: "Обновления" } },
      { id: "admin-settings", group: "system", label: { hy: "Ադմինի կարգավորումներ", en: "Administrator Settings", ru: "Настройки админа" } },
    ],
  },
];

export const ALL_NAV_ITEMS: readonly NavItemDef[] = SIDEBAR_GROUPS.flatMap((g) => g.items);

export const UI_TEXT: Record<
  ControlLang,
  {
    brandSub: string;
    searchPlaceholder: string;
    refresh: string;
    probeAll: string;
    probing: string;
    fullscreen: string;
    exitFullscreen: string;
    logout: string;
    unavailable: string;
    notConnected: string;
    online: string;
    degraded: string;
    offline: string;
    save: string;
    cancel: string;
    confirm: string;
    delete: string;
    open: string;
    manage: string;
    step1Pill: string;
    step2Pill: string;
    loginTitle: string;
    loginSub: string;
    usernameLabel: string;
    passwordLabel: string;
    continueBtn: string;
    totpTitle: string;
    totpSub: string;
    totpConfirmBtn: string;
    backToLogin: string;
    installApp: string;
    liveConnected: string;
    liveIdle: string;
    range24h: string;
    range7d: string;
    range30d: string;
    rangeCustom: string;
    exportJson: string;
    exportCsv: string;
  }
> = {
  hy: {
    brandSub: "Կենտրոնական կառավարում",
    searchPlaceholder: "Որոնել բաժին, հավելված կամ գործողություն… (Ctrl+K)",
    refresh: "Թարմացնել",
    probeAll: "Ստուգել բոլորը",
    probing: "Ստուգվում է…",
    fullscreen: "Մոնիթորինգ",
    exitFullscreen: "Դուրս գալ",
    logout: "Դուրս",
    unavailable: "Անհասանելի է",
    notConnected: "Միացված չէ",
    online: "Online",
    degraded: "Դանդաղ / խնդիր",
    offline: "Offline",
    save: "Պահպանել",
    cancel: "Չեղարկել",
    confirm: "Հաստատել",
    delete: "Ջնջել",
    open: "Բացել",
    manage: "Կառավարել",
    step1Pill: "Քայլ 1 / 2 · Նույնականացում",
    step2Pill: "Քայլ 2 / 2 · Երկքայլ պաշտպանություն",
    loginTitle: "RoyalArm Control",
    loginSub: "Մուտքագրեք ադմինիստրատորի մուտքանունն ու գաղտնաբառը։",
    usernameLabel: "Մուտքանուն (Login)",
    passwordLabel: "Գաղտնաբառ",
    continueBtn: "Շարունակել",
    totpTitle: "Մուտքագրեք 2FA կոդը",
    totpSub: "Մուտքագրեք Authenticator հավելվածի ընթացիկ 6-նիշանոց կոդը։",
    totpConfirmBtn: "Հաստատել մուտքը",
    backToLogin: "← Վերադառնալ",
    installApp: "Տեղադրել App",
    liveConnected: "SSE Live",
    liveIdle: "Սպասում",
    range24h: "24 ժամ",
    range7d: "7 օր",
    range30d: "30 օր",
    rangeCustom: "Ընտրովի",
    exportJson: "JSON",
    exportCsv: "CSV",
  },
  en: {
    brandSub: "Control Plane",
    searchPlaceholder: "Search sections, apps, or commands… (Ctrl+K)",
    refresh: "Refresh",
    probeAll: "Probe All",
    probing: "Probing…",
    fullscreen: "Monitor Mode",
    exitFullscreen: "Exit",
    logout: "Sign out",
    unavailable: "Unavailable",
    notConnected: "Not Connected",
    online: "Online",
    degraded: "Degraded",
    offline: "Offline",
    save: "Save",
    cancel: "Cancel",
    confirm: "Confirm",
    delete: "Delete",
    open: "Open",
    manage: "Manage",
    step1Pill: "Step 1 / 2 · Credentials",
    step2Pill: "Step 2 / 2 · Two-Factor Auth",
    loginTitle: "RoyalArm Control",
    loginSub: "Sign in with your administrator credentials.",
    usernameLabel: "Username (Login)",
    passwordLabel: "Password",
    continueBtn: "Continue",
    totpTitle: "Enter 2FA Code",
    totpSub: "Enter the current 6-digit code from your authenticator app.",
    totpConfirmBtn: "Verify & Sign In",
    backToLogin: "← Back to login",
    installApp: "Install App",
    liveConnected: "SSE Live",
    liveIdle: "Idle",
    range24h: "24h",
    range7d: "7d",
    range30d: "30d",
    rangeCustom: "Custom",
    exportJson: "JSON",
    exportCsv: "CSV",
  },
  ru: {
    brandSub: "Центр управления",
    searchPlaceholder: "Поиск разделов, приложений или команд… (Ctrl+K)",
    refresh: "Обновить",
    probeAll: "Проверить все",
    probing: "Проверка…",
    fullscreen: "Мониторинг",
    exitFullscreen: "Выход",
    logout: "Выйти",
    unavailable: "Недоступно",
    notConnected: "Не подключено",
    online: "Online",
    degraded: "Проблемы",
    offline: "Offline",
    save: "Сохранить",
    cancel: "Отмена",
    confirm: "Подтвердить",
    delete: "Удалить",
    open: "Открыть",
    manage: "Управлять",
    step1Pill: "Шаг 1 / 2 · Авторизация",
    step2Pill: "Шаг 2 / 2 · Двухфакторная защита",
    loginTitle: "RoyalArm Control",
    loginSub: "Войдите с учётными данными администратора.",
    usernameLabel: "Логин (Username)",
    passwordLabel: "Пароль",
    continueBtn: "Продолжить",
    totpTitle: "Введите код 2FA",
    totpSub: "Введите текущий 6-значный код из приложения-аутентификатора.",
    totpConfirmBtn: "Подтвердить вход",
    backToLogin: "← Назад ко входу",
    installApp: "Установить App",
    liveConnected: "SSE Live",
    liveIdle: "Ожидание",
    range24h: "24ч",
    range7d: "7д",
    range30d: "30д",
    rangeCustom: "Период",
    exportJson: "JSON",
    exportCsv: "CSV",
  },
};
