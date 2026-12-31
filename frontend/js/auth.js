/* =========================================================
   CoProT — Login & Register Page Logic
   Connects cleanly to POST /users/login & POST /users/register.
   ========================================================= */

window.CoProT = window.CoProT || {};

window.CoProT.auth = (function () {
  function showAlert(el, message, type) {
    if (!el) return;
    el.className = `auth-alert is-visible auth-alert-${type}`;
    el.textContent = message;
  }

  function clearAlert(el) {
    if (!el) return;
    el.className = "auth-alert";
    el.textContent = "";
  }

  function setButtonLoading(btn, isLoading, loadingText, defaultText) {
    if (!btn) return;
    btn.disabled = isLoading;
    const span = btn.querySelector("span");
    const label = isLoading ? loadingText : defaultText;
    if (span) span.textContent = label;
    else btn.textContent = label;
  }

  function initPasswordToggles() {
    document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
      const targetId = btn.getAttribute("data-toggle-password");
      const input = document.getElementById(targetId);
      if (!input) return;

      btn.addEventListener("click", () => {
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
        btn.innerHTML = show
          ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
               <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20C5 20 1 12 1 12a21.77 21.77 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
               <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
             </svg>`
          : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
               <path d="M1 12S5 4 12 4s11 8 11 8-4 8-11 8S1 12 1 12Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
               <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="2"/>
             </svg>`;
      });
    });
  }

  function initLogin() {
    const form = document.getElementById("loginForm");
    if (!form) return;

    const alertEl = document.getElementById("authAlert");
    const submitBtn = document.getElementById("loginSubmit");
    const emailEl = document.getElementById("loginEmail");
    const passwordEl = document.getElementById("loginPassword");

    // Pre-show friendly confirmation when arriving right after registration
    const params = new URLSearchParams(window.location.search);
    if (params.get("registered") === "1") {
      showAlert(alertEl, "Account created! Sign in with your email and password.", "success");
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearAlert(alertEl);

      const email = emailEl.value.trim();
      const password = passwordEl.value;

      if (!email || !password) {
        showAlert(alertEl, "Please enter both your email and password.", "error");
        return;
      }

      setButtonLoading(submitBtn, true, "Signing in...", "Sign in");

      try {
        const result = await window.CoProT.api.request("/users/login", {
          method: "POST",
          auth: false,
          body: { email, password }
        });

        window.CoProT.api.setToken(result.access_token);
        // Flag a fresh motivational quote for this sign-in session
        try {
          sessionStorage.setItem("coprot-pick-new-quote", "1");
        } catch (_) {
          // Ignore storage restrictions
        }
        showAlert(alertEl, "Signed in! Redirecting to your ledger...", "success");

        setTimeout(() => {
          window.location.href = "dashboard.html";
        }, 400);
      } catch (err) {
        showAlert(alertEl, err.message || "Unable to sign in.", "error");
        setButtonLoading(submitBtn, false, "Signing in...", "Sign in");
      }
    });
  }

  function initRegister() {
    const form = document.getElementById("registerForm");
    if (!form) return;

    const alertEl = document.getElementById("authAlert");
    const submitBtn = document.getElementById("registerSubmit");
    const usernameEl = document.getElementById("regUsername");
    const emailEl = document.getElementById("regEmail");
    const passwordEl = document.getElementById("regPassword");

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearAlert(alertEl);

      const username = usernameEl.value.trim();
      const email = emailEl.value.trim();
      const password = passwordEl.value;

      if (username.length < 2) {
        showAlert(alertEl, "Username must be at least 2 characters.", "error");
        return;
      }
      if (!email) {
        showAlert(alertEl, "Please enter a valid email address.", "error");
        return;
      }
      if (password.length < 8) {
        showAlert(alertEl, "Password must be at least 8 characters.", "error");
        return;
      }

      setButtonLoading(submitBtn, true, "Creating...", "Create account");

      try {
        await window.CoProT.api.request("/users/register", {
          method: "POST",
          auth: false,
          body: { username, email, password }
        });

        showAlert(alertEl, "Account created! Taking you to Sign in...", "success");

        setTimeout(() => {
          window.location.href = "login.html?registered=1";
        }, 550);
      } catch (err) {
        showAlert(alertEl, err.message || "Unable to create account.", "error");
        setButtonLoading(submitBtn, false, "Creating...", "Create account");
      }
    });
  }

  function init() {
    initPasswordToggles();
    initLogin();
    initRegister();
  }

  return { init };
})();

document.addEventListener("DOMContentLoaded", () => {
  window.CoProT.auth.init();
});
