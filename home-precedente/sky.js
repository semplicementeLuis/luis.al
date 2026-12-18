// luis.al hero sky: a flock of paper planes that follows the pointer (or the phone's tilt).
// Performance rules: the canvas lives inside the hero only, the loop stops as soon as the hero leaves the
// screen, nothing is written to the DOM per frame, and colours are precomputed (no strings per frame).
document.documentElement.classList.remove("no-js");

(() => {
  "use strict";
  const hero = document.querySelector(".hero");
  const canvas = document.getElementById("sky");
  if (!hero || !canvas) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MAX = 46;
  const TRAIL = 14;
  const INK = "#221d33";
  // wing shades by how much light they catch, quantised so no colour strings are built per frame
  const LIGHT = [], SHADE = [];
  for (let i = 0; i <= 8; i++) {
    LIGHT.push(`hsl(40 45% ${88 + (i / 8) * 9}%)`);
    SHADE.push(`hsl(36 30% ${80 - (i / 8) * 12}%)`);
  }

  let W = 0, H = 0, DPR = 1, time = 0, running = false, visible = true, last = 0;
  const pointer = { x: 0, y: 0, active: 0 };
  const tilt = { x: 0, y: 0, on: false };
  const flock = [];
  const tgt = { x: 0, y: 0 };

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  function makeFlyer(x, y, vx, vy) {
    return { x, y, vx, vy, size: 0.75 + Math.random() * 0.7, phase: Math.random() * 1000, bank: 0,
      trail: new Float32Array(TRAIL * 2).fill(NaN), head: 0, tick: 0 };
  }

  function resize() {
    const r = hero.getBoundingClientRect();
    DPR = Math.min(1.75, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const want = clamp(Math.round((W * H) / 60000), 8, 22);
    while (flock.length < want) {
      const a = Math.random() * Math.PI * 2;
      flock.push(makeFlyer(Math.random() * W, Math.random() * H, Math.cos(a) * 90, Math.sin(a) * 90));
    }
    draw();
  }

  function step(dt) {
    time += dt;
    pointer.active = Math.max(0, pointer.active - dt);
    const steering = tilt.on || pointer.active > 0;
    for (let i = 0; i < flock.length; i++) {
      const f = flock[i];
      if (tilt.on) {
        tgt.x = W * 0.5 + tilt.x * W * 0.45 + Math.sin(time * 0.7 + f.phase) * 90;
        tgt.y = H * 0.5 + tilt.y * H * 0.45 + Math.cos(time * 0.9 + f.phase) * 70;
      } else if (pointer.active > 0) {
        const r = 50 + (f.phase % 1) * 110; // orbit the pointer instead of piling onto it
        tgt.x = pointer.x + Math.cos(time * 1.4 + f.phase) * r;
        tgt.y = pointer.y + Math.sin(time * 1.4 + f.phase) * r * 0.6;
      } else { // idle: a slow figure-eight
        const t = time * 0.12 + f.phase;
        tgt.x = W * 0.5 + Math.sin(t) * W * 0.42;
        tgt.y = H * 0.45 + Math.sin(t * 2) * H * 0.3;
      }
      const dx = tgt.x - f.x, dy = tgt.y - f.y;
      const d = Math.hypot(dx, dy) + 1e-3;
      const pull = steering ? 240 : 70;
      let ax = (dx / d) * pull, ay = (dy / d) * pull;
      for (let j = 0; j < flock.length; j++) { // separation
        if (j === i) continue;
        const sx = f.x - flock[j].x, sy = f.y - flock[j].y, s2 = sx * sx + sy * sy;
        if (s2 < 1600 && s2 > 0.01) { const k = 110 / s2; ax += sx * k; ay += sy * k; }
      }
      ay += Math.sin(time * 2.1 + f.phase * 3) * 30; // paper wobble
      const oldA = Math.atan2(f.vy, f.vx);
      f.vx += ax * dt; f.vy += ay * dt;
      const v = Math.hypot(f.vx, f.vy), lim = 220 * f.size;
      if (v > lim) { f.vx *= lim / v; f.vy *= lim / v; }
      else if (v < 40) { f.vx *= 40 / (v + 1e-3); f.vy *= 40 / (v + 1e-3); }
      f.x += f.vx * dt; f.y += f.vy * dt;
      let dA = Math.atan2(f.vy, f.vx) - oldA;
      if (dA > Math.PI) dA -= Math.PI * 2; else if (dA < -Math.PI) dA += Math.PI * 2;
      f.bank = lerp(f.bank, clamp((dA / Math.max(dt, 1e-3)) * 0.35, -1.1, 1.1), 0.12);
      const m = 60;
      if (f.x < -m) f.x = W + m; else if (f.x > W + m) f.x = -m;
      if (f.y < -m) f.y = H + m; else if (f.y > H + m) f.y = -m;
      if ((f.tick = (f.tick + 1) % 2) === 0) {
        const t = f.trail;
        if (Math.abs(t[f.head * 2] - f.x) > 200 || Math.abs(t[f.head * 2 + 1] - f.y) > 200) t.fill(NaN);
        f.head = (f.head + 1) % TRAIL;
        t[f.head * 2] = f.x; t[f.head * 2 + 1] = f.y;
      }
    }
  }

  //                 nose    wingL     fold    wingR    keel
  const PLANE = [16, 0, -11, -11, -6, 0, -11, 11, -9, 3];
  const P = new Float32Array(10);

  function tri(ax, ay, bx, by, cx, cy, fill) {
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
  }

  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    // dashed pencil trails, all in one path
    ctx.setLineDash([2, 7]); ctx.lineWidth = 1.2; ctx.strokeStyle = "rgba(34,29,51,.26)";
    ctx.beginPath();
    for (let n = 0; n < flock.length; n++) {
      const f = flock[n], t = f.trail;
      let started = false;
      for (let k = 1; k <= TRAIL; k++) {
        const i = ((f.head + k) % TRAIL) * 2, x = t[i];
        if (x !== x) { started = false; continue; }
        if (!started) { ctx.moveTo(x, t[i + 1]); started = true; } else ctx.lineTo(x, t[i + 1]);
      }
      if (started) ctx.lineTo(f.x, f.y);
    }
    ctx.stroke();
    ctx.setLineDash([]); ctx.lineWidth = 1.4; ctx.strokeStyle = INK;
    for (let n = 0; n < flock.length; n++) {
      const f = flock[n], roll = Math.cos(f.bank), s = f.size;
      for (let k = 0; k < 10; k += 2) {
        P[k] = PLANE[k] * s;
        P[k + 1] = PLANE[k + 1] * s * (k === 0 || k === 4 ? 1 : roll); // fake roll: squash the span
      }
      const lit = Math.round((0.5 + 0.5 * Math.sin(f.bank)) * 8);
      const a = Math.atan2(f.vy, f.vx), c = Math.cos(a), si = Math.sin(a);
      ctx.setTransform(DPR * c, DPR * si, -DPR * si, DPR * c, DPR * f.x, DPR * f.y);
      tri(P[0], P[1], P[2], P[3], P[4], P[5], LIGHT[lit]);
      tri(P[0], P[1], P[4], P[5], P[6], P[7], SHADE[lit]);
      tri(P[0], P[1], P[4], P[5], P[8], P[9], "#e2574c");
    }
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    step(dt); draw();
    requestAnimationFrame(frame);
  }
  function setRunning(on) {
    on = on && visible && !document.hidden && !reduced;
    if (on === running) return;
    running = on; last = 0;
    if (on) requestAnimationFrame(frame);
  }

  // only animate while the hero is on screen: scrolling the rest of the page costs nothing
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; setRunning(true); }).observe(hero);
  document.addEventListener("visibilitychange", () => setRunning(true));

  function local(e) { const r = hero.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; }
  hero.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { local(e); pointer.active = 2.5; } }, { passive: true });
  hero.addEventListener("pointerdown", (e) => {
    if (e.button > 0 || (e.target instanceof Element && e.target.closest("a,button"))) return;
    local(e); pointer.active = 2.5;
    for (let k = 0; k < 3; k++) {
      const a = -Math.PI / 4 + (Math.random() - 0.5) * 1.2;
      flock.push(makeFlyer(pointer.x, pointer.y, Math.cos(a) * 260, Math.sin(a) * 260));
    }
    while (flock.length > MAX) flock.shift();
  });

  // phones: steer by tilting (iOS asks permission, so it sits behind a button)
  function onOrient(e) {
    if (e.gamma == null) return;
    tilt.on = true; tilt.x = clamp(e.gamma / 35, -1, 1); tilt.y = clamp((e.beta - 40) / 35, -1, 1);
  }
  const btn = document.getElementById("tilt");
  if (btn && matchMedia("(hover: none)").matches && "DeviceOrientationEvent" in window && !reduced) {
    const D = window.DeviceOrientationEvent;
    if (typeof D.requestPermission === "function") {
      btn.hidden = false;
      btn.addEventListener("click", async () => {
        try { if ((await D.requestPermission()) === "granted") { addEventListener("deviceorientation", onOrient); btn.textContent = "Ora inclina il telefono ✈"; } }
        catch { btn.hidden = true; }
      });
    } else addEventListener("deviceorientation", onOrient);
  }

  let rz = 0;
  addEventListener("resize", () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(resize); });
  resize();
  setRunning(true);
})();

// reveal blocks as they enter (one-shot, compositor-only opacity/transform)
(() => {
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) { els.forEach((el) => el.classList.add("in")); return; }
  const io = new IntersectionObserver((es) => es.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
  }), { threshold: 0.12 });
  els.forEach((el) => io.observe(el));
  const y = document.getElementById("y");
  if (y) y.textContent = String(new Date().getFullYear());
})();
