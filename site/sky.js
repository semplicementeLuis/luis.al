// luis.al sky: a flock of paper planes that follows the pointer (or the phone's tilt) and, as the page
// scrolls into the Prism Cleave section, morphs into glowing crystal shards. Plain canvas 2D, no deps.
(() => {
  "use strict";
  const canvas = document.getElementById("sky");
  const ctx = canvas.getContext("2d");
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MAX = 70;
  const TRAIL = 16;

  let W = 0, H = 0, DPR = 1;
  let night = 0;            // 0 paper .. 1 crystal, from scroll
  let time = 0;
  const pointer = { x: 0, y: 0, active: 0 }; // active: seconds left of "follow me"
  const tilt = { x: 0, y: 0, on: false };
  const flock = [];

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (t) => t * t * (3 - 2 * t);

  function makeFlyer(x, y, vx, vy) {
    return {
      x, y, vx, vy,
      size: 0.75 + Math.random() * 0.75,
      hue: Math.random() * 360,
      phase: Math.random() * 1000,
      bank: 0,
      trail: new Float32Array(TRAIL * 2).fill(NaN),
      head: 0,
      tick: 0,
      born: time,
    };
  }

  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const want = clamp(Math.round((W * H) / 52000), 10, 28);
    while (flock.length < want) {
      const a = Math.random() * Math.PI * 2;
      flock.push(makeFlyer(Math.random() * W, Math.random() * H, Math.cos(a) * 90, Math.sin(a) * 90));
    }
    if (reduced) draw();
  }

  // Where the flock wants to go when nobody is steering: a slow figure-eight across the screen.
  function idleTarget(f, out) {
    const t = time * 0.12 + f.phase;
    out.x = W * 0.5 + Math.sin(t) * W * 0.42;
    out.y = H * 0.45 + Math.sin(t * 2) * H * 0.3;
  }
  const tgt = { x: 0, y: 0 };

  function step(dt) {
    time += dt;
    pointer.active = Math.max(0, pointer.active - dt);
    const follow = pointer.active > 0 ? 1 : 0;
    const maxV = lerp(230, 170, night);
    for (let i = 0; i < flock.length; i++) {
      const f = flock[i];
      let ax = 0, ay = 0;
      if (tilt.on) {
        tgt.x = W * 0.5 + tilt.x * W * 0.45 + Math.sin(time * 0.7 + f.phase) * 90;
        tgt.y = H * 0.5 + tilt.y * H * 0.45 + Math.cos(time * 0.9 + f.phase) * 70;
      } else if (follow) {
        // orbit the pointer instead of piling onto it
        const r = 50 + (f.phase % 1) * 110;
        tgt.x = pointer.x + Math.cos(time * 1.4 + f.phase) * r;
        tgt.y = pointer.y + Math.sin(time * 1.4 + f.phase) * r * 0.6;
      } else idleTarget(f, tgt);
      const dx = tgt.x - f.x, dy = tgt.y - f.y;
      const d = Math.hypot(dx, dy) + 1e-3;
      const pull = tilt.on || follow ? 240 : 70;
      ax += (dx / d) * pull; ay += (dy / d) * pull;
      // separation
      for (let j = 0; j < flock.length; j++) {
        if (j === i) continue;
        const o = flock[j];
        const sx = f.x - o.x, sy = f.y - o.y;
        const s2 = sx * sx + sy * sy;
        if (s2 < 1600 && s2 > 0.01) { const k = 2200 / s2; ax += sx * k * 0.05; ay += sy * k * 0.05; }
      }
      // a little lift and wobble so they read as paper, not particles
      ay += Math.sin(time * 2.1 + f.phase * 3) * 30;
      const oldA = Math.atan2(f.vy, f.vx);
      f.vx += ax * dt; f.vy += ay * dt;
      const v = Math.hypot(f.vx, f.vy);
      const lim = maxV * f.size;
      if (v > lim) { f.vx *= lim / v; f.vy *= lim / v; }
      if (v < 40) { f.vx *= 40 / (v + 1e-3); f.vy *= 40 / (v + 1e-3); }
      f.x += f.vx * dt; f.y += f.vy * dt;
      // bank into turns: angular velocity drives roll
      let dA = Math.atan2(f.vy, f.vx) - oldA;
      if (dA > Math.PI) dA -= Math.PI * 2; else if (dA < -Math.PI) dA += Math.PI * 2;
      f.bank = lerp(f.bank, clamp((dA / Math.max(dt, 1e-3)) * 0.35, -1.1, 1.1), 0.12);
      // soft wrap
      const m = 60;
      if (f.x < -m) f.x = W + m; else if (f.x > W + m) f.x = -m;
      if (f.y < -m) f.y = H + m; else if (f.y > H + m) f.y = -m;
      if ((f.tick = (f.tick + 1) % 2) === 0) {
        const t = f.trail;
        if (Math.abs(t[f.head * 2] - f.x) > 200 || Math.abs(t[f.head * 2 + 1] - f.y) > 200) t.fill(NaN); // wrapped: don't streak across the screen
        f.head = (f.head + 1) % TRAIL;
        t[f.head * 2] = f.x; t[f.head * 2 + 1] = f.y;
      }
    }
  }

  // Paper plane in local space (nose on +x) and the crystal it becomes; same vertex count so it can morph.
  //            nose     wingL     fold     wingR    keel
  const PLANE = [16, 0, -11, -11, -6, 0, -11, 11, -9, 3];
  const SHARD = [18, 0, -1, -6, -14, 0, -1, 6, -3, 0];
  const P = new Float32Array(10);

  function drawFlyer(f) {
    const n = night;
    const a = Math.atan2(f.vy, f.vx);
    const roll = Math.cos(f.bank);            // fake 3D roll: squash the span
    const s = f.size * lerp(1, 0.95, n);
    for (let k = 0; k < 10; k += 2) {
      P[k] = lerp(PLANE[k], SHARD[k], n) * s;
      P[k + 1] = lerp(PLANE[k + 1], SHARD[k + 1], n) * s * (k === 0 || k === 4 ? 1 : roll);
    }
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(a);
    const lit = 0.5 + 0.5 * Math.sin(f.bank); // which wing faces the light
    if (n < 0.999) {
      ctx.globalAlpha = 1 - n;
      ctx.lineJoin = "round";
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = "#221d33";
      tri(P[0], P[1], P[2], P[3], P[4], P[5], `hsl(40 45% ${88 + lit * 9}%)`);
      tri(P[0], P[1], P[4], P[5], P[6], P[7], `hsl(36 30% ${80 - lit * 12}%)`);
      tri(P[0], P[1], P[4], P[5], P[8], P[9], "#e2574c");
    }
    if (n > 0.001) {
      ctx.globalAlpha = n;
      ctx.globalCompositeOperation = "lighter";
      const h = (f.hue + time * 25) % 360;
      ctx.shadowColor = `hsl(${h} 100% 65%)`;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 1;
      ctx.strokeStyle = `hsl(${h} 100% 85% / .9)`;
      tri(P[0], P[1], P[2], P[3], P[4], P[5], `hsl(${h} 90% ${45 + lit * 25}% / .75)`);
      tri(P[0], P[1], P[4], P[5], P[6], P[7], `hsl(${(h + 40) % 360} 90% ${60 - lit * 20}% / .75)`);
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  function tri(ax, ay, bx, by, cx, cy, fill) {
    ctx.beginPath();
    ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
  }

  function drawTrail(f) {
    const t = f.trail;
    ctx.beginPath();
    let started = false;
    for (let k = 1; k <= TRAIL; k++) {
      const i = ((f.head + k) % TRAIL) * 2;
      const x = t[i];
      if (x !== x) { started = false; continue; } // NaN
      if (!started) { ctx.moveTo(x, t[i + 1]); started = true; } else ctx.lineTo(x, t[i + 1]);
    }
    if (started) ctx.lineTo(f.x, f.y);
    ctx.stroke();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    // night: a few slow sparkles
    if (night > 0.01) {
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 60; i++) {
        const x = (i * 337.7) % W, y = (i * 191.3 + Math.sin(i) * 300 + 900) % H;
        const tw = 0.5 + 0.5 * Math.sin(time * (0.6 + (i % 7) * 0.2) + i);
        ctx.fillStyle = `rgba(200,180,255,${0.55 * night * tw})`;
        ctx.fillRect(x, y, 1.6, 1.6);
      }
      ctx.globalCompositeOperation = "source-over";
    }
    // trails: dashed pencil line by day, faint light streak by night
    ctx.lineCap = "round";
    ctx.setLineDash(night < 0.5 ? [2, 7] : []);
    ctx.lineWidth = lerp(1.2, 1.6, night);
    ctx.strokeStyle = night < 0.5
      ? `rgba(34,29,51,${0.28 * (1 - night * 2)})`
      : `rgba(190,160,255,${0.35 * (night * 2 - 1)})`;
    for (let i = 0; i < flock.length; i++) drawTrail(flock[i]);
    ctx.setLineDash([]);
    for (let i = 0; i < flock.length; i++) drawFlyer(flock[i]);
  }

  // scroll → night factor, eased over the stretch between the two games
  const prism = document.getElementById("prism");
  function onScroll() {
    const r = prism.getBoundingClientRect();
    const raw = clamp((H * 0.8 - r.top) / (H * 0.45), 0, 1);
    night = smooth(raw);
    root.style.setProperty("--t", night.toFixed(3));
    document.querySelector('meta[name="theme-color"]').content = night > 0.5 ? "#0e0a1c" : "#f1ebdf";
    root.style.colorScheme = night > 0.5 ? "dark" : "light";
    if (reduced) draw();
  }

  let last = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (!document.hidden) { step(dt); draw(); }
    requestAnimationFrame(frame);
  }

  // input
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = 2.5;
  }, { passive: true });
  // launch anywhere on the open sky, but not on links, buttons or the game cards
  addEventListener("pointerdown", (e) => {
    if (e.button > 0 || (e.target instanceof Element && e.target.closest("a,button,.card,nav,.how li"))) return;
    launch(e);
  });
  function launch(e) {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = 2.5;
    for (let k = 0; k < 3; k++) {
      const a = -Math.PI / 4 + (Math.random() - 0.5) * 1.2;
      flock.push(makeFlyer(e.clientX, e.clientY, Math.cos(a) * 260, Math.sin(a) * 260));
    }
    while (flock.length > MAX) flock.shift();
  }

  // phones: steer the flock by tilting (iOS asks permission, so it's behind a button)
  function onOrient(e) {
    if (e.gamma == null) return;
    tilt.on = true;
    tilt.x = clamp(e.gamma / 35, -1, 1);
    tilt.y = clamp((e.beta - 40) / 35, -1, 1);
  }
  const btn = document.getElementById("tilt");
  if (matchMedia("(hover: none)").matches && "DeviceOrientationEvent" in window && !reduced) {
    const D = window.DeviceOrientationEvent;
    if (typeof D.requestPermission === "function") {
      btn.hidden = false;
      btn.addEventListener("click", async () => {
        try { if ((await D.requestPermission()) === "granted") { addEventListener("deviceorientation", onOrient); btn.textContent = "Ora inclina il telefono ✈"; } }
        catch { btn.hidden = true; }
      });
    } else addEventListener("deviceorientation", onOrient);
  }

  // reveal cards as they enter
  const io = new IntersectionObserver((es) => es.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll(".card, .how li").forEach((el) => { el.classList.add("reveal"); io.observe(el); });

  document.getElementById("y").textContent = new Date().getFullYear();
  addEventListener("resize", () => { resize(); onScroll(); });
  addEventListener("scroll", onScroll, { passive: true });
  resize(); onScroll();
  if (!reduced) requestAnimationFrame(frame);
})();
