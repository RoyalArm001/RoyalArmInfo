/* assets/js/loader.mobile.js
   Mobile loader: loads core app without desktop-heavy UI modules.
*/
(function () {
  "use strict";

  // Mobile Focus UI uses a lightweight renderer (no full desktop boot).
  // We only need seed data to initialize localStorage on first run.
  const queue = [
    "/gen/data/people.js",
    "/gen/data/branches.js"
  ];

  function injectScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = false;
      s.onload = () => resolve({ src, ok: true });
      s.onerror = () => reject({ src, ok: false });
      document.head.appendChild(s);
    });
  }

  async function run() {
    for (let i = 0; i < queue.length; i++) {
      await injectScript(queue[i]);
    }
  }

  run();
})();
