/* =========================================================
   CoProT — First-Time Interactive Chart Walkthrough
   Highlights each KPI/chart section in sequence with a
   spotlight ring and clear explanation popover.
   ========================================================= */

window.CoProT = window.CoProT || {};

window.CoProT.tour = (function () {
  const STORAGE_KEY = "coprot-tour-done-v1";

  const STEPS = [
    {
      selector: ".kpi-grid",
      title: "Quick Snapshot",
      body: "See your total solved problems, unique universal patterns, average attempts, and the exact pattern that needs revision next.",
      tip: "Watch 'Focus next' — it always picks your highest-attempt pattern."
    },
    {
      selector: "#chartDifficultyCard",
      title: "Difficulty Split",
      body: "Tracks your balance across Easy, Medium, and Hard problems using calm status colors so gaps stand out immediately.",
      tip: "Hover any slice for avg tries, or click to filter the ledger below."
    },
    {
      selector: "#chartPatternsCard",
      title: "Avg Tries by Pattern",
      body: "Ranks every universal pattern by average attempts needed. The longest bars show which techniques slow you down most.",
      tip: "Use this before interviews to pick what to practice first."
    },
    {
      selector: "#chartPlatformsCard",
      title: "By Platform",
      body: "Shows how your practice is distributed across platforms like LeetCode, Codeforces, GFG, or AtCoder.",
      tip: "Click any column to show only problems from that platform."
    },
    {
      selector: "#chartHeatmapCard",
      title: "12-Week Consistency",
      body: "Tracks your daily habit over the last 84 days. Brighter teal squares mean more problems solved on that date.",
      tip: "Hover any day square for the exact date and solve count."
    },
    {
      selector: "#chartScoreCard",
      title: "Performance Score (vs Last 7 Days)",
      body: "Scores today from 0–100 across Volume (40), Efficiency (35), and Quality (25), then compares it against your last 7 days.",
      tip: "Hover the ring, bars, or 7-day trend dots to inspect every number."
    }
  ];

  let activeIndex = -1;
  let overlayEl = null;
  let spotEl = null;
  let cardEl = null;

  function ensureElements() {
    if (overlayEl) return true;
    overlayEl = document.getElementById("tourOverlay");
    spotEl = document.getElementById("tourSpotlight");
    cardEl = document.getElementById("tourCard");
    return Boolean(overlayEl && spotEl && cardEl);
  }

  function hasSeenTour() {
    try {
      return localStorage.getItem(STORAGE_KEY) === "1";
    } catch (_) {
      return true;
    }
  }

  function markSeen() {
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch (_) {
      // Ignore storage errors
    }
  }

  function positionStep() {
    if (activeIndex < 0 || activeIndex >= STEPS.length) return;
    const step = STEPS[activeIndex];
    const target = document.querySelector(step.selector);
    if (!target || target.offsetParent === null) return;

    const r = target.getBoundingClientRect();
    const pad = 6;

    spotEl.style.left = `${Math.max(4, r.left - pad)}px`;
    spotEl.style.top = `${Math.max(4, r.top - pad)}px`;
    spotEl.style.width = `${Math.min(window.innerWidth - 8, r.width + pad * 2)}px`;
    spotEl.style.height = `${r.height + pad * 2}px`;

    // Position popover cleanly below or above the spotlighted element
    const cardW = Math.min(340, window.innerWidth - 24);
    cardEl.style.width = `${cardW}px`;

    const cardRect = cardEl.getBoundingClientRect();
    const spaceBelow = window.innerHeight - r.bottom;
    let top;
    if (spaceBelow >= cardRect.height + 22) {
      top = r.bottom + 14;
    } else if (r.top >= cardRect.height + 22) {
      top = r.top - cardRect.height - 14;
    } else {
      top = Math.max(12, window.innerHeight - cardRect.height - 12);
    }

    let left = r.left + r.width / 2 - cardW / 2;
    left = Math.max(12, Math.min(left, window.innerWidth - cardW - 12));

    cardEl.style.left = `${left}px`;
    cardEl.style.top = `${top}px`;
  }

  function renderStep() {
    if (!ensureElements()) return;
    const step = STEPS[activeIndex];
    const target = document.querySelector(step.selector);

    if (!target || target.offsetParent === null) {
      // Skip hidden cards cleanly
      if (activeIndex < STEPS.length - 1) {
        activeIndex++;
        renderStep();
      } else {
        endTour();
      }
      return;
    }

    document.getElementById("tourStepBadge").textContent = `Step ${activeIndex + 1} of ${STEPS.length}`;
    document.getElementById("tourTitle").textContent = step.title;
    document.getElementById("tourBody").textContent = step.body;
    document.getElementById("tourTip").textContent = step.tip;

    const prevBtn = document.getElementById("tourPrevBtn");
    const nextBtn = document.getElementById("tourNextBtn");
    prevBtn.style.visibility = activeIndex === 0 ? "hidden" : "visible";
    nextBtn.textContent = activeIndex === STEPS.length - 1 ? "Done" : "Next →";

    const dotsWrap = document.getElementById("tourDots");
    dotsWrap.innerHTML = STEPS.map(
      (_, i) => `<span class="tour-dot${i === activeIndex ? " is-active" : i < activeIndex ? " is-done" : ""}"></span>`
    ).join("");

    target.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(positionStep, 260);
    positionStep();
  }

  function start(force = false) {
    if (!ensureElements()) return;
    const chartsGrid = document.getElementById("chartsGrid");
    if (!force && hasSeenTour()) return;
    if (chartsGrid && chartsGrid.style.display === "none") {
      if (force && window.CoProT.ui && window.CoProT.ui.toast) {
        window.CoProT.ui.toast("Add 1 problem first to unlock chart walkthrough");
      }
      return;
    }

    activeIndex = 0;
    overlayEl.classList.add("is-open");
    renderStep();
  }

  function endTour() {
    if (!ensureElements()) return;
    activeIndex = -1;
    overlayEl.classList.remove("is-open");
    markSeen();
  }

  function next() {
    if (activeIndex < STEPS.length - 1) {
      activeIndex++;
      renderStep();
    } else {
      endTour();
    }
  }

  function prev() {
    if (activeIndex > 0) {
      activeIndex--;
      renderStep();
    }
  }

  function init() {
    if (!ensureElements()) return;

    document.getElementById("tourSkipBtn").addEventListener("click", endTour);
    document.getElementById("tourPrevBtn").addEventListener("click", prev);
    document.getElementById("tourNextBtn").addEventListener("click", next);

    const triggerBtn = document.getElementById("startTourBtn");
    if (triggerBtn) {
      triggerBtn.addEventListener("click", () => start(true));
    }

    overlayEl.addEventListener("click", (e) => {
      if (e.target === overlayEl) endTour();
    });

    window.addEventListener("resize", positionStep);
    window.addEventListener("scroll", positionStep, true);
    document.addEventListener("keydown", (e) => {
      if (activeIndex < 0) return;
      if (e.key === "Escape") endTour();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
    });
  }

  return { init, start };
})();

document.addEventListener("DOMContentLoaded", () => {
  window.CoProT.tour.init();
});
