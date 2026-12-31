/* =========================================================
   CoProT — Dashboard Controller (dashboard.html)
   Protected CRUD workspace wired to FastAPI /users/me & /problems/.
   ========================================================= */

window.CoProT = window.CoProT || {};

window.CoProT.dashboard = (function () {
  const MOTIVATION_QUOTES = [
    "Every tough bug today becomes instinct tomorrow.",
    "One clean pattern mastered beats twenty rushed submissions.",
    "Consistency compounds — log the insight, not just the tick.",
    "Struggle is just your brain compiling a new mental model.",
    "Small daily commits build unstoppable engineering judgment.",
    "Don't chase counts — chase clarity on why the trick works.",
    "Four attempts today means one attempt next interview.",
    "Read the constraints first; the pattern usually whispers back.",
    "Progress is quiet until you look back at your own notes.",
    "Master the template, and variations stop looking scary.",
    "Debug patiently — understanding beats memorizing every time.",
    "Every problem you reflect on pays rent forever.",
    "Show up, solve one honestly, write down what clicked.",
    "Hard problems aren't walls — they're just unfamiliar shapes.",
    "Your future self will thank you for the notes you write today.",
    "Sharp thinking comes from revisiting what slowed you down."
  ];

  function renderMotivationQuote() {
    const el = document.getElementById("dashMotivation");
    if (!el) return;

    const IDX_KEY = "coprot-quote-index";
    const FRESH_KEY = "coprot-pick-new-quote";

    let idx = null;
    try {
      const savedIdx = localStorage.getItem(IDX_KEY);
      const parsed = savedIdx !== null ? parseInt(savedIdx, 10) : NaN;
      const shouldRotate = sessionStorage.getItem(FRESH_KEY) === "1" || Number.isNaN(parsed);

      if (shouldRotate) {
        // Pick a fresh quote different from the last sign-in
        let next = Math.floor(Math.random() * MOTIVATION_QUOTES.length);
        if (!Number.isNaN(parsed) && MOTIVATION_QUOTES.length > 1 && next === parsed) {
          next = (next + 1) % MOTIVATION_QUOTES.length;
        }
        idx = next;
        localStorage.setItem(IDX_KEY, String(idx));
        sessionStorage.removeItem(FRESH_KEY);
      } else {
        idx = parsed % MOTIVATION_QUOTES.length;
      }
    } catch (_) {
      idx = Math.floor(Math.random() * MOTIVATION_QUOTES.length);
    }

    el.textContent = MOTIVATION_QUOTES[idx];
  }

  let allProblems = [];
  let searchResults = null; // null when search box is empty (use allProblems)
  let searchTimer = null;
  let expandedNoteIds = new Set();
  let editingProblemId = null;
  let deletingProblemId = null;

  const esc = (v) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  function diffBadgeClass(diff) {
    if (diff === "Easy") return "badge-success";
    if (diff === "Medium") return "badge-warning";
    return "badge-error";
  }

  function renderAttemptDots(attempts) {
    const count = Math.max(1, Number(attempts) || 1);
    const levelClass = count <= 1 ? "ok" : count <= 3 ? "warn" : "err";
    const textClass = count <= 1 ? "txt-ok" : count <= 3 ? "txt-warn" : "txt-err";
    const dotCount = 4;
    const filled = Math.min(count, dotCount);

    let dots = "";
    for (let i = 0; i < dotCount; i++) {
      dots += `<span class="a-dot${i < filled ? " " + levelClass : ""}"></span>`;
    }
    return `<div class="attempt-dots" title="${count} ${count === 1 ? "attempt" : "attempts"}">${dots}<span class="attempt-count ${textClass}">${count}×</span></div>`;
  }

  function updateKPIs() {
    const total = allProblems.length;
    const patternSet = new Set();
    const patternStats = new Map();
    let totalAttempts = 0;

    allProblems.forEach((p) => {
      const tries = Math.max(1, Number(p.attempts) || 1);
      totalAttempts += tries;

      if (p.has_universal_pattern && p.pattern_name && p.pattern_name.trim()) {
        const name = p.pattern_name.trim();
        patternSet.add(name);
        const prev = patternStats.get(name) || { sum: 0, count: 0 };
        patternStats.set(name, { sum: prev.sum + tries, count: prev.count + 1 });
      }
    });

    const avgTries = total > 0 ? (totalAttempts / total).toFixed(1) + "×" : "0.0×";

    let focusName = "—";
    let focusMeta = "Log a patterned problem";
    if (patternStats.size > 0) {
      let bestAvg = -1;
      patternStats.forEach((stat, name) => {
        const avg = stat.sum / stat.count;
        if (avg > bestAvg) {
          bestAvg = avg;
          focusName = name;
          focusMeta = `${avg.toFixed(1)}× avg tries · ${stat.count} logged`;
        }
      });
    }

    document.getElementById("kpiSolved").textContent = String(total);
    document.getElementById("kpiPatterns").textContent = String(patternSet.size);
    document.getElementById("kpiAvgTries").textContent = avgTries;
    document.getElementById("kpiFocus").textContent = focusName;
    document.getElementById("kpiFocusMeta").textContent = focusMeta;
  }

  function populateFilterOptions() {
    const platSel = document.getElementById("filterPlatform");
    const patSel = document.getElementById("filterPattern");

    const curPlat = platSel.value;
    const curPat = patSel.value;

    const platforms = Array.from(
      new Set(allProblems.map((p) => (p.platform || "").trim()).filter(Boolean))
    ).sort();
    const patterns = Array.from(
      new Set(
        allProblems
          .filter((p) => p.has_universal_pattern && p.pattern_name)
          .map((p) => p.pattern_name.trim())
          .filter(Boolean)
      )
    ).sort();

    platSel.innerHTML =
      `<option value="">All platforms</option>` +
      platforms.map((pl) => `<option value="${esc(pl)}">${esc(pl)}</option>`).join("");
    if (platforms.includes(curPlat)) platSel.value = curPlat;

    patSel.innerHTML =
      `<option value="">All patterns</option>` +
      `<option value="__patterned__">Has universal pattern</option>` +
      `<option value="__none__">No pattern</option>` +
      patterns.map((pt) => `<option value="${esc(pt)}">${esc(pt)}</option>`).join("");
    if (curPat === "__patterned__" || curPat === "__none__" || patterns.includes(curPat)) {
      patSel.value = curPat;
    }
  }

  function getFilteredProblems() {
    const q = document.getElementById("searchInput").value.trim();
    const diff = document.getElementById("filterDifficulty").value;
    const plat = document.getElementById("filterPlatform").value;
    const pat = document.getElementById("filterPattern").value;

    const hasFilters = Boolean(q || diff || plat || pat);
    document.getElementById("clearFiltersBtn").style.display = hasFilters ? "inline-flex" : "none";

    // Use live backend results from GET /problems/search when a query is active
    const source = q && Array.isArray(searchResults) ? searchResults : allProblems;

    return source.filter((p) => {
      if (diff && p.difficulty !== diff) return false;
      if (plat && (p.platform || "").trim() !== plat) return false;
      if (pat === "__patterned__" && !p.has_universal_pattern) return false;
      if (pat === "__none__" && p.has_universal_pattern) return false;
      if (pat && pat !== "__patterned__" && pat !== "__none__") {
        if ((p.pattern_name || "").trim() !== pat) return false;
      }
      return true;
    });
  }

  function renderLedger() {
    const mount = document.getElementById("ledgerMount");

    if (allProblems.length === 0) {
      mount.innerHTML = `
        <div class="state-box">
          <div class="state-title">Your ledger is empty</div>
          <p class="state-desc">
            Log your first solved problem along with its universal pattern, attempts, and takeaway note.
          </p>
          <button type="button" class="btn btn-primary btn-sm" id="emptyAddBtn" style="margin-top: 6px;">
            + Add your first problem
          </button>
        </div>
      `;
      const btn = document.getElementById("emptyAddBtn");
      if (btn) btn.addEventListener("click", () => openProblemModal(null));
      return;
    }

    const filtered = getFilteredProblems();
    if (filtered.length === 0) {
      mount.innerHTML = `
        <div class="state-box">
          <div class="state-title">No matching problems</div>
          <p class="state-desc">Try adjusting your search or clearing the active filters.</p>
          <button type="button" class="btn btn-secondary btn-sm" id="resetEmptyBtn" style="margin-top: 4px;">
            Reset filters
          </button>
        </div>
      `;
      const btn = document.getElementById("resetEmptyBtn");
      if (btn) btn.addEventListener("click", resetFilters);
      return;
    }

    // When searching, preserve backend relevance ranking; otherwise newest first
    const isSearching = Boolean(document.getElementById("searchInput").value.trim());
    const sorted = isSearching
      ? filtered
      : [...filtered].sort((a, b) => {
          const da = a.solved_date || "";
          const db = b.solved_date || "";
          if (da !== db) return db.localeCompare(da);
          return (b.problem_id || 0) - (a.problem_id || 0);
        });

    const rowsHtml = sorted
      .map((p) => {
        const hasNote = Boolean(p.notes && p.notes.trim());
        const isOpen = expandedNoteIds.has(p.problem_id);
        const patternBadge =
          p.has_universal_pattern && p.pattern_name && p.pattern_name.trim()
            ? `<span class="badge badge-tag badge-primary">✦ ${esc(p.pattern_name.trim())}</span>`
            : `<span class="txt-muted">—</span>`;

        const mainRow = `
          <tr class="problem-row">
            <td>
              <div class="prob-name">${esc(p.problem_name)}</div>
              <div class="prob-sub">
                <span>${esc(p.topic)}</span>
                ${
                  hasNote
                    ? `<span>·</span><button type="button" class="note-toggle-btn" data-note-id="${p.problem_id}">${isOpen ? "Hide note" : "View note"}</button>`
                    : ""
                }
              </div>
            </td>
            <td>${esc(p.platform)}</td>
            <td><span class="badge ${diffBadgeClass(p.difficulty)}">${esc(p.difficulty)}</span></td>
            <td>${patternBadge}</td>
            <td>${renderAttemptDots(p.attempts)}</td>
            <td class="date-mono">${p.solved_date ? esc(p.solved_date) : "—"}</td>
            <td>
              <div class="row-actions">
                <button type="button" class="icon-act" data-edit-id="${p.problem_id}" title="Edit problem" aria-label="Edit ${esc(p.problem_name)}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 20h9M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </button>
                <button type="button" class="icon-act icon-act-danger" data-delete-id="${p.problem_id}" title="Delete problem" aria-label="Delete ${esc(p.problem_name)}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </button>
              </div>
            </td>
          </tr>
        `;

        const noteRow =
          hasNote && isOpen
            ? `<tr class="note-expand-row"><td colspan="7"><div class="note-expand-box">${esc(p.notes)}</div></td></tr>`
            : "";

        return mainRow + noteRow;
      })
      .join("");

    mount.innerHTML = `
      <div class="ledger-desktop-wrap">
        <table class="dash-table">
          <thead>
            <tr>
              <th>Problem</th>
              <th>Platform</th>
              <th>Difficulty</th>
              <th>Pattern</th>
              <th>Attempts</th>
              <th>Solved</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;

    // Bind row actions
    mount.querySelectorAll("[data-note-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-note-id"));
        if (expandedNoteIds.has(id)) expandedNoteIds.delete(id);
        else expandedNoteIds.add(id);
        renderLedger();
      });
    });

    mount.querySelectorAll("[data-edit-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-edit-id"));
        const problem = allProblems.find((p) => p.problem_id === id);
        if (problem) openProblemModal(problem);
      });
    });

    mount.querySelectorAll("[data-delete-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-delete-id"));
        const problem = allProblems.find((p) => p.problem_id === id);
        if (problem) openDeleteModal(problem);
      });
    });
  }

  function resetFilters() {
    document.getElementById("searchInput").value = "";
    searchResults = null;
    document.getElementById("filterDifficulty").value = "";
    document.getElementById("filterPlatform").value = "";
    document.getElementById("filterPattern").value = "";
    renderLedger();
  }

  async function runBackendSearch() {
    const q = document.getElementById("searchInput").value.trim();
    if (!q) {
      searchResults = null;
      renderLedger();
      return;
    }

    try {
      const res = await window.CoProT.api.request(
        `/problems/search?q=${encodeURIComponent(q)}`
      );
      // Ignore stale responses if the user already changed the input
      if (document.getElementById("searchInput").value.trim() !== q) return;
      searchResults = Array.isArray(res && res.problems) ? res.problems : [];
      renderLedger();
    } catch (err) {
      if (!window.CoProT.api.isAuthenticated()) {
        window.location.href = "login.html";
        return;
      }
      window.CoProT.ui.toast(err.message || "Search failed");
    }
  }

  function togglePatternField() {
    const checked = document.getElementById("mHasPattern").checked;
    document.getElementById("mPatternWrap").style.display = checked ? "block" : "none";
  }

  function setModalAlert(message) {
    const el = document.getElementById("modalAlert");
    if (!message) {
      el.className = "auth-alert";
      el.textContent = "";
      return;
    }
    el.className = "auth-alert is-visible auth-alert-error";
    el.textContent = message;
  }

  function openProblemModal(problem) {
    editingProblemId = problem ? problem.problem_id : null;
    setModalAlert("");

    document.getElementById("problemModalTitle").textContent = problem
      ? "Edit Problem"
      : "Add New Problem";
    document.getElementById("problemModalSub").textContent = problem
      ? "Update details, attempts, pattern, or notes."
      : "Record a coding problem in your private ledger.";
    document.getElementById("modalSubmitBtn").textContent = problem
      ? "Save changes"
      : "Save problem";

    document.getElementById("mName").value = problem ? problem.problem_name || "" : "";
    document.getElementById("mPlatform").value = problem ? problem.platform || "" : "LeetCode";
    document.getElementById("mDifficulty").value = problem ? problem.difficulty || "" : "Medium";
    document.getElementById("mTopic").value = problem ? problem.topic || "" : "";
    document.getElementById("mAttempts").value = problem ? problem.attempts || 1 : 1;
    document.getElementById("mHasPattern").checked = problem ? Boolean(problem.has_universal_pattern) : false;
    document.getElementById("mPattern").value = problem ? problem.pattern_name || "" : "";
    const now = new Date();
    const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    document.getElementById("mDate").value = problem && problem.solved_date
      ? problem.solved_date
      : localToday;
    document.getElementById("mNotes").value = problem ? problem.notes || "" : "";

    togglePatternField();
    document.getElementById("problemModal").classList.add("is-open");
    document.getElementById("mName").focus();
  }

  function closeProblemModal() {
    document.getElementById("problemModal").classList.remove("is-open");
    editingProblemId = null;
  }

  function openDeleteModal(problem) {
    deletingProblemId = problem.problem_id;
    document.getElementById("deleteProblemName").textContent = problem.problem_name;
    document.getElementById("deleteModal").classList.add("is-open");
  }

  function closeDeleteModal() {
    document.getElementById("deleteModal").classList.remove("is-open");
    deletingProblemId = null;
  }

  async function handleSaveProblem(event) {
    event.preventDefault();
    setModalAlert("");

    const problem_name = document.getElementById("mName").value.trim();
    const platform = document.getElementById("mPlatform").value.trim();
    const difficulty = document.getElementById("mDifficulty").value;
    const topic = document.getElementById("mTopic").value.trim();
    const attempts = Math.max(1, Number(document.getElementById("mAttempts").value) || 1);
    const has_universal_pattern = document.getElementById("mHasPattern").checked;
    const pattern_name = has_universal_pattern
      ? document.getElementById("mPattern").value.trim() || null
      : null;
    const solved_date = document.getElementById("mDate").value || null;
    const notes = document.getElementById("mNotes").value.trim() || null;

    if (!problem_name || !platform || !difficulty || !topic) {
      setModalAlert("Please complete all required fields.");
      return;
    }

    const payload = {
      problem_name,
      platform,
      difficulty,
      topic,
      attempts,
      has_universal_pattern,
      pattern_name,
      solved_date,
      notes
    };

    const submitBtn = document.getElementById("modalSubmitBtn");
    const origText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Saving...";

    try {
      if (editingProblemId !== null) {
        await window.CoProT.api.request(`/problems/${editingProblemId}`, {
          method: "PUT",
          body: payload
        });
        window.CoProT.ui.toast("Problem updated");
      } else {
        await window.CoProT.api.request("/problems/", {
          method: "POST",
          body: payload
        });
        window.CoProT.ui.toast("Problem added to your ledger");
      }

      closeProblemModal();
      await loadProblems();
    } catch (err) {
      setModalAlert(err.message || "Unable to save problem.");
      if (!window.CoProT.api.isAuthenticated()) {
        setTimeout(() => { window.location.href = "login.html"; }, 900);
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
  }

  async function handleConfirmDelete() {
    if (deletingProblemId === null) return;

    const btn = document.getElementById("confirmDeleteBtn");
    btn.disabled = true;
    btn.textContent = "Deleting...";

    try {
      await window.CoProT.api.request(`/problems/${deletingProblemId}`, {
        method: "DELETE"
      });
      expandedNoteIds.delete(deletingProblemId);
      closeDeleteModal();
      window.CoProT.ui.toast("Problem deleted");
      await loadProblems();
    } catch (err) {
      window.CoProT.ui.toast(err.message || "Unable to delete problem");
      if (!window.CoProT.api.isAuthenticated()) {
        setTimeout(() => { window.location.href = "login.html"; }, 900);
      }
    } finally {
      btn.disabled = false;
      btn.textContent = "Delete";
    }
  }

  async function loadUser() {
    try {
      const user = await window.CoProT.api.request("/users/me");
      const greeting = document.getElementById("dashGreeting");
      if (greeting && user && user.username) {
        greeting.innerHTML = `Welcome back, <span class="editorial-mark">${esc(user.username)}</span>.`;
      }
    } catch (err) {
      if (!window.CoProT.api.isAuthenticated()) {
        window.location.href = "login.html";
      }
    }
  }

  async function loadProblems() {
    const mount = document.getElementById("ledgerMount");
    try {
      const res = await window.CoProT.api.request("/problems/");
      allProblems = Array.isArray(res && res.problems) ? res.problems : [];
      updateKPIs();
      if (window.CoProT.charts && window.CoProT.charts.renderAll) {
        window.CoProT.charts.renderAll(allProblems);
      }
      populateFilterOptions();
      if (document.getElementById("searchInput").value.trim()) {
        await runBackendSearch();
      } else {
        searchResults = null;
        renderLedger();
      }

      // Auto-launch quick chart walkthrough on first visit when charts are visible
      if (allProblems.length > 0 && window.CoProT.tour && window.CoProT.tour.start) {
        setTimeout(() => window.CoProT.tour.start(false), 380);
      }
    } catch (err) {
      if (!window.CoProT.api.isAuthenticated()) {
        window.location.href = "login.html";
        return;
      }
      mount.innerHTML = `
        <div class="state-box">
          <div class="state-title">Could not load problems</div>
          <p class="state-desc">${esc(err.message || "Make sure your FastAPI server is running.")}</p>
          <button type="button" class="btn btn-secondary btn-sm" id="retryLoadBtn">Retry</button>
        </div>
      `;
      const retryBtn = document.getElementById("retryLoadBtn");
      if (retryBtn) retryBtn.addEventListener("click", loadProblems);
    }
  }

  function init() {
    if (!document.getElementById("ledgerMount")) return;
    if (!window.CoProT.api.requireAuth()) return;

    // Navbar & modal triggers
    document.getElementById("logoutBtn").addEventListener("click", () => window.CoProT.api.logout());
    document.getElementById("openAddBtn").addEventListener("click", () => openProblemModal(null));
    document.getElementById("closeModalBtn").addEventListener("click", closeProblemModal);
    document.getElementById("cancelModalBtn").addEventListener("click", closeProblemModal);
    document.getElementById("mHasPattern").addEventListener("change", togglePatternField);
    document.getElementById("problemForm").addEventListener("submit", handleSaveProblem);

    document.getElementById("closeDeleteBtn").addEventListener("click", closeDeleteModal);
    document.getElementById("cancelDeleteBtn").addEventListener("click", closeDeleteModal);
    document.getElementById("confirmDeleteBtn").addEventListener("click", handleConfirmDelete);

    // Close modals when clicking backdrop or pressing Escape
    document.getElementById("problemModal").addEventListener("click", (e) => {
      if (e.target.id === "problemModal") closeProblemModal();
    });
    document.getElementById("deleteModal").addEventListener("click", (e) => {
      if (e.target.id === "deleteModal") closeDeleteModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeProblemModal();
        closeDeleteModal();
      }
    });

    // Topbar search -> calls FastAPI GET /problems/search?q=... (case-insensitive)
    const searchInput = document.getElementById("searchInput");
    searchInput.addEventListener("input", () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(runBackendSearch, 200);
    });
    searchInput.addEventListener("search", () => {
      clearTimeout(searchTimer);
      runBackendSearch();
    });

    // Dropdown filters
    ["filterDifficulty", "filterPlatform", "filterPattern"].forEach((id) => {
      document.getElementById(id).addEventListener("change", renderLedger);
    });
    document.getElementById("clearFiltersBtn").addEventListener("click", resetFilters);

    renderMotivationQuote();
    loadUser();
    loadProblems();
  }

  return { init };
})();

document.addEventListener("DOMContentLoaded", () => {
  window.CoProT.dashboard.init();
});
