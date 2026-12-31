/* =========================================================
   CoProT — Shared API Client & Auth Token Manager
   Used by login, register, dashboard, and profile pages.
   ========================================================= */

window.CoProT = window.CoProT || {};

window.CoProT.api = (function () {
  const isLocalHost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  // Switch automatically between local FastAPI and your deployed backend URL.
  // Replace the production URL below after deploying the backend (e.g. Render/Railway).
  const PROD_API_URL =
    window.COPROT_API_URL || "https://coprot-api.onrender.com";

  const BASE_URL = isLocalHost ? "http://localhost:8000" : PROD_API_URL;
  const TOKEN_KEY = "coprot-access-token";

  function getToken() {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch (_) {
      return null;
    }
  }

  function setToken(token) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch (_) {
      // Ignore storage errors
    }
  }

  function clearToken() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch (_) {
      // Ignore storage errors
    }
  }

  function isAuthenticated() {
    return Boolean(getToken());
  }

  // Redirect unauthenticated visitors to login.html on protected pages
  function requireAuth() {
    if (!getToken()) {
      window.location.href = "login.html";
      return false;
    }
    return true;
  }

  // Redirect already logged-in users away from auth pages to dashboard.html
  function redirectIfAuthenticated() {
    if (getToken()) {
      window.location.href = "dashboard.html";
      return true;
    }
    return false;
  }

  function logout() {
    clearToken();
    window.location.href = "index.html";
  }

  function parseErrorMessage(data, fallback) {
    if (!data) return fallback;
    if (typeof data.detail === "string") return data.detail;
    // FastAPI / Pydantic validation errors come back as an array
    if (Array.isArray(data.detail) && data.detail.length > 0) {
      const first = data.detail[0];
      return first.msg || fallback;
    }
    if (typeof data.message === "string") return data.message;
    return fallback;
  }

  async function request(path, options = {}) {
    const { method = "GET", body = null, auth = true } = options;
    const headers = {
      Accept: "application/json"
    };

    if (body !== null) {
      headers["Content-Type"] = "application/json";
    }

    if (auth) {
      const token = getToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    let response;
    try {
      response = await fetch(`${BASE_URL}${path}`, {
        method,
        headers,
        body: body !== null ? JSON.stringify(body) : undefined
      });
    } catch (_) {
      if (window.location.protocol === "file:") {
        throw new Error(
          "You opened this page as a local file (file://). Open http://localhost:5173 instead so CORS works with FastAPI."
        );
      }
      throw new Error(
        `Cannot reach the CoProT server at ${BASE_URL}. Make sure the server is running and CORS allows ${window.location.origin}.`
      );
    }

    let data = null;
    try {
      data = await response.json();
    } catch (_) {
      data = null;
    }

    if (response.status === 401 && auth) {
      clearToken();
      throw new Error(parseErrorMessage(data, "Your session expired. Please sign in again."));
    }

    if (!response.ok) {
      throw new Error(parseErrorMessage(data, `Request failed (${response.status}).`));
    }

    return data;
  }

  return {
    BASE_URL,
    getToken,
    setToken,
    clearToken,
    isAuthenticated,
    requireAuth,
    redirectIfAuthenticated,
    logout,
    request
  };
})();
