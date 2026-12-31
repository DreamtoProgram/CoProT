/* =========================================================
   CoProT — App Bootstrap, Theme Toggle & Toast Utility
   ========================================================= */

window.CoProT = window.CoProT || {};

window.CoProT.ui = (function () {
  let toastTimer = null;

  function toast(message) {
    const el = document.getElementById("toast");
    if (!el) return;

    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove("is-visible");
    }, 2400);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const btn = document.getElementById("themeToggle");
    if (btn) {
      const isDark = theme === "dark";
      btn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
      btn.setAttribute("title", isDark ? "Switch to light mode" : "Switch to dark mode");
      btn.innerHTML = isDark
        ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
             <circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="2"/>
             <path d="M12 2V4M12 20V22M4.93 4.93L6.34 6.34M17.66 17.66L19.07 19.07M2 12H4M20 12H22M4.93 19.07L6.34 17.66M17.66 6.34L19.07 4.93" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
           </svg>`
        : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
             <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
           </svg>`;
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem("coprot-theme-v2");
    } catch (_) {
      saved = null;
    }

    // Default every page to solid pure black unless explicitly switched.
    applyTheme(saved || "dark");

    const toggleBtn = document.getElementById("themeToggle");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme") || "dark";
        const next = current === "dark" ? "light" : "dark";
        applyTheme(next);
        try {
          localStorage.setItem("coprot-theme-v2", next);
        } catch (_) {
          // Ignore storage restrictions
        }
      });
    }
  }

  function initToastTriggers() {
    document.querySelectorAll("[data-toast]").forEach((el) => {
      el.addEventListener("click", () => {
        toast(el.getAttribute("data-toast"));
      });
    });
  }

  return { toast, initTheme, initToastTriggers };
})();

document.addEventListener("DOMContentLoaded", () => {
  window.CoProT.ui.initTheme();
  window.CoProT.ui.initToastTriggers();
  if (window.CoProT.journey && window.CoProT.journey.init) {
    window.CoProT.journey.init();
  }
});
