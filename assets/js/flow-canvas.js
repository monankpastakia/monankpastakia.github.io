/* Shared animated flow canvas, used by the CI/CD pipeline, the agent/MCP flows and the repo architecture panels.
   A glowing token travels along the connectors one step at a time, lighting each node on arrival, then loops.
   Pauses itself when off-screen or hidden; honours prefers-reduced-motion (no autoplay, steps jump instantly).

   FlowCanvas.mount(host, { caption, loop, onStep(i), onState({playing, step}) }) -> controller
   controller.load(spec, { autoplay })
   spec = {
     w, h, title, minW,                       // viewBox size, window title, min pixel width before scrolling
     labels: [{ x, y, text }],                // optional lane captions
     nodes:  [{ id, x, y, w?, kind, title, sub }],   // x,y = centre; kind: teal|blue|purple|amber|red (or human|agent|mcp|system)
     edges:  [{ id, from, to, label?, tone?: "green"|"red"|"amber", both? }],
     steps:  [edgeId | [edgeId, text]],       // the animated sequence; other edges are static branches. "@nodeId" lights a node with no travel
     extra:  [edgeId],                        // static edges that stay bright (e.g. the FAIL branch)
     dim:    true                             // fade nodes/edges that are not part of this sequence
   }
   controller: play() pause() toggle() next() prev() goto(i) step playing destroy() */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const ALIAS = { human: "amber", agent: "purple", mcp: "blue", system: "teal" };
  const reduceMq = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)");
  const reduced = () => !!(reduceMq && reduceMq.matches);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const STEP_MS = 1000, GAP_MS = 380, END_MS = 1800;
  let uid = 0;

  function wrap(text, max, maxLines) {
    const lines = []; let line = "";
    String(text || "").split(/\s+/).filter(Boolean).forEach((w) => {
      if (line && (line + " " + w).length > max) { lines.push(line); line = w; } else line = line ? line + " " + w : w;
    });
    if (line) lines.push(line);
    if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] = lines[maxLines - 1].replace(/.$/, "…"); }
    return lines;
  }

  /* cubic connector between two node boxes: stacked nodes leave bottom/top, same-row nodes leave the sides */
  function route(A, B, H) {
    const dy = B.y - A.y, dx = B.x - A.x;
    if (Math.abs(dy) > H * 1.1) {
      const s = dy > 0 ? 1 : -1, y0 = A.y + s * H / 2, y1 = B.y - s * H / 2, k = Math.min(Math.abs(y1 - y0) * .55, 110);
      return { pts: [[A.x, y0], [A.x, y0 + s * k], [B.x, y1 - s * k], [B.x, y1]], stacked: true };
    }
    const s = dx >= 0 ? 1 : -1, x0 = A.x + s * A.w / 2, x1 = B.x - s * B.w / 2, k = Math.max(Math.abs(x1 - x0) * .5, 8);
    return { pts: [[x0, A.y], [x0 + s * k, A.y], [x1 - s * k, B.y], [x1, B.y]], stacked: false };
  }
  const bez = (p, u) => {
    const m = 1 - u, a = m * m * m, b = 3 * m * m * u, c = 3 * m * u * u, d = u * u * u;
    return [a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]];
  };
  /* arc-length lookup so the token moves at constant speed */
  function sampler(p) {
    const N = 48, pts = [bez(p, 0)], acc = [0];
    for (let i = 1; i <= N; i++) { const q = bez(p, i / N), r = pts[i - 1]; pts.push(q); acc.push(acc[i - 1] + Math.hypot(q[0] - r[0], q[1] - r[1])); }
    const total = acc[N] || 1;
    return (u) => {
      const target = u * total; let i = 1; while (i < N && acc[i] < target) i++;
      const seg = acc[i] - acc[i - 1] || 1, f = (target - acc[i - 1]) / seg, a = pts[i - 1], b = pts[i];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
  }

  function mount(host, opts = {}) {
    const u = "fc" + ++uid;
    host.innerHTML = `<div class="fc"><div class="fc-bar"><span class="fc-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="fc-title"></span><button type="button" class="fc-status" aria-label="Pause or resume the animation"><i aria-hidden="true"></i><span>Running</span></button></div><div class="fc-scroll" role="region" aria-label="Scrollable flow diagram" tabindex="0"><svg class="fc-svg" role="img"></svg></div>${opts.caption ? '<p class="fc-cap" aria-live="polite"></p>' : ""}</div>`;
    const root = host.firstElementChild, svg = root.querySelector("svg"), titleEl = root.querySelector(".fc-title"),
      statusBtn = root.querySelector(".fc-status"), capEl = root.querySelector(".fc-cap");

    let spec = null, steps = [], nodeEl = {}, edgeEl = {}, geo = {}, centers = {}, token = null, halo = null;
    let cur = 0, t = 0, phase = "travel", dwell = 0, raf = 0, last = 0;
    let want = false, visible = true, animating = false;
    const playing = () => want && visible && !reduced();

    const state = () => { if (opts.onState) opts.onState({ playing: want, step: cur }); };
    const emitStep = () => {
      const s = steps[cur];
      if (capEl) capEl.textContent = s && s.text ? `Step ${cur + 1} of ${steps.length} · ${s.text}` : "";
      if (spec) svg.setAttribute("aria-label", `${spec.title || "Flow"}: ${steps.length} steps.${s && s.text ? ` Step ${cur + 1}: ${s.text}` : ""}`);
      if (opts.onStep) opts.onStep(cur, spec);
    };

    function render() {
      const lit = new Set(), now = new Set();
      steps.forEach((s, k) => {
        const done = k < cur || (k === cur && t >= 1), act = k === cur && t < 1, el = edgeEl[s.edge];
        if (el) {
          el.classList.toggle("done", done); el.classList.toggle("now", act);
          const mk = done || act ? `url(#${u}-on)` : `url(#${u}-off)`;
          el.setAttribute("marker-end", mk); if (s.both) el.setAttribute("marker-start", mk);
        }
        if (k <= cur) lit.add(s.from);
        if (done) lit.add(s.to);
      });
      const s = steps[cur];
      if (s) now.add(t >= 1 ? s.to : s.from);
      Object.keys(nodeEl).forEach((id) => { nodeEl[id].classList.toggle("lit", lit.has(id)); nodeEl[id].classList.toggle("now", now.has(id)); });
      if (s && token) {
        const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, p = s.node ? centers[s.from] : geo[s.edge](e);
        token.setAttribute("transform", `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})`);
      }
      const run = playing();
      root.classList.toggle("is-running", run);
      statusBtn.querySelector("span").textContent = run ? "Running" : "Paused";
    }

    function tick(ts) {
      raf = 0;
      const dt = Math.min(ts - last, 80); last = ts;
      if (!(playing() || animating)) { render(); return; }
      if (phase === "travel") { t += dt / (steps[cur].node ? 450 : STEP_MS); if (t >= 1) { t = 1; phase = "dwell"; dwell = 0; } }
      else {
        dwell += dt;
        if (!playing()) animating = false;
        else if (dwell >= (cur >= steps.length - 1 ? END_MS : GAP_MS)) {
          if (cur >= steps.length - 1 && opts.loop === false) { want = false; state(); }
          else { cur = cur >= steps.length - 1 ? 0 : cur + 1; t = 0; phase = "travel"; emitStep(); }
        }
      }
      render();
      if (playing() || animating) raf = requestAnimationFrame(tick);
    }
    const kick = () => { if (!raf && (playing() || animating) && steps.length) { last = performance.now(); raf = requestAnimationFrame(tick); } };

    function setStep(i, animate) {
      cur = Math.max(0, Math.min(steps.length - 1, i));
      if (animate && !reduced()) { t = 0; phase = "travel"; animating = true; } else { t = 1; phase = "dwell"; dwell = 0; animating = false; }
      emitStep(); render(); kick();
    }

    function load(next, o = {}) {
      spec = next; cancelAnimationFrame(raf); raf = 0; animating = false;
      const nodes = spec.nodes.map((n) => ({ ...n, w: n.w || 150, kind: ALIAS[n.kind] || n.kind || "blue" }));
      nodes.forEach((n) => {
        const chars = (fs) => Math.floor((n.w - 22) / (fs * .56));
        n.tl = wrap(n.title, chars(12), 2); n.sl = wrap(n.sub, chars(10), 2);
      });
      const H = Math.max(56, ...nodes.map((n) => 20 + n.tl.length * 15 + n.sl.length * 12.5 + 8));
      const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
      const edges = spec.edges.filter((e) => byId[e.from] && byId[e.to]);
      steps = spec.steps.map((s) => {
        const [edge, text] = Array.isArray(s) ? s : [s, ""];
        if (edge[0] === "@") return { edge, text, from: edge.slice(1), to: edge.slice(1), node: true };   // "@nodeId": light a node with no travel
        const e = edges.find((x) => x.id === edge); return { edge, text, from: e.from, to: e.to, both: !!e.both };
      });
      centers = Object.fromEntries(nodes.map((n) => [n.id, [n.x, n.y]]));
      const inSeq = new Set(steps.map((s) => s.edge)), extra = new Set(spec.extra || []);
      const live = new Set(); edges.forEach((e) => { if (inSeq.has(e.id) || extra.has(e.id)) { live.add(e.from); live.add(e.to); } });

      titleEl.textContent = spec.title || "";
      svg.setAttribute("viewBox", `0 0 ${spec.w} ${spec.h}`);
      svg.style.minWidth = (spec.minW || spec.w) + "px";
      let s = `<defs><marker id="${u}-off" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="fc-arr"/></marker><marker id="${u}-on" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="fc-arr on"/></marker></defs>`;
      (spec.labels || []).forEach((l) => { s += `<text class="fc-lane" x="${l.x}" y="${l.y}">${esc(l.text)}</text>`; });
      geo = {}; let labels = "";
      edges.forEach((e) => {
        const r = route({ ...byId[e.from], h: H }, { ...byId[e.to], h: H }, H), p = r.pts;
        geo[e.id] = sampler(p);
        const d = `M${p[0][0]} ${p[0][1]}C${p[1][0]} ${p[1][1]} ${p[2][0]} ${p[2][1]} ${p[3][0]} ${p[3][1]}`;
        const off = spec.dim && !inSeq.has(e.id) && !extra.has(e.id);
        s += `<path class="fc-edge ${e.tone ? "tone-" + e.tone : ""} ${off ? "dim" : ""}" data-e="${e.id}" d="${d}" marker-end="url(#${u}-off)"${e.both ? ` marker-start="url(#${u}-off)"` : ""}/>`;
        if (e.label) { const m = bez(p, .5); labels += r.stacked ? `<text class="fc-lab ${e.tone || ""} ${off ? "dim" : ""}" x="${(m[0] + 9).toFixed(1)}" y="${(m[1] + 4).toFixed(1)}">${esc(e.label)}</text>` : `<text class="fc-lab mid ${e.tone || ""} ${off ? "dim" : ""}" x="${m[0].toFixed(1)}" y="${(m[1] - 8).toFixed(1)}">${esc(e.label)}</text>`; }
      });
      s += labels;
      nodes.forEach((n) => {
        const x = n.x - n.w / 2, y = n.y - H / 2, ty = 20 + 12, off = spec.dim && !live.has(n.id);
        let txt = n.tl.map((l, i) => `<text class="fc-t" x="12" y="${ty - 4 + i * 15}">${esc(l)}</text>`).join("");
        const sy = ty - 4 + (n.tl.length - 1) * 15 + 16;
        txt += n.sl.map((l, i) => `<text class="fc-s" x="12" y="${sy + i * 12.5}">${esc(l)}</text>`).join("");
        s += `<g class="fc-node k-${n.kind} ${off ? "dim" : ""}" data-n="${n.id}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${esc(n.title)}: ${esc(n.sub || "")}"><rect class="fc-card" width="${n.w}" height="${H}" rx="10"/><rect class="fc-bar-top" x="10" y="0" width="${n.w - 20}" height="3.5" rx="1.75"/>${txt}</g>`;
      });
      s += `<g class="fc-token"><circle class="fc-halo" r="13"/><circle class="fc-dot" r="5.5"/></g>`;
      svg.innerHTML = s;
      nodeEl = {}; edgeEl = {};
      svg.querySelectorAll(".fc-node").forEach((g) => { nodeEl[g.dataset.n] = g; });
      svg.querySelectorAll(".fc-edge").forEach((p) => { edgeEl[p.dataset.e] = p; });
      token = svg.querySelector(".fc-token");
      token.style.display = steps.length ? "" : "none";

      cur = 0; t = reduced() ? 1 : 0; phase = reduced() ? "dwell" : "travel"; dwell = 0;
      want = !!o.autoplay && !reduced();
      emitStep(); render(); state(); kick();
    }

    const go = (i, animate) => { want = false; setStep(i, animate !== false); state(); };
    const ctl = {
      load,
      play() { if (reduced()) return; if (cur >= steps.length - 1 && t >= 1) { cur = 0; t = 0; phase = "travel"; emitStep(); } want = true; state(); render(); kick(); },
      pause() { want = false; state(); render(); },
      toggle() { want ? ctl.pause() : ctl.play(); },
      next() { go((cur + 1) % steps.length); },
      prev() { go((cur - 1 + steps.length) % steps.length); },
      goto(i) { go(i); },
      get step() { return cur; },
      get playing() { return want; },
      destroy() { cancelAnimationFrame(raf); io && io.disconnect(); host.innerHTML = ""; }
    };

    statusBtn.addEventListener("click", () => ctl.toggle());
    const pick = (el) => {
      const g = el.closest(".fc-node"); if (!g) return;
      let i = steps.findIndex((s) => s.to === g.dataset.n); if (i < 0) i = steps.findIndex((s) => s.from === g.dataset.n);
      if (i >= 0) ctl.goto(i);
    };
    svg.addEventListener("click", (e) => pick(e.target));
    svg.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(e.target); } });
    const io = "IntersectionObserver" in window ? new IntersectionObserver((en) => { visible = en[en.length - 1].isIntersecting; render(); kick(); }, { threshold: .15 }) : null;
    if (io) io.observe(root);
    reduceMq && reduceMq.addEventListener && reduceMq.addEventListener("change", () => { render(); });
    return ctl;
  }
  window.FlowCanvas = { mount };
})();
