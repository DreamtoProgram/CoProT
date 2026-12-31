/* =========================================================
   CoProT — 4-Scene Flat-Vector Journey Animation Engine
   Drives Scene 1 (Grind) -> Scene 2 (Stuck) -> Scene 3 (Log)
   -> Scene 4 (Master) with match-cut flying problem cards.
   ========================================================= */

window.CoProT = window.CoProT || {};

window.CoProT.journey = (function () {
  const DURATION = 16.5;
  const CHAPTERS = [
    { start: 0.0,  end: 4.0,  dot: "#fbbf24", badge: "Scene 1 / 4 · Grinding", cap: "Solve problems across LeetCode, Codeforces, GFG & AtCoder" },
    { start: 4.0,  end: 8.0,  dot: "#ef476f", badge: "Scene 2 / 4 · Stuck",    cap: "Without tracking, you forget the trick & repeat the same tries" },
    { start: 8.0,  end: 12.2, dot: "#818cf8", badge: "Scene 3 / 4 · Logging",  cap: "Snap every problem into CoProT with pattern, attempts & note" },
    { start: 12.2, end: 16.5, dot: "#2dd4bf", badge: "Scene 4 / 4 · Mastery",  cap: "Analyze overall performance & focus on patterns that need work" }
  ];

  const PROB_TITLE = "Sliding Window Max";
  const S4_BAR_HEIGHTS = [32, 52, 44, 72, 62];
  const DONUT_LEN = 2 * Math.PI * 38;

  const CARD_POS = {
    s1: [
      { x: 102, y: 82,  r: -3, s: 0.92 },
      { x: 256, y: 74,  r: 2,  s: 0.92 },
      { x: 472, y: 128, r: -2, s: 0.92 },
      { x: 566, y: 196, r: 3,  s: 0.92 }
    ],
    s2: [
      { x: 112, y: 92,  r: -11, s: 1.0 },
      { x: 586, y: 88,  r: 10,  s: 1.0 },
      { x: 124, y: 204, r: 8,   s: 0.96 },
      { x: 574, y: 202, r: -9,  s: 0.96 }
    ],
    s3: [
      { x: 360, y: 146, r: 0, s: 0.35 },
      { x: 360, y: 146, r: 0, s: 0.35 },
      { x: 360, y: 146, r: 0, s: 0.35 },
      { x: 360, y: 146, r: 0, s: 0.35 }
    ]
  };

  let t = 0;
  let playing = true;
  let isVisible = true;
  let lastTs = null;
  let rafId = null;
  let els = null;
  let trendLen = 1;

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  const easeIO = (x) => { const v = clamp(x); return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const easeBack = (x) => { const v = clamp(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(v - 1, 3) + c * Math.pow(v - 1, 2); };

  function cacheElements() {
    const id = (name) => document.getElementById(name);
    els = {
      root: id("heroJourneyView"),
      ambientBg: id("jAmbientBg"),
      groundRibbon: id("jGroundRibbon"),
      scene1: id("jScene1"),
      scene2: id("jScene2"),
      scene3: id("jScene3"),
      scene4: id("jScene4"),
      // Scene 1
      s1Arm: id("jS1Arm"),
      s1Head: id("jS1Head"),
      clockMin: id("jClockMin"),
      clockHr: id("jClockHr"),
      scrap1: id("jScrap1"),
      scrap2: id("jScrap2"),
      // Scene 2
      s2Bubble: id("jS2Bubble"),
      s2ArmL: id("jS2ArmL"),
      s2ArmR: id("jS2ArmR"),
      s2Mug: id("jS2Mug"),
      qMark1: id("jQMark1"),
      qMark2: id("jQMark2"),
      tangleLines: id("jTangleLines"),
      // Scene 3
      s3Ring: id("jS3Ring"),
      s3Modal: id("jS3Modal"),
      s3FieldProb: id("jS3FieldProb"),
      s3PatPill: id("jS3PatPill"),
      s3PatTxt: id("jS3PatTxt"),
      s3Dots: [0, 1, 2, 3].map((i) => id("jS3d" + i)),
      s3AttemptNum: id("jS3AttemptNum"),
      s3NoteBar: id("jS3NoteBar"),
      s3SaveRect: id("jS3SaveRect"),
      s3SaveTxt: id("jS3SaveTxt"),
      s3Ripple: id("jS3Ripple"),
      s3Pen: id("jS3Pen"),
      s3CheckPop: id("jS3CheckPop"),
      // Scene 4
      s4Bubble: id("jS4Bubble"),
      s4Donut: id("jS4Donut"),
      s4Pct: id("jS4Pct"),
      s4Bars: [0, 1, 2, 3, 4].map((i) => id("jS4b" + i)),
      s4Trend: id("jS4Trend"),
      s4Sparks: id("jS4Sparks"),
      s4Steam: id("jS4Steam"),
      // Shared cards
      fc: [0, 1, 2, 3].map((i) => id("jFc" + i)),
      // Chrome / controls
      btnPlay: id("jBtnPlay"),
      btnReplay: id("jBtnReplay"),
      timeline: id("jTimeline"),
      clockTxt: id("jClockTxt"),
      chapterDot: id("jChapterDot"),
      chapterLabel: id("jChapterLabel"),
      capDot: id("jCapDot"),
      capText: id("jCapText"),
      chBtns: Array.from(document.querySelectorAll("[data-j-jump]")),
      segFills: Array.from(document.querySelectorAll(".journey-seg-fill"))
    };
  }

  function render(time) {
    if (!els || !els.scene1) return;

    const endFade = time > 15.95 ? 1 - clamp((time - 15.95) / 0.55) : 1;

    // Crossfade & slide weights across all 4 scenes
    const s1Out = easeIO((time - 3.65) / 0.65);
    const s2In  = easeIO((time - 3.75) / 0.65);
    const s2Out = easeIO((time - 7.65) / 0.65);
    const s3In  = easeIO((time - 7.75) / 0.65);
    const s3Out = easeIO((time - 11.8) / 0.65);
    const s4In  = easeIO((time - 11.9) / 0.65);

    const op1 = (time < 0.35 ? clamp(time / 0.35) : 1) * (1 - s1Out);
    const op2 = s2In * (1 - s2Out);
    const op3 = s3In * (1 - s3Out);
    const op4 = s4In * endFade;

    els.scene1.setAttribute("opacity", op1.toFixed(3));
    els.scene1.setAttribute("transform", `translate(${(-s1Out * 48).toFixed(1)}, 0)`);

    els.scene2.setAttribute("opacity", op2.toFixed(3));
    els.scene2.setAttribute("transform", `translate(${((1 - s2In) * 44 - s2Out * 44).toFixed(1)}, 0)`);

    els.scene3.setAttribute("opacity", op3.toFixed(3));
    const s3Scale = lerp(0.92, 1, easeBack(s3In)) * (1 - s3Out * 0.08);
    els.scene3.setAttribute("transform", `translate(${360 * (1 - s3Scale)}, ${166 * (1 - s3Scale)}) scale(${s3Scale.toFixed(3)})`);

    els.scene4.setAttribute("opacity", op4.toFixed(3));
    els.scene4.setAttribute("transform", `translate(${((1 - s4In) * 38).toFixed(1)}, 0)`);

    const ribbonOp = clamp(op1 + op2 + op4 * 0.9, 0, 0.85);
    els.groundRibbon.setAttribute("opacity", ribbonOp.toFixed(3));

    // Scene 1 motion
    els.s1Arm.setAttribute("transform", `translate(0, ${(Math.sin(time * 14) * 2.5).toFixed(1)})`);
    els.s1Head.setAttribute("transform", `translate(0, ${(Math.sin(time * 4) * 1.4).toFixed(1)})`);
    els.clockMin.setAttribute("transform", `rotate(${(time * 95).toFixed(1)})`);
    els.clockHr.setAttribute("transform", `rotate(${(time * 12).toFixed(1)})`);

    const sc1P = (time * 0.38) % 1;
    els.scrap1.setAttribute("transform", `translate(${(sc1P * 32).toFixed(1)}, ${(-sc1P * 48).toFixed(1)}) rotate(${(sc1P * 40).toFixed(1)})`);
    els.scrap1.setAttribute("opacity", String((1 - sc1P) * 0.8));

    const sc2P = (time * 0.32 + 0.5) % 1;
    els.scrap2.setAttribute("transform", `translate(${(sc2P * 26).toFixed(1)}, ${(-sc2P * 42).toFixed(1)}) rotate(${(-sc2P * 35).toFixed(1)})`);
    els.scrap2.setAttribute("opacity", String((1 - sc2P) * 0.75));

    // Scene 2 motion
    const panic = Math.sin(time * 7) * 5;
    els.s2ArmL.style.transform = `rotate(${panic.toFixed(1)}deg)`;
    els.s2ArmR.style.transform = `rotate(${(-panic).toFixed(1)}deg)`;
    els.s2Bubble.setAttribute("transform", `translate(360, ${(48 + Math.sin(time * 5) * 4).toFixed(1)}) rotate(${(-5 + Math.sin(time * 4) * 1.8).toFixed(1)})`);
    els.s2Mug.setAttribute("transform", `translate(292, ${(198 + Math.sin(time * 4.5) * 6).toFixed(1)}) rotate(${(-20 + Math.cos(time * 4) * 5).toFixed(1)})`);
    els.qMark1.setAttribute("transform", `translate(0, ${(Math.sin(time * 6) * 5).toFixed(1)})`);
    els.qMark2.setAttribute("transform", `translate(0, ${(Math.cos(time * 6) * 5).toFixed(1)})`);
    els.tangleLines.setAttribute("opacity", (0.55 + Math.sin(time * 5) * 0.2).toFixed(2));

    // Scene 3 modal auto-fill & click ripple
    els.s3Ring.setAttribute("transform", `rotate(${(time * 24).toFixed(1)} 360 166)`);
    const typeCount = Math.floor(clamp((time - 8.55) / 0.85) * PROB_TITLE.length);
    els.s3FieldProb.textContent = PROB_TITLE.slice(0, typeCount) + (typeCount < PROB_TITLE.length && time > 8.4 ? "|" : "");

    const patP = easeBack((time - 9.25) / 0.45);
    const patOp = clamp((time - 9.25) / 0.25).toFixed(2);
    els.s3PatPill.setAttribute("opacity", patOp);
    els.s3PatTxt.setAttribute("opacity", patOp);
    els.s3PatPill.setAttribute("transform", `translate(0, ${((1 - patP) * 8).toFixed(1)})`);
    els.s3PatTxt.setAttribute("transform", `translate(0, ${((1 - patP) * 8).toFixed(1)})`);

    els.s3Dots.forEach((dot, i) => {
      const lit = time >= 9.5 + i * 0.14;
      dot.setAttribute("fill", lit ? (i < 2 ? "#fbbf24" : "#f87171") : "#23232f");
    });
    els.s3AttemptNum.setAttribute("opacity", clamp((time - 10.0) / 0.2).toFixed(2));
    els.s3NoteBar.setAttribute("width", String(Math.round(easeOut((time - 9.95) / 0.75) * 230)));

    const saved = time >= 10.8;
    const pressScale = time >= 10.72 && time < 10.92 ? 0.96 : 1;
    els.s3SaveRect.setAttribute("fill", saved ? "#16a34a" : "#6366f1");
    els.s3SaveTxt.textContent = saved ? "✓ Saved to CoProT!" : "Save to Ledger";
    els.s3Modal.setAttribute("transform", `translate(360, 164) scale(${pressScale}) translate(-164, -118)`);

    const ripP = clamp((time - 10.8) / 0.65);
    els.s3Ripple.setAttribute("r", (12 + ripP * 90).toFixed(1));
    els.s3Ripple.setAttribute("opacity", ripP > 0 && ripP < 1 ? ((1 - ripP) * 0.85).toFixed(2) : "0");
    els.s3CheckPop.setAttribute("opacity", clamp((time - 10.85) / 0.3).toFixed(2));
    els.s3Pen.setAttribute("transform", `translate(${(556 + Math.sin(time * 3) * 5).toFixed(1)}, ${(152 + Math.cos(time * 4) * 6).toFixed(1)}) rotate(-28)`);

    // Scene 4 analytics dashboard
    const statP = easeOut((time - 12.35) / 1.55);
    els.s4Donut.style.strokeDashoffset = String(DONUT_LEN * (1 - 0.84 * statP));
    els.s4Pct.textContent = Math.round(84 * statP) + "%";

    els.s4Bars.forEach((bar, i) => {
      const bp = easeOut((time - (12.4 + i * 0.1)) / 0.95);
      const h = S4_BAR_HEIGHTS[i] * bp;
      bar.setAttribute("height", h.toFixed(1));
      bar.setAttribute("y", (142 - h).toFixed(1));
    });
    els.s4Trend.style.strokeDashoffset = String(trendLen * (1 - easeOut((time - 12.9) / 1.1)));
    els.s4Bubble.setAttribute("transform", `translate(166, ${(62 + Math.sin(time * 3.5) * 3).toFixed(1)}) rotate(-3)`);
    els.s4Sparks.setAttribute("opacity", (0.55 + Math.sin(time * 5) * 0.35).toFixed(2));

    const steamP = (time * 0.65) % 1;
    els.s4Steam.setAttribute("transform", `translate(0, ${(-steamP * 10).toFixed(1)})`);
    els.s4Steam.setAttribute("opacity", String(Math.sin(steamP * Math.PI) * 0.8));

    // Shared match-cut flying problem cards across Scenes 1 -> 2 -> 3
    els.fc.forEach((el, i) => {
      let x, y, r, s, op;
      if (time < 3.65) {
        const enter = easeBack((time - (0.25 + i * 0.42)) / 0.45);
        const p = CARD_POS.s1[i];
        x = p.x;
        y = p.y + Math.sin(time * 3 + i * 1.4) * 5;
        r = p.r;
        s = p.s * lerp(0.5, 1, enter);
        op = clamp((time - (0.25 + i * 0.42)) / 0.25);
      } else if (time < 7.75) {
        const m = easeIO((time - 3.65) / 0.75);
        const a = CARD_POS.s1[i];
        const b = CARD_POS.s2[i];
        x = lerp(a.x, b.x, m) + Math.sin(time * 4 + i) * 4 * m;
        y = lerp(a.y, b.y, m) + Math.cos(time * 3.8 + i) * 5 * m;
        r = lerp(a.r, b.r, m) + Math.sin(time * 3 + i) * 2 * m;
        s = lerp(a.s, b.s, m);
        op = 1;
      } else {
        const pull = easeIO((time - (7.75 + i * 0.14)) / 0.85);
        const a = CARD_POS.s2[i];
        const b = CARD_POS.s3[i];
        x = lerp(a.x, b.x, pull);
        y = lerp(a.y, b.y, pull) - Math.sin(pull * Math.PI) * 32;
        r = lerp(a.r, 0, pull);
        s = lerp(a.s, b.s, pull);
        op = pull >= 0.98 ? 0 : 1 - clamp((pull - 0.65) / 0.35);
      }
      el.setAttribute("transform", `translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${r.toFixed(1)}) scale(${s.toFixed(3)})`);
      el.setAttribute("opacity", op.toFixed(3));
    });

    // Update optional chrome only if present in the DOM
    let chIdx = 0;
    for (let i = 0; i < CHAPTERS.length; i++) {
      if (time >= CHAPTERS[i].start) chIdx = i;
    }
    const ch = CHAPTERS[chIdx];
    if (els.chapterDot) els.chapterDot.style.background = ch.dot;
    if (els.chapterLabel) els.chapterLabel.textContent = ch.badge;
    if (els.capDot) els.capDot.style.background = ch.dot;
    if (els.capText) els.capText.textContent = ch.cap;
    if (els.clockTxt) els.clockTxt.textContent = `${time.toFixed(1)}s / ${DURATION.toFixed(1)}s`;

    els.chBtns.forEach((btn, i) => btn.classList.toggle("is-active", i === chIdx));
    els.segFills.forEach((fill, i) => {
      const c = CHAPTERS[i];
      fill.style.width = (clamp((time - c.start) / (c.end - c.start)) * 100).toFixed(1) + "%";
    });

    if (els.ambientBg) {
      if (chIdx === 1) {
        els.ambientBg.style.backgroundImage =
          "radial-gradient(55% 55% at 50% 45%, rgba(239,71,111,0.18), transparent 70%)";
      } else if (chIdx === 3) {
        els.ambientBg.style.backgroundImage =
          "radial-gradient(55% 55% at 62% 48%, rgba(45,212,191,0.18), transparent 70%), radial-gradient(36% 40% at 24% 42%, rgba(251,191,36,0.11), transparent 70%)";
      } else {
        els.ambientBg.style.backgroundImage =
          "radial-gradient(55% 55% at 50% 48%, rgba(99,102,241,0.16), transparent 70%), radial-gradient(38% 42% at 78% 36%, rgba(45,212,191,0.10), transparent 70%)";
      }
    }
  }

  function tick(ts) {
    if (lastTs === null) lastTs = ts;
    const dt = Math.min(0.1, (ts - lastTs) / 1000);
    lastTs = ts;

    if (playing && isVisible) {
      t = (t + dt) % DURATION;
      render(t);
    }
    rafId = requestAnimationFrame(tick);
  }

  function setVisible(visible) {
    isVisible = visible;
    lastTs = null;
    if (visible) render(t);
  }

  function init() {
    cacheElements();
    if (!els.root) return;

    els.s4Donut.style.strokeDasharray = DONUT_LEN;
    els.s4Donut.style.strokeDashoffset = DONUT_LEN;
    trendLen = els.s4Trend.getTotalLength();
    els.s4Trend.style.strokeDasharray = trendLen;
    els.s4Trend.style.strokeDashoffset = trendLen;

    if (els.btnPlay) {
      els.btnPlay.addEventListener("click", () => {
        playing = !playing;
        els.btnPlay.textContent = playing ? "❚❚ Pause" : "▶ Play";
      });
    }

    if (els.btnReplay) {
      els.btnReplay.addEventListener("click", () => {
        t = 0;
        playing = true;
        if (els.btnPlay) els.btnPlay.textContent = "❚❚ Pause";
        render(t);
      });
    }

    els.chBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        t = Number(btn.getAttribute("data-j-jump")) || 0;
        render(t);
      });
    });

    if (els.timeline) {
      els.timeline.addEventListener("click", (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        t = clamp((e.clientX - rect.left) / rect.width) * DURATION;
        render(t);
      });
    }

    render(0);
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  return { init, setVisible };
})();
