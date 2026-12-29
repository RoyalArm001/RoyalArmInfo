(() => {
  "use strict";
  const initialMode = document.documentElement.dataset.view || "login";

  // Accept outstanding legacy links as well, then remove the token from history.
  if (initialMode === "reset" && typeof URLSearchParams === "function") {
    try {
      const tok = new URLSearchParams(location.hash.slice(1)).get("token") || new URLSearchParams(location.search).get("token");
      const el = document.getElementById("reset-token");
      if (tok && el) {
        el.value = tok;
        history.replaceState(null, "", location.pathname);
      }
    } catch {}
  }

  // HY / EN / RU interface translations
  const I18N = {
    hy: { coverTitle: "Տոհմածառ", coverSub: "Սերունդ առ սերունդ հավաքեք ձեր ընտանիքի պատմությունը։", navRegister: "Գրանցում", registerAction: "Գրանցվել", navLogin: "Մուտք", regTitle: "Ստեղծեք ձեր հաշիվը", fullName: "Անուն և ազգանուն", username: "Օգտանուն", usernameTip: "3–32 նիշ՝ լատինատառ, թվեր կամ . _ -", email: "Էլ․ փոստ", password: "Գաղտնաբառ", repeatPass: "Կրկնել գաղտնաբառը", regBtn: "Գրանցվել", haveAccount: "Արդեն հաշիվ ունե՞ք։", loginTitle: "Մուտք գործեք", identifier: "Օգտանուն կամ էլ․ փոստ", loginBtn: "Մուտք գործել", forgotLink: "Մոռացե՞լ եք գաղտնաբառը", forgotTitle: "Գաղտնաբառի վերականգնում", forgotBtn: "Ուղարկել հղումը", backLogin: "← Վերադառնալ մուտք", resetTitle: "Սահմանել նոր գաղտնաբառ", newPass: "Նոր գաղտնաբառ", resetBtn: "Թարմացնել գաղտնաբառը", accept: "Կարդացել և ընդունում եմ", policy: "օգտագործման կանոններն ու գաղտնիության ծանուցումը", territory: "GEN-ը հասանելի է միայն Հայաստանից։", lawful: "Ընտանիքի անդամների տվյալները մուտքագրեք և փոխանցեք միայն օրինական հիմքով։", details: "Մանրամասներ" },
    en: { coverTitle: "Family Tree", coverSub: "Preserve your family history generation by generation.", navRegister: "Register", registerAction: "Register", navLogin: "Sign In", regTitle: "Create your account", fullName: "Full name", username: "Username", usernameTip: "3–32 chars: letters, digits, or . _ -", email: "Email", password: "Password", repeatPass: "Confirm password", regBtn: "Create Account", haveAccount: "Already have an account?", loginTitle: "Sign in", identifier: "Username or email", loginBtn: "Sign In", forgotLink: "Forgot password?", forgotTitle: "Reset password", forgotBtn: "Send reset link", backLogin: "← Back to sign in", resetTitle: "Set new password", newPass: "New password", resetBtn: "Update password", accept: "I have read and accept the", policy: "terms and privacy notice (Armenian)", territory: "GEN is available only from Armenia.", lawful: "Only enter and share relatives’ information with a lawful basis.", details: "Details" },
    ru: { coverTitle: "Родословная", coverSub: "Сохраняйте историю вашей семьи из поколения в поколение.", navRegister: "Регистрация", registerAction: "Регистрация", navLogin: "Вход", regTitle: "Создайте аккаунт", fullName: "Имя и фамилия", username: "Логин", usernameTip: "3–32 символа: латиница, цифры или . _ -", email: "Эл. почта", password: "Пароль", repeatPass: "Повторите пароль", regBtn: "Зарегистрироваться", haveAccount: "Уже есть аккаунт?", loginTitle: "Вход в систему", identifier: "Логин или эл. почта", loginBtn: "Войти", forgotLink: "Забыли пароль?", forgotTitle: "Восстановление пароля", forgotBtn: "Отправить ссылку", backLogin: "← Назад ко входу", resetTitle: "Новый пароль", newPass: "Новый пароль", resetBtn: "Обновить пароль", accept: "Я прочитал(а) и принимаю", policy: "правила и уведомление о конфиденциальности (на армянском)", territory: "GEN доступен только из Армении.", lawful: "Вносите и передавайте данные родственников только на законных основаниях.", details: "Подробнее" },
  };

  if (typeof document.querySelectorAll === "function") {
    const applyLang = (lang) => {
      const dict = I18N[lang] || I18N.hy;
      document.documentElement.lang = lang;
      try { localStorage.setItem("ft_lang_v1", lang); } catch {}
      document.querySelectorAll("[data-i18n]").forEach((el) => {
        const k = el.getAttribute("data-i18n");
        if (k && dict[k]) el.textContent = dict[k];
      });
      document.querySelectorAll("[data-lang]").forEach((b) => {
        b.classList.toggle("is-active", b.getAttribute("data-lang") === lang);
      });
    };
    document.querySelectorAll("[data-lang]").forEach((btn) => {
      btn.addEventListener("click", () => applyLang(btn.getAttribute("data-lang") || "hy"));
    });
    try {
      const saved = localStorage.getItem("ft_lang_v1");
      if (saved && I18N[saved]) applyLang(saved);
    } catch {}
  }

  // Registration popup modal controls
  const regModal = document.getElementById("register-modal");
  function setRegisterModal(open) {
    if (!regModal?.classList) return;
    regModal.classList.toggle("is-open", open);
    regModal.setAttribute?.("aria-hidden", String(!open));
    document.documentElement.dataset.view = open ? "register" : "login";
    if (open) {
      document.getElementById("fullName")?.focus?.({ preventScroll: true });
    } else {
      document.getElementById("identifier")?.focus?.({ preventScroll: true });
    }
  }

  const openRegBtn = document.getElementById("open-register-btn");
  openRegBtn?.addEventListener?.("click", (event) => {
    event.preventDefault();
    setRegisterModal(true);
  });
  document.getElementById("close-register-btn")?.addEventListener?.("click", () => setRegisterModal(false));
  document.getElementById("back-to-login-link")?.addEventListener?.("click", (event) => {
    event.preventDefault();
    setRegisterModal(false);
  });
  regModal?.addEventListener?.("click", (event) => {
    if (event.target === regModal) setRegisterModal(false);
  });
  document.addEventListener?.("keydown", (event) => {
    if (event.key === "Escape" && regModal?.classList?.contains("is-open")) {
      setRegisterModal(false);
    }
  });
  if (initialMode === "register" && regModal) {
    setRegisterModal(true);
  }

  async function saveBrowserCredential(id, name, password) {
    if (!id || !password) return;
    if (typeof window === "undefined" || typeof window.PasswordCredential !== "function") return;
    if (!window.navigator?.credentials?.store) return;
    try {
      const cred = new window.PasswordCredential({
        id: String(id),
        name: String(name || id),
        password: String(password),
      });
      await window.navigator.credentials.store(cred);
    } catch {}
  }

  function wireForm(mode) {
    const form = document.getElementById(mode + "-form");
    if (!form) return;
    const submit = form.querySelector(".submit");
    const notice = (mode === "register" && document.getElementById("register-notice")) || document.getElementById("notice");

    const reveal = form.querySelector(".reveal");
    if (reveal) {
      reveal.addEventListener("click", () => {
        const field = form.elements.password;
        const visible = field.type === "password";
        field.type = visible ? "text" : "password";
        reveal.setAttribute("aria-pressed", String(visible));
        reveal.setAttribute("aria-label", visible ? "Թաքցնել գաղտնաբառը" : "Ցույց տալ գաղտնաբառը");
      });
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      notice.textContent = "";
      notice.className = "form-notice";
      const values = new FormData(form);
      const get = (name) => String(values.get(name) || "").trim();

      if (mode === "forgot") {
        const identifier = get("identifier");
        if (!identifier) { notice.textContent = "Մուտքագրեք օգտանունը կամ էլ․ փոստը։"; return; }
        submit.disabled = true;
        try {
          const res = await window.FTUsers.forgotPassword(identifier);
          notice.className = "form-notice ok";
          notice.textContent = res.message || "Հարցումն ընդունվեց։";
        } catch (err) {
          notice.textContent = err.message || "Հարցումը ձախողվեց։";
        } finally {
          submit.disabled = false;
        }
        return;
      }

      if (mode === "reset") {
        const token = get("token");
        const password = String(values.get("password") || "");
        if (!token || Array.from(password).length < 15) {
          notice.textContent = "Մուտքագրեք վավեր կոդ և գաղտնաբառ (առնվազն 15 նիշ)։";
          return;
        }
        submit.disabled = true;
        try {
          const res = await window.FTUsers.resetPassword(token, password);
          notice.className = "form-notice ok";
          notice.textContent = res.message || "Գաղտնաբառը թարմացվեց։";
          setTimeout(() => location.replace("/login"), 900);
        } catch (err) {
          notice.textContent = err.message || "Չհաջողվեց թարմացնել գաղտնաբառը։";
        } finally {
          submit.disabled = false;
        }
        return;
      }

      const password = values.get("password");
      if (mode === "register") {
        const fullName = get("fullName");
        const username = get("username");
        const email = get("email");
        if (!fullName) {
          notice.textContent = "Լրացրեք անունն ու ազգանունը։";
          document.getElementById("fullName")?.focus?.();
          return;
        }
        if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username)) {
          notice.textContent = "Օգտանունը պետք է լինի 3–32 լատինատառ, թիվ կամ . _ -։";
          document.getElementById("username")?.focus?.();
          return;
        }
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          notice.textContent = "Մուտքագրեք վավեր էլ․ փոստ։";
          document.getElementById("email")?.focus?.();
          return;
        }
        if (Array.from(String(password || "")).length < 15) {
          notice.textContent = "Գաղտնաբառը պետք է լինի առնվազն 15 նիշ։";
          document.getElementById("new-password")?.focus?.();
          return;
        }
        if (password !== document.getElementById("repeat").value) {
          notice.textContent = "Գաղտնաբառերը չեն համընկնում։";
          document.getElementById("repeat").focus();
          return;
        }
        if (!get("policyVersion")) {
          notice.textContent = "Ծանոթացեք կանոններին և հաստատեք ընդունումը։";
          return;
        }
      } else {
        if (!get("identifier") || !password) {
          notice.textContent = "Լրացրեք օգտանունը (կամ էլ․ փոստը) և գաղտնաբառը։";
          return;
        }
      }

      submit.disabled = true;
      form.setAttribute("aria-busy", "true");
      try {
        const response = mode === "register"
          ? await window.FTUsers.register({ username: get("username"), fullName: get("fullName"), email: get("email"), password, policyVersion: get("policyVersion") })
          : await window.FTUsers.authenticate(get("identifier"), password);
        const session = await window.FTUsers.me();
        if (!response.user?.id || session.user?.id !== response.user.id) {
          notice.textContent = "Մուտքը չհաստատվեց։ Ստուգեք՝ թույլատրվա՞ծ են cookie-ները, ապա փորձեք մուտք գործել։";
          return;
        }
        await saveBrowserCredential(
          mode === "register" ? get("username") : get("identifier"),
          mode === "register" ? get("fullName") : (response.user.fullName || get("identifier")),
          password,
        );
        form.reset();
        try { localStorage.setItem("gen-auth-change", String(Date.now())); } catch {}
        location.replace("/");
      } catch (error) {
        notice.textContent = error.status === 503
          ? "Հաշիվների ծառայությունը հասանելի չէ։ Սերվերում ստուգեք տվյալների բազայի կապը։"
          : error.status ? error.message : "Կապը սերվերի հետ ընդհատվեց։ Փորձեք կրկին։";
      } finally {
        submit.disabled = false;
        form.removeAttribute("aria-busy");
      }
    });
  }

  // Always wire the active mode first (keeps minimal test mocks working) and any other present forms.
  const modes = Array.from(new Set([initialMode, "login", "register", "forgot", "reset"]));
  for (const m of modes) wireForm(m);
})();
