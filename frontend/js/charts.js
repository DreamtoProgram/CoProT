/* =========================================================
   CoProT — Interactive Dashboard Analytics Charts (Pure SVG)
   Builds 3 live charts from real user problem data with
   smooth hover highlights, floating tooltip & click-to-filter.
   ========================================================= */

window.CoProT = window.CoProT || {};

window.CoProT.charts = (function () {
  let tooltipEl = null;

  const esc = (v) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  function ensureTooltip() {
    if (!tooltipEl) {
      tooltipEl = document.getElementById("chartTooltip");
    }
    return tooltipEl;
  }

  function showTooltip(event, html) {
    const tip = ensureTooltip();
    if (!tip) return;
    tip.innerHTML = html;
    tip.classList.add("is-visible");
    positionTooltip(event);
  }

  function positionTooltip(event) {
    const tip = ensureTooltip();
    if (!tip || !tip.classList.contains("is-visible")) return;
    const pad = 14;
    const rect = tip.getBoundingClientRect();
    let left = event.clientX + pad;
    let top = event.clientY - rect.height - 10;

    if (left + rect.width > window.innerWidth - 10) {
      left = event.clientX - rect.width - pad;
    }
    if (top < 10) {
      top = event.clientY + pad;
    }

    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  }

  function hideTooltip() {
    const tip = ensureTooltip();
    if (!tip) return;
    tip.classList.remove("is-visible");
  }

  // Trigger dashboard filter dropdown smoothly when clicking a chart segment
  function applyDashboardFilter(selectId, value) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    sel.value = sel.value === value ? "" : value;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
    const ledger = document.querySelector(".ledger-shell");
    if (ledger) ledger.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  /* ---------------------------------------------------------
     Chart 1: Difficulty Breakdown (Interactive SVG Donut)
     --------------------------------------------------------- */
  function renderDifficultyChart(problems) {
    const mount = document.getElementById("chartDifficulty");
    if (!mount) return;

    const order = [
      { key: "Easy",   color: "var(--success)" },
      { key: "Medium", color: "var(--warning)" },
      { key: "Hard",   color: "var(--error)" }
    ];

    const stats = order.map((item) => {
      const subset = problems.filter((p) => p.difficulty === item.key);
      const count = subset.length;
      const sumTries = subset.reduce((s, p) => s + Math.max(1, Number(p.attempts) || 1), 0);
      const avg = count > 0 ? sumTries / count : 0;
      const pct = problems.length > 0 ? (count / problems.length) * 100 : 0;
      return { ...item, count, avg, pct };
    });

    const radius = 52;
    const circ = 2 * Math.PI * radius;
    let offset = 0;

    const slicesSvg = stats
      .filter((s) => s.count > 0)
      .map((s) => {
        const len = (s.count / problems.length) * circ;
        const dash = `${len.toFixed(2)} ${(circ - len).toFixed(2)}`;
        const curOffset = offset;
        offset += len;
        return `
          <circle
            class="donut-slice"
            data-diff="${esc(s.key)}"
            cx="72" cy="72" r="${radius}"
            fill="none"
            stroke="${s.color}"
            stroke-width="16"
            stroke-dasharray="${dash}"
            stroke-dashoffset="${(-curOffset).toFixed(2)}"
            transform="rotate(-90 72 72)"
          />
        `;
      })
      .join("");

    const legendHtml = stats
      .map(
        (s) => `
          <button type="button" class="chart-legend-row" data-diff="${esc(s.key)}">
            <span class="chart-legend-left">
              <span class="chart-swatch" style="background: ${s.color};"></span>
              <span>${esc(s.key)}</span>
            </span>
            <span class="chart-legend-val">${s.count} <span class="txt-muted">(${Math.round(s.pct)}%)</span></span>
          </button>
        `
      )
      .join("");

    mount.innerHTML = `
      <div class="donut-layout">
        <div class="donut-wrap">
          <svg viewBox="0 0 144 144" class="donut-svg" role="img" aria-label="Difficulty breakdown donut chart">
            <circle cx="72" cy="72" r="${radius}" fill="none" stroke="var(--border)" stroke-width="16" opacity="0.45" />
            ${slicesSvg}
          </svg>
          <div class="donut-center">
            <span id="donutCenterVal" class="donut-center-val">${problems.length}</span>
            <span id="donutCenterLbl" class="donut-center-lbl">total</span>
          </div>
        </div>
        <div class="chart-legend">${legendHtml}</div>
      </div>
    `;

    const centerVal = document.getElementById("donutCenterVal");
    const centerLbl = document.getElementById("donutCenterLbl");
    const allSlices = Array.from(mount.querySelectorAll(".donut-slice"));
    const allLegend = Array.from(mount.querySelectorAll(".chart-legend-row"));

    function highlight(key, event) {
      const s = stats.find((x) => x.key === key);
      if (!s) return;

      allSlices.forEach((el) => {
        const match = el.getAttribute("data-diff") === key;
        el.classList.toggle("is-active", match);
        el.classList.toggle("is-dimmed", !match);
      });
      allLegend.forEach((el) => {
        el.classList.toggle("is-active", el.getAttribute("data-diff") === key);
      });

      centerVal.textContent = String(s.count);
      centerLbl.textContent = s.key;

      if (event) {
        showTooltip(
          event,
          `<div class="tip-title">${esc(s.key)}</div>
           <div class="tip-row"><span>Problems</span><strong>${s.count} (${Math.round(s.pct)}%)</strong></div>
           <div class="tip-row"><span>Avg tries</span><strong>${s.count ? s.avg.toFixed(1) + "×" : "—"}</strong></div>`
        );
      }
    }

    function clearHighlight() {
      allSlices.forEach((el) => el.classList.remove("is-active", "is-dimmed"));
      allLegend.forEach((el) => el.classList.remove("is-active"));
      centerVal.textContent = String(problems.length);
      centerLbl.textContent = "total";
      hideTooltip();
    }

    [...allSlices, ...allLegend].forEach((el) => {
      const key = el.getAttribute("data-diff");
      el.addEventListener("pointerenter", (e) => highlight(key, e));
      el.addEventListener("pointermove", positionTooltip);
      el.addEventListener("pointerleave", clearHighlight);
      el.addEventListener("click", () => applyDashboardFilter("filterDifficulty", key));
    });
  }

  /* ---------------------------------------------------------
     Chart 2: Avg Attempts by Pattern (Horizontal Bar Chart)
     --------------------------------------------------------- */
  function renderPatternChart(problems) {
    const mount = document.getElementById("chartPatterns");
    if (!mount) return;

    const map = new Map();
    problems.forEach((p) => {
      const isPatterned = p.has_universal_pattern && p.pattern_name && p.pattern_name.trim();
      const label = isPatterned ? p.pattern_name.trim() : "No pattern";
      const filterVal = isPatterned ? p.pattern_name.trim() : "__none__";
      const tries = Math.max(1, Number(p.attempts) || 1);

      const prev = map.get(label) || { label, filterVal, sum: 0, count: 0, isPatterned };
      map.set(label, { ...prev, sum: prev.sum + tries, count: prev.count + 1 });
    });

    const rows = Array.from(map.values())
      .map((r) => ({ ...r, avg: r.sum / r.count }))
      .sort((a, b) => b.avg - a.avg || b.count - a.count)
      .slice(0, 5);

    const maxAvg = Math.max(...rows.map((r) => r.avg), 1);

    mount.innerHTML = `<div class="hbar-list">${rows
      .map((r, i) => {
        const pct = Math.max(10, Math.round((r.avg / maxAvg) * 100));
        // Consistent palette: teal = smooth, indigo = moderate, coral = needs review
        const barColor =
          r.avg >= 3.5 ? "var(--error)" : r.avg >= 2 ? "var(--primary)" : "var(--accent)";
        return `
          <button type="button" class="hbar-row" data-pidx="${i}">
            <div class="hbar-head">
              <span class="hbar-name">${r.isPatterned ? "✦ " : ""}${esc(r.label)}</span>
              <span class="hbar-meta font-mono" style="color: ${barColor};">${r.avg.toFixed(1)}×</span>
            </div>
            <div class="hbar-track">
              <div class="hbar-fill" style="width: ${pct}%; background: ${barColor};"></div>
            </div>
          </button>
        `;
      })
      .join("")}</div>`;

    mount.querySelectorAll(".hbar-row").forEach((btn) => {
      const r = rows[Number(btn.getAttribute("data-pidx"))];
      btn.addEventListener("pointerenter", (e) => {
        showTooltip(
          e,
          `<div class="tip-title">${r.isPatterned ? "✦ " : ""}${esc(r.label)}</div>
           <div class="tip-row"><span>Avg tries</span><strong>${r.avg.toFixed(1)}×</strong></div>
           <div class="tip-row"><span>Problems</span><strong>${r.count}</strong></div>
           <div class="tip-row"><span>Total tries</span><strong>${r.sum}</strong></div>`
        );
      });
      btn.addEventListener("pointermove", positionTooltip);
      btn.addEventListener("pointerleave", hideTooltip);
      btn.addEventListener("click", () => applyDashboardFilter("filterPattern", r.filterVal));
    });
  }

  /* ---------------------------------------------------------
     Chart 3: Problems by Platform (Interactive Column Chart)
     --------------------------------------------------------- */
  function renderPlatformChart(problems) {
    const mount = document.getElementById("chartPlatforms");
    if (!mount) return;

    const map = new Map();
    problems.forEach((p) => {
      const name = (p.platform || "Other").trim() || "Other";
      const tries = Math.max(1, Number(p.attempts) || 1);
      const prev = map.get(name) || { name, count: 0, sum: 0 };
      map.set(name, { name, count: prev.count + 1, sum: prev.sum + tries });
    });

    const cols = Array.from(map.values())
      .map((c) => ({
        ...c,
        avg: c.sum / c.count,
        pct: problems.length > 0 ? (c.count / problems.length) * 100 : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const maxCount = Math.max(...cols.map((c) => c.count), 1);
    // Single-hue indigo opacity ramp (no rainbow clutter)
    const opacities = [1, 0.78, 0.6, 0.46, 0.34, 0.24];

    mount.innerHTML = `<div class="vbar-grid">${cols
      .map((c, i) => {
        const heightPct = Math.max(14, Math.round((c.count / maxCount) * 100));
        const op = opacities[i % opacities.length];
        const shortName = c.name.length > 10 ? c.name.slice(0, 9) + "…" : c.name;
        return `
          <button type="button" class="vbar-col" data-cidx="${i}" title="${esc(c.name)}">
            <span class="vbar-count font-mono">${c.count}</span>
            <div class="vbar-track">
              <div class="vbar-fill" style="height: ${heightPct}%; background: var(--primary); opacity: ${op};"></div>
            </div>
            <span class="vbar-label">${esc(shortName)}</span>
          </button>
        `;
      })
      .join("")}</div>`;

    mount.querySelectorAll(".vbar-col").forEach((btn) => {
      const c = cols[Number(btn.getAttribute("data-cidx"))];
      btn.addEventListener("pointerenter", (e) => {
        showTooltip(
          e,
          `<div class="tip-title">${esc(c.name)}</div>
           <div class="tip-row"><span>Solved</span><strong>${c.count} (${Math.round(c.pct)}%)</strong></div>
           <div class="tip-row"><span>Avg tries</span><strong>${c.avg.toFixed(1)}×</strong></div>`
        );
      });
      btn.addEventListener("pointermove", positionTooltip);
      btn.addEventListener("pointerleave", hideTooltip);
      btn.addEventListener("click", () => applyDashboardFilter("filterPlatform", c.name));
    });
  }

  /* ---------------------------------------------------------
     Helper: Local ISO date string YYYY-MM-DD
     --------------------------------------------------------- */
  function toIsoDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  /* ---------------------------------------------------------
     Chart 4: Consistency Heatmap (Last 12 Weeks / 84 Days)
     --------------------------------------------------------- */
  function renderHeatmapChart(problems) {
    const mount = document.getElementById("chartHeatmap");
    const summaryEl = document.getElementById("streakSummary");
    if (!mount) return;

    const countsByDate = new Map();
    problems.forEach((p) => {
      if (!p.solved_date) return;
      const key = String(p.solved_date).slice(0, 10);
      countsByDate.set(key, (countsByDate.get(key) || 0) + 1);
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = toIsoDate(today);

    // Build 84 days ending today (12 weeks × 7 days)
    const days = [];
    for (let i = 83; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = toIsoDate(d);
      days.push({
        iso,
        count: countsByDate.get(iso) || 0,
        isToday: iso === todayStr,
        label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
      });
    }

    // Current streak (counting backward from today, allowing yesterday if today empty)
    let currentStreak = 0;
    let checkDate = new Date(today);
    if (!countsByDate.get(toIsoDate(checkDate))) {
      checkDate.setDate(checkDate.getDate() - 1);
    }
    while (countsByDate.get(toIsoDate(checkDate))) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    }

    // Active days within last 84 days
    const activeDays = days.filter((d) => d.count > 0).length;

    if (summaryEl) {
      summaryEl.innerHTML = `<span>Streak: <strong>${currentStreak}d</strong></span><span>Active: <strong>${activeDays}d</strong></span>`;
    }

    const levelClass = (c) => {
      if (c === 0) return "";
      if (c === 1) return "hm-l1";
      if (c === 2) return "hm-l2";
      if (c === 3) return "hm-l3";
      return "hm-l4";
    };

    const cellsHtml = days
      .map(
        (d, i) =>
          `<button type="button" class="hm-cell ${levelClass(d.count)}${d.isToday ? " is-today" : ""}" data-hidx="${i}" aria-label="${esc(d.iso)}: ${d.count} solved"></button>`
      )
      .join("");

    mount.innerHTML = `
      <div class="heatmap-wrap">
        <div class="heatmap-grid">${cellsHtml}</div>
        <div class="heatmap-footer">
          <span>${esc(days[0].label)} → Today</span>
          <span class="heatmap-legend">
            <span>Less</span>
            <span class="hm-cell"></span>
            <span class="hm-cell hm-l1"></span>
            <span class="hm-cell hm-l2"></span>
            <span class="hm-cell hm-l3"></span>
            <span class="hm-cell hm-l4"></span>
            <span>More</span>
          </span>
        </div>
      </div>
    `;

    mount.querySelectorAll(".hm-cell[data-hidx]").forEach((btn) => {
      const d = days[Number(btn.getAttribute("data-hidx"))];
      btn.addEventListener("pointerenter", (e) => {
        const solvedText =
          d.count === 0 ? "No problems logged" : `${d.count} ${d.count === 1 ? "problem" : "problems"} solved`;
        showTooltip(
          e,
          `<div class="tip-title">${esc(d.iso)}${d.isToday ? " (Today)" : ""}</div>
           <div class="tip-row"><span>Activity</span><strong>${esc(solvedText)}</strong></div>`
        );
      });
      btn.addEventListener("pointermove", positionTooltip);
      btn.addEventListener("pointerleave", hideTooltip);
    });
  }

  /* ---------------------------------------------------------
     Chart 5: Performance Score (Today vs Last 7 Days)
     Transparent 0-100 score built from Volume, Efficiency &
     Pattern/Note Quality compared against previous 7 days.
     --------------------------------------------------------- */
  function renderPerformanceScore(problems) {
    const mount = document.getElementById("chartDaily");
    const summaryEl = document.getElementById("dailySummary");
    if (!mount) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = toIsoDate(today);

    const prev7Set = new Set();
    for (let i = 1; i <= 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      prev7Set.add(toIsoDate(d));
    }

    const todayList = problems.filter((p) => p.solved_date && String(p.solved_date).slice(0, 10) === todayStr);
    const prevList = problems.filter((p) => p.solved_date && prev7Set.has(String(p.solved_date).slice(0, 10)));

    const avgAttempts = (list) => {
      if (list.length === 0) return 0;
      return list.reduce((s, p) => s + Math.max(1, Number(p.attempts) || 1), 0) / list.length;
    };

    const qualityRate = (list) => {
      if (list.length === 0) return 0;
      const pts = list.reduce((s, p) => {
        const hasPat = p.has_universal_pattern && p.pattern_name && p.pattern_name.trim() ? 0.6 : 0;
        const hasNote = p.notes && p.notes.trim() ? 0.4 : 0;
        return s + hasPat + hasNote;
      }, 0);
      return pts / list.length; // 0..1
    };

    // Baseline (previous 7 days)
    const prevDailyAvg = prevList.length / 7;
    const prevActiveDays = new Set(prevList.map((p) => String(p.solved_date).slice(0, 10))).size;
    const fallbackAvgTries = avgAttempts(problems) || 2.0;
    const prevAvgTries = prevList.length > 0 ? avgAttempts(prevList) : fallbackAvgTries;
    const prevQuality = prevList.length > 0 ? qualityRate(prevList) : qualityRate(problems);

    // 7-day baseline score (0..100) for fair apples-to-apples delta
    const baseVolumePts = Math.min(40, (prevActiveDays / 7) * 40);
    const baseEffPts = prevList.length > 0 ? Math.min(35, Math.max(12, 35 - (prevAvgTries - 1) * 6)) : 18;
    const baseQualPts = Math.round(prevQuality * 25);
    const baselineScore = Math.round(baseVolumePts + baseEffPts + baseQualPts);

    // Today's live prediction score (0..100)
    let volPts = 0;
    let effPts = 0;
    let qualPts = 0;
    let todayScore = 0;
    let todayAvgTries = 0;
    let todayQuality = 0;

    if (todayList.length > 0) {
      // 1. Volume vs 7-day daily average (max 40)
      const targetPerDay = Math.max(1, prevDailyAvg);
      volPts = Math.min(40, Math.round((todayList.length / targetPerDay) * 32));
      if (todayList.length >= prevDailyAvg && prevDailyAvg > 0) volPts = Math.max(volPts, 34);
      if (todayList.length >= Math.max(2, prevDailyAvg * 1.25)) volPts = 40;

      // 2. Attempt efficiency vs 7-day avg tries (max 35)
      todayAvgTries = avgAttempts(todayList);
      const effRatio = prevAvgTries / Math.max(1, todayAvgTries);
      effPts = Math.min(35, Math.max(8, Math.round(effRatio * 26)));

      // 3. Pattern + notes quality (max 25)
      todayQuality = qualityRate(todayList);
      qualPts = Math.round(todayQuality * 25);

      todayScore = Math.min(100, volPts + effPts + qualPts);
    }

    const delta = todayScore - baselineScore;
    const status =
      todayList.length === 0
        ? { label: "Idle today", color: "var(--muted)", tip: "Log 1 problem today to beat your 7-day pace." }
        : todayScore >= 80
        ? { label: "Peak", color: "var(--success)", tip: "Ahead of your 7-day pace — strong focus today." }
        : todayScore >= 55
        ? { label: "Steady", color: "var(--accent)", tip: "Solid momentum — add a note or pattern for extra points." }
        : { label: "Warming up", color: "var(--warning)", tip: "Good start — one more clean solve pushes you ahead." };

    const deltaBadgeClass =
      todayList.length === 0
        ? "score-delta-neutral"
        : delta > 0
        ? "score-delta-up"
        : delta < 0
        ? "score-delta-down"
        : "score-delta-neutral";

    const deltaText =
      todayList.length === 0
        ? `7d avg: ${baselineScore}`
        : delta > 0
        ? `▲ +${delta} vs 7d`
        : delta < 0
        ? `▼ ${delta} vs 7d`
        : `● Same as 7d`;

    if (summaryEl) {
      summaryEl.innerHTML = `<span class="score-delta ${deltaBadgeClass}">${esc(deltaText)}</span>`;
    }

    const radius = 38;
    const circ = 2 * Math.PI * radius;
    const dashOffset = circ * (1 - todayScore / 100);

    const factors = [
      {
        name: "Volume",
        pts: volPts,
        max: 40,
        color: "var(--primary)",
        detail: `Today: ${todayList.length} solved · 7d avg: ${prevDailyAvg.toFixed(1)}/day`
      },
      {
        name: "Efficiency",
        pts: effPts,
        max: 35,
        color: "var(--accent)",
        detail: todayList.length
          ? `Today: ${todayAvgTries.toFixed(1)}× avg · 7d avg: ${prevAvgTries.toFixed(1)}×`
          : `7d avg: ${prevAvgTries.toFixed(1)}× tries (no solves today)`
      },
      {
        name: "Quality",
        pts: qualPts,
        max: 25,
        color: "var(--success)",
        detail: todayList.length
          ? `Pattern + note score: ${Math.round(todayQuality * 100)}%`
          : `Flag pattern & add note when logging`
      }
    ];

    // Build 7-day daily score trend (D-6 -> Today) to fill the visual sparkline
    const trendDays = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = toIsoDate(d);
      const dayItems = problems.filter((p) => p.solved_date && String(p.solved_date).slice(0, 10) === iso);
      let dScore = 0;
      if (dayItems.length > 0) {
        const dVol = Math.min(40, Math.round((dayItems.length / Math.max(1, prevDailyAvg)) * 32));
        const dEff = Math.min(35, Math.max(8, Math.round((prevAvgTries / Math.max(1, avgAttempts(dayItems))) * 26)));
        const dQual = Math.round(qualityRate(dayItems) * 25);
        dScore = Math.min(100, dVol + dEff + dQual);
      }
      trendDays.push({
        iso,
        short: i === 0 ? "Now" : d.toLocaleDateString("en-US", { weekday: "narrow" }),
        full: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        count: dayItems.length,
        score: dScore,
        isToday: i === 0
      });
    }

    const svgW = 280;
    const svgH = 54;
    const padX = 14;
    const padY = 8;
    const stepX = (svgW - padX * 2) / 6;
    const pts = trendDays.map((td, idx) => ({
      x: padX + idx * stepX,
      y: svgH - padY - (td.score / 100) * (svgH - padY * 2),
      ...td
    }));
    const linePath = pts.map((pt, idx) => `${idx === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
    const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${svgH} L${pts[0].x.toFixed(1)},${svgH} Z`;
    const baselineY = (svgH - padY - (baselineScore / 100) * (svgH - padY * 2)).toFixed(1);

    const todayPatternPct = todayList.length
      ? Math.round((todayList.filter((p) => p.has_universal_pattern && p.pattern_name).length / todayList.length) * 100)
      : 0;
    const prevPatternPct = prevList.length
      ? Math.round((prevList.filter((p) => p.has_universal_pattern && p.pattern_name).length / prevList.length) * 100)
      : Math.round((problems.filter((p) => p.has_universal_pattern && p.pattern_name).length / problems.length) * 100);

    mount.innerHTML = `
      <div class="score-layout">
        <button type="button" class="score-ring-btn" id="scoreRingTrigger" aria-label="Today's score ${todayScore} out of 100 compared to last 7 days baseline ${baselineScore}">
          <svg viewBox="0 0 100 100" class="score-svg">
            <circle cx="50" cy="50" r="${radius}" fill="none" stroke="var(--border)" stroke-width="10" opacity="0.5" />
            <circle
              cx="50" cy="50" r="${radius}"
              fill="none"
              stroke="${status.color}"
              stroke-width="10"
              stroke-linecap="round"
              stroke-dasharray="${circ.toFixed(2)}"
              stroke-dashoffset="${dashOffset.toFixed(2)}"
              transform="rotate(-90 50 50)"
              class="score-ring-fill"
            />
          </svg>
          <div class="score-ring-center">
            <span class="score-num font-mono">${todayScore}</span>
            <span class="score-sub">${esc(status.label)}</span>
          </div>
        </button>

        <div class="score-factors">
          ${factors
            .map((f, i) => {
              const pct = Math.round((f.pts / f.max) * 100);
              return `
                <button type="button" class="score-factor-row" data-fidx="${i}">
                  <div class="hbar-head">
                    <span class="hbar-name">${esc(f.name)}</span>
                    <span class="font-mono" style="color: ${f.color}; font-weight: 700;">${f.pts}/${f.max}</span>
                  </div>
                  <div class="hbar-track">
                    <div class="hbar-fill" style="width: ${pct}%; background: ${f.color};"></div>
                  </div>
                </button>
              `;
            })
            .join("")}
        </div>
      </div>

      <div class="score-compare-strip">
        <div class="score-mini-box">
          <span class="score-mini-lbl">Solves</span>
          <span class="score-mini-val">${todayList.length}</span>
          <span class="score-mini-base">7d: ${prevDailyAvg.toFixed(1)}/d</span>
        </div>
        <div class="score-mini-box">
          <span class="score-mini-lbl">Avg tries</span>
          <span class="score-mini-val">${todayList.length ? todayAvgTries.toFixed(1) + "×" : "—"}</span>
          <span class="score-mini-base">7d: ${prevAvgTries.toFixed(1)}×</span>
        </div>
        <div class="score-mini-box">
          <span class="score-mini-lbl">Pattern %</span>
          <span class="score-mini-val">${todayList.length ? todayPatternPct + "%" : "—"}</span>
          <span class="score-mini-base">7d: ${prevPatternPct}%</span>
        </div>
      </div>

      <div class="score-spark-wrap">
        <div class="score-spark-head">
          <span>7-Day Score Trend</span>
          <span>Target: ${baselineScore}</span>
        </div>
        <svg viewBox="0 0 ${svgW} ${svgH}" class="score-spark-svg" role="img" aria-label="7-day performance score trend sparkline">
          <defs>
            <linearGradient id="scoreAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.28" />
              <stop offset="100%" stop-color="var(--accent)" stop-opacity="0" />
            </linearGradient>
          </defs>
          <line x1="${padX}" y1="${baselineY}" x2="${svgW - padX}" y2="${baselineY}" stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 4" opacity="0.45" />
          <path d="${areaPath}" fill="url(#scoreAreaGrad)" />
          <path d="${linePath}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          ${pts
            .map(
              (pt, idx) =>
                `<circle class="score-spark-dot" data-tidx="${idx}" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${pt.isToday ? 4.5 : 3.5}" fill="${pt.isToday ? "var(--accent)" : "var(--bg)"}" stroke="${pt.isToday ? "var(--fg)" : "var(--accent)"}" stroke-width="2" />`
            )
            .join("")}
        </svg>
        <div class="score-spark-days">
          ${trendDays.map((td) => `<span class="${td.isToday ? "is-today" : ""}">${esc(td.short)}</span>`).join("")}
        </div>
      </div>

      <p class="score-caption">${esc(status.tip)}</p>
    `;

    // Hover tooltip on sparkline dots
    mount.querySelectorAll(".score-spark-dot").forEach((dot) => {
      const td = trendDays[Number(dot.getAttribute("data-tidx"))];
      dot.addEventListener("pointerenter", (e) => {
        showTooltip(
          e,
          `<div class="tip-title">${esc(td.full)}${td.isToday ? " (Today)" : ""}</div>
           <div class="tip-row"><span>Score</span><strong>${td.score}/100</strong></div>
           <div class="tip-row"><span>Solved</span><strong>${td.count}</strong></div>`
        );
      });
      dot.addEventListener("pointermove", positionTooltip);
      dot.addEventListener("pointerleave", hideTooltip);
    });

    // Hover tooltip on main ring
    const ringBtn = document.getElementById("scoreRingTrigger");
    if (ringBtn) {
      ringBtn.addEventListener("pointerenter", (e) => {
        showTooltip(
          e,
          `<div class="tip-title">Today vs Last 7 Days</div>
           <div class="tip-row"><span>Today's score</span><strong>${todayScore}/100</strong></div>
           <div class="tip-row"><span>7d baseline</span><strong>${baselineScore}/100</strong></div>
           <div class="tip-row"><span>7d solves</span><strong>${prevList.length} (${prevActiveDays}/7 days)</strong></div>`
        );
      });
      ringBtn.addEventListener("pointermove", positionTooltip);
      ringBtn.addEventListener("pointerleave", hideTooltip);
    }

    // Hover tooltips on each factor bar
    mount.querySelectorAll(".score-factor-row").forEach((btn) => {
      const f = factors[Number(btn.getAttribute("data-fidx"))];
      btn.addEventListener("pointerenter", (e) => {
        showTooltip(
          e,
          `<div class="tip-title">${esc(f.name)} (${f.pts}/${f.max})</div>
           <div class="tip-row"><span>${esc(f.detail)}</span></div>`
        );
      });
      btn.addEventListener("pointermove", positionTooltip);
      btn.addEventListener("pointerleave", hideTooltip);
    });
  }

  function renderAll(problems) {
    const grid = document.getElementById("chartsGrid");
    if (!grid) return;

    if (!Array.isArray(problems) || problems.length === 0) {
      grid.style.display = "none";
      hideTooltip();
      return;
    }

    grid.style.display = "flex";
    renderDifficultyChart(problems);
    renderPatternChart(problems);
    renderPlatformChart(problems);
    renderHeatmapChart(problems);
    renderPerformanceScore(problems);
  }

  return { renderAll };
})();
