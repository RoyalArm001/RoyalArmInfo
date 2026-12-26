(() => {
  "use strict";
  const mode = document.documentElement.dataset.view;
  const form = document.getElementById(mode + "-form");
  const submit = form.querySelector(".submit");
  const notice = document.getElementById("notice");
  document.querySelector('[data-mode="' + mode + '"]').setAttribute("aria-current", "page");

  const reveal = form.querySelector(".reveal");
  reveal.addEventListener("click", () => {
    const field = form.elements.password;
    const visible = field.type === "password";
    field.type = visible ? "text" : "password";
    reveal.setAttribute("aria-pressed", String(visible));
    reveal.setAttribute("aria-label", visible ? "Թաքցնել գաղտնաբառը" : "Ցույց տալ գաղտնաբառը");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    notice.textContent = "";
    const values = new FormData(form);
    const password = values.get("password");
    const get = (name) => values.get(name).trim();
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
        ? await window.FTUsers.register({ username: get("username"), fullName: get("fullName"), email: get("email"), password })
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
