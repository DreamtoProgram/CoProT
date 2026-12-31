/* =========================================================
   CoProT — Profile & Settings Controller (profile.html)
   Connects to GET /users/me, PUT /users/me/profile,
   and PUT /users/me/password.
   ========================================================= */

window.CoProT = window.CoProT || {};

window.CoProT.profile = (function () {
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

  function setRollButtonLoading(btn, isLoading, loadingText, defaultText) {
    if (!btn) return;
    btn.disabled = isLoading;
    btn.textContent = isLoading ? loadingText : defaultText;
  }

  function updateHeader(user) {
    const avatar = document.getElementById("profileAvatar");
    const nameEl = document.getElementById("profileMetaEmail");
    const idEl = document.getElementById("profileMetaId");
    const usernameInput = document.getElementById("pUsername");
    const emailInput = document.getElementById("pEmail");

    if (!user) return;
    const initial = (user.username || user.email || "U").trim().charAt(0).toUpperCase();
    if (avatar) avatar.textContent = initial;
    if (nameEl) nameEl.textContent = user.email || "";
    if (idEl) idEl.textContent = user.user_id ? `User #${user.user_id}` : "";
    if (usernameInput) usernameInput.value = user.username || "";
    if (emailInput) emailInput.value = user.email || "";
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

  async function loadProfile() {
    const alertEl = document.getElementById("profileAlert");
    try {
      const user = await window.CoProT.api.request("/users/me");
      updateHeader(user);
    } catch (err) {
      if (!window.CoProT.api.isAuthenticated()) {
        window.location.href = "login.html";
        return;
      }
      showAlert(alertEl, err.message || "Could not load your profile.", "error");
    }
  }

  async function handleProfileSubmit(event) {
    event.preventDefault();
    const alertEl = document.getElementById("profileAlert");
    const btn = document.getElementById("profileSubmit");
    clearAlert(alertEl);

    const username = document.getElementById("pUsername").value.trim();
    const email = document.getElementById("pEmail").value.trim();

    if (username.length < 2) {
      showAlert(alertEl, "Username must be at least 2 characters.", "error");
      return;
    }
    if (!email) {
      showAlert(alertEl, "Please enter a valid email address.", "error");
      return;
    }

    setRollButtonLoading(btn, true, "Saving...", "Save profile");

    try {
      const updated = await window.CoProT.api.request("/users/me/profile", {
        method: "PUT",
        body: { username, email }
      });
      updateHeader(updated);
      showAlert(alertEl, "Profile updated successfully.", "success");
      window.CoProT.ui.toast("Profile saved");
    } catch (err) {
      if (!window.CoProT.api.isAuthenticated()) {
        window.location.href = "login.html";
        return;
      }
      showAlert(alertEl, err.message || "Unable to update profile.", "error");
    } finally {
      setRollButtonLoading(btn, false, "Saving...", "Save profile");
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    const alertEl = document.getElementById("passwordAlert");
    const btn = document.getElementById("passwordSubmit");
    clearAlert(alertEl);

    const current_password = document.getElementById("pCurrentPassword").value;
    const new_password = document.getElementById("pNewPassword").value;
    const confirm_password = document.getElementById("pConfirmPassword").value;

    if (!current_password) {
      showAlert(alertEl, "Please enter your current password.", "error");
      return;
    }
    if (new_password.length < 8) {
      showAlert(alertEl, "New password must be at least 8 characters.", "error");
      return;
    }
    if (new_password !== confirm_password) {
      showAlert(alertEl, "New passwords do not match.", "error");
      return;
    }
    if (current_password === new_password) {
      showAlert(alertEl, "New password must be different from your current password.", "error");
      return;
    }

    setRollButtonLoading(btn, true, "Updating...", "Update password");

    try {
      await window.CoProT.api.request("/users/me/password", {
        method: "PUT",
        body: { current_password, new_password }
      });
      event.target.reset();
      showAlert(alertEl, "Password updated successfully.", "success");
      window.CoProT.ui.toast("Password updated");
    } catch (err) {
      if (!window.CoProT.api.isAuthenticated()) {
        window.location.href = "login.html";
        return;
      }
      showAlert(alertEl, err.message || "Unable to update password.", "error");
    } finally {
      setRollButtonLoading(btn, false, "Updating...", "Update password");
    }
  }

  function init() {
    if (!document.getElementById("profileForm")) return;
    if (!window.CoProT.api.requireAuth()) return;

    initPasswordToggles();

    document.getElementById("logoutBtn").addEventListener("click", () => window.CoProT.api.logout());
    document.getElementById("sessionLogoutBtn").addEventListener("click", () => window.CoProT.api.logout());
    document.getElementById("profileForm").addEventListener("submit", handleProfileSubmit);
    document.getElementById("passwordForm").addEventListener("submit", handlePasswordSubmit);

    loadProfile();
  }

  return { init };
})();

document.addEventListener("DOMContentLoaded", () => {
  window.CoProT.profile.init();
});
