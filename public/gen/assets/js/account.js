(() => {
  "use strict";
  const mode = document.documentElement.dataset.view;
  const form = document.getElementById(mode + "-form");
  if (!form) return;
  const submit = form.querySelector(".submit");
  const notice = document.getElementById("notice");
  const navLink = document.querySelector('[data-mode="' + mode + '"]');
  navLink?.setAttribute?.("aria-current", "page");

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

  // Accept outstanding legacy links as well, then remove the token from history.
  if (mode === "reset" && typeof URLSearchParams === "function") {
    try {
      const tok = new URLSearchParams(location.hash.slice(1)).get("token") || new URLSearchParams(location.search).get("token");
      const el = document.getElementById("reset-token");
      if (tok && el) {
        el.value = tok;
        history.replaceState(null, "", location.pathname);
      }
    } catch {}
  }

  // Optional HY / EN / RU interface translations
  const I18N = {
    hy: { coverTitle: "Տոհմածառ", coverSub: "Սերունդ առ սերունդ հավաքեք ձեր ընտանիքի պատմությունը։", navRegister: "Գրանցում", navLogin: "Մուտք", regTitle: "Ստեղծեք ձեր հաշիվը", fullName: "Անուն և ազգանուն", username: "Օգտանուն", usernameTip: "3–32 նիշ՝ լատինատառ, թվեր կամ . _ -", email: "Էլ․ փոստ", password: "Գաղտնաբառ", repeatPass: "Կրկնել գաղտնաբառը", regBtn: "Գրանցվել", haveAccount: "Արդեն հաշիվ ունե՞ք։", loginTitle: "Մուտք գործեք", identifier: "Օգտանուն կամ էլ․ փոստ", loginBtn: "Մուտք գործել", forgotLink: "Մոռացե՞լ եք գաղտնաբառը", forgotTitle: "Գաղտնաբառի վերականգնում", forgotBtn: "Ուղարկել հղումը", backLogin: "← Վերադառնալ մուտք", resetTitle: "Սահմանել նոր գաղտնաբառ", newPass: "Նոր գաղտնաբառ", resetBtn: "Թարմացնել գաղտնաբառը" },
    en: { coverTitle: "Family Tree", coverSub: "Preserve your family history generation by generation.", navRegister: "Register", navLogin: "Sign In", regTitle: "Create your account", fullName: "Full name", username: "Username", usernameTip: "3–32 chars: letters, digits, or . _ -", email: "Email", password: "Password", repeatPass: "Confirm password", regBtn: "Create Account", haveAccount: "Already have an account?", loginTitle: "Sign in", identifier: "Username or email", loginBtn: "Sign In", forgotLink: "Forgot password?", forgotTitle: "Reset password", forgotBtn: "Send reset link", backLogin: "← Back to sign in", resetTitle: "Set new password", newPass: "New password", resetBtn: "Update password" },
    ru: { coverTitle: "Родословная", coverSub: "Сохраняйте историю вашей семьи из поколения в поколение.", navRegister: "Регистрация", navLogin: "Вход", regTitle: "Создайте аккаунт", fullName: "Имя и фамилия", username: "Логин", usernameTip: "3–32 символа: латиница, цифры или . _ -", email: "Эл. почта", password: "Пароль", repeatPass: "Повторите пароль", regBtn: "Зарегистрироваться", haveAccount: "Уже есть аккаунт?", loginTitle: "Вход в систему", identifier: "Логин или эл. почта", loginBtn: "Войти", forgotLink: "Забыли пароль?", forgotTitle: "Восстановление пароля", forgotBtn: "Отправить ссылку", backLogin: "← Назад ко входу", resetTitle: "Новый пароль", newPass: "Новый пароль", resetBtn: "Обновить пароль" },
  };

  Object.assign(I18N.hy, {accept:"Կարդացել և ընդունում եմ", policy:"օգտագործման կանոններն ու գաղտնիության ծանուցումը", territory:"GEN-ը հասանելի է միայն Հայաստանից։", lawful:"Ընտանիքի անդամների տվյալները մուտքագրեք և փոխանցեք միայն օրինական հիմքով։", details:"Մանրամասներ"});
  Object.assign(I18N.en, {accept:"I have read and accept the", policy:"terms and privacy notice (Armenian)", territory:"GEN is available only from Armenia.", lawful:"Only enter and share relatives’ information with a lawful basis.", details:"Details"});
  Object.assign(I18N.ru, {accept:"Я прочитал(а) и принимаю", policy:"правила и уведомление о конфиденциальности (на армянском)", territory:"GEN доступен только из Армении.", lawful:"Вносите и передавайте данные родственников только на законных основаниях.", details:"Подробнее"});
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

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    notice.textContent = "";
    notice.className = "";
    const values = new FormData(form);
    const get = (name) => String(values.get(name) || "").trim();

    if (mode === "forgot") {
      const identifier = get("identifier");
      if (!identifier) { notice.textContent = "Մուտքագրեք օգտանունը կամ էլ․ փոստը։"; return; }
      submit.disabled = true;
      try {
        const res = await window.FTUsers.forgotPassword(identifier);
        notice.className = "ok";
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
      if (!token || Array.from(password).length < 15) { notice.textContent = "Մուտքագրեք վավեր կոդ և գաղտնաբառ (առնվազն 15 նիշ)։"; return; }
      submit.disabled = true;
      try {
        const res = await window.FTUsers.resetPassword(token, password);
        notice.className = "ok";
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
    if (mode === "register" && !get("policyVersion")) {
      notice.textContent = "Ծանոթացեք կանոններին և հաստատեք ընդունումը։";
      return;
    }
    if (mode === "register" && password !== document.getElementById("repeat").value) {
      notice.textContent = "Գաղտնաբառերը չեն համընկնում։";
      document.getElementById("repeat").focus();
      return;
    }
    if (!get(mode === "register" ? "fullName" : "identifier")) {
      notice.textContent = "Լրացրեք պարտադիր դաշտերը։";
      return;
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
})();
