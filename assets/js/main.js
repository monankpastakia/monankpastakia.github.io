(() => {
  const R = window.RESUME, C = window.SITE_CONFIG, E = window.ResumeExport, esc = E.esc;
  const $ = (s) => document.querySelector(s);
  const b = R.basics;
  const engs = R.experience.flatMap((e) => e.engagements.map((g) => ({ ...g, company: e.company })));

  /* ---------- static fills ---------- */
  document.title = `${b.name} | ${b.title.split("|")[0].trim()} Portfolio`;
  $("#logo").innerHTML = `${esc(b.name.split(" ")[0])}<span>.</span>`;
  $("#h-eyebrow").textContent = b.availability;
  $("#h-name").innerHTML = `Hi, I'm <span class="grad-text">${esc(b.name)}</span>`;
  $("#h-title").textContent = b.title;
  $("#h-role").textContent = b.tagline;
  $("#h-auth").innerHTML = b.workAuth ? `<strong>Work Authorization:</strong> ${esc(b.workAuth)}` : "";
  $("#h-gh").href = b.github; $("#h-li").href = b.linkedin;
  $("#h-gh").target = $("#h-li").target = "_blank"; $("#h-gh").rel = $("#h-li").rel = "noopener";
  $("#c-li").href = b.linkedin; $("#c-gh").href = b.github;
  $("#c-li").target = $("#c-gh").target = "_blank";
  if (b.email) { const m = $("#c-mail"); m.hidden = false; m.href = `mailto:${b.email}?subject=${encodeURIComponent("SDET opportunity for " + b.name)}`; }
  $("#yr").textContent = new Date().getFullYear(); $("#f-name").textContent = b.name;

  $("#stats").innerHTML = R.stats.map((s) =>
    `<div class="card stat reveal"><b data-count="${s.value}" data-pre="${s.prefix || ""}" data-suf="${s.suffix || ""}">0</b><span>${esc(s.label)}</span></div>`).join("");

  $("#about-card").innerHTML = R.about.map((p) => `<p style="margin:0 0 .9rem">${esc(p)}</p>`).join("") + `<p class="note" style="margin:0">📍 ${esc(b.location)} · 🗣 ${esc((R.spokenLanguages || []).join(", "))}</p>`;
  $("#about-chips").innerHTML = R.aboutChips.map((t) => `<span class="chip core">${esc(t)}</span>`).join("");

  /* ---------- experience: employer cards with expandable client engagements ---------- */
  $("#timeline").innerHTML = R.experience.map((e, ei) => `
    <article class="card emp reveal">
      <div class="top"><h3>${esc(e.company)} <span class="co">· ${esc(e.role)}</span></h3>
        <span class="when">${esc(e.start)} – ${esc(e.end)} · ${esc(e.location)}</span></div>
      ${e.blurb ? `<p class="note" style="margin:.3rem 0 0">${esc(e.blurb)}</p>` : ""}
      <div class="engs">${e.engagements.map((g, gi) => `
        <details class="eng" id="${g.client === "Mondelez" ? "mondelez-experience" : `eng-${ei}-${gi}`}" data-caps="${esc(g.caps.join("|"))}" data-client="${esc(g.client)}" ${ei === 0 && gi === 0 ? "open" : ""}>
          <summary>
            <span class="eng-name">${esc(g.client)}</span>
            <span class="chip dom">${esc(g.domain)}</span>
            <span class="eng-when">${esc(g.period)}</span>
            <span class="chev" aria-hidden="true">▾</span>
          </summary>
          <div class="eng-body">
            ${g.project ? `<p class="proj">${esc(g.project)}</p>` : ""}
            <p>${esc(g.summary)}</p>
            <div class="chips">${g.stack.map((s) => `<span class="chip core">${esc(s)}</span>`).join("")}</div>
            <ul>${g.bullets.map((x) => `<li>${esc(x.text)}</li>`).join("")}</ul>
          </div>
        </details>`).join("")}
      </div>
    </article>`).join("");

  // capability filter
  const filters = $("#filters");
  filters.innerHTML = `<button class="chip fbtn on" data-cap="">All</button>` + R.capabilities.map((c) => `<button class="chip fbtn" data-cap="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join("");
  filters.addEventListener("click", (e) => {
    const btn = e.target.closest(".fbtn"); if (!btn) return;
    const cap = btn.dataset.cap;
    filters.querySelectorAll(".fbtn").forEach((x) => { x.classList.toggle("on", x === btn); x.setAttribute("aria-pressed", x === btn); });
    document.querySelectorAll("details.eng").forEach((d) => {
      const match = !cap || d.dataset.caps.split("|").includes(cap);
      d.hidden = !match; if (cap && match) d.open = true;
    });
    document.querySelectorAll("article.emp").forEach((a) => { a.hidden = ![...a.querySelectorAll("details.eng")].some((d) => !d.hidden); });
    const all = document.querySelectorAll("details.eng"), shown = [...all].filter((d) => !d.hidden).length, st = $("#filter-status");
    st.hidden = !cap;
    if (cap) { st.innerHTML = `Showing ${shown} of ${all.length} engagements matching <b>${esc(cap)}</b> · <button class="btn small" id="reset-filter">Reset filter</button>`; $("#reset-filter").onclick = () => filters.querySelector('[data-cap=""]').click(); }
    window.Track && Track.event("filter_capability", { cap: cap || "all" }, { notify: false });
  });
  $("#expand").onclick = () => document.querySelectorAll("details.eng:not([hidden])").forEach((d) => (d.open = true));
  $("#collapse").onclick = () => document.querySelectorAll("details.eng").forEach((d) => (d.open = false));
  // which clients get opened = recruiter interest signal
  document.addEventListener("toggle", (e) => {
    if (e.target.matches && e.target.matches("details.eng") && e.target.open && window.Track) Track.event("engagement_open", { client: e.target.dataset.client }, { notify: false });
  }, true);

  /* ---------- skills + certs/education ---------- */
  $("#skills-grid").innerHTML = R.skillGroups.map((g) => `
    <div class="card reveal"><h3>${esc(g.group)}</h3>
      <div class="chips">${g.items.map((i) => `<span class="chip${i.show ? " core" : ""}">${esc(i.name)}</span>`).join("")}</div></div>`).join("") +
    `<div class="card reveal"><h3>Certifications</h3><ul class="plain">${R.certifications.map((c) => `<li><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)} ↗</a></li>`).join("")}</ul>
      <h3 style="margin-top:1.2rem">Education</h3><p class="note" style="margin:.3rem 0 0">${R.education.map((x) => `${esc(x.degree)}, ${esc(x.school)} (${esc(x.year)})`).join("<br>")}</p></div>`;

  /* ---------- case studies ---------- */
  $("#stories-grid").innerHTML = R.caseStudies.map((c) => `
    <article class="card story reveal">
      <div class="chips" style="margin:0 0 .6rem"><span class="chip dom">${esc(c.client)}</span>${c.stack.map((t) => `<span class="chip core">${esc(t)}</span>`).join("")}</div>
      <h3>${esc(c.title)}</h3>
      <div class="story-outcome"><p class="outcome-label">Outcome</p><p>${esc(c.outcome)}</p>${c.metric ? `<div class="metric"><b class="grad-text">${esc(c.metric.value)}</b><span>${esc(c.metric.label)}</span></div>` : ""}</div>
      <div class="story-block"><h4>Problem</h4><p>${esc(c.problem)}</p></div>
      <div class="story-block"><h4>Approach</h4><ul>${c.approach.map((a) => `<li>${esc(a)}</li>`).join("")}</ul></div>
    </article>`).join("");

  const artifactCopy = {
    execution: "Playwright, Appium, API and performance suites run in CI across the layers that matter to the product.",
    evidence: "Console, network, accessibility and test-report evidence make failures diagnosable instead of just red.",
    release: "Thresholds, report history and reviewed failures turn quality signals into a release decision the team can trust."
  };
  document.querySelectorAll(".artifact-tab").forEach((tab) => tab.addEventListener("click", () => {
    const key = tab.dataset.artifact;
    document.querySelectorAll(".artifact-tab").forEach((item) => {
      const active = item === tab;
      item.classList.toggle("on", active);
      item.setAttribute("aria-selected", active);
    });
    $("#artifact-panel").textContent = artifactCopy[key];
    document.querySelectorAll("[data-artifact-node]").forEach((node) => node.classList.toggle("active", node.dataset.artifactNode === key));
  }));

  /* ---------- CI/CD pipeline diagram: tabs highlight the nodes and lines of one flow ---------- */
  const pipeCopy = {
    run: "A project repo calls the shared reusable workflow. A fast quality gate (install, lint/typecheck, unit) stops bad builds early; the real suite then runs, and a summary job always publishes the result, even when tests are red.",
    view: "A scheduled orchestrator (Mondays, or on demand) triggers every repo in parallel, waits, and merges the results into one DASHBOARD.md: pipelines green, pass rate, per-repo history and failures that need attention.",
    evidence: "Every run leaves inspectable proof: JUnit/JSON results, HTML reports and traces, PNG screenshots of each project's QA dashboard, plus a Run Summary page with a coloured Mermaid flow and slowest tests."
  };
  const PX = [95, 285, 475, 665, 855], PT = 70, PB = 270;
  const pipeBase = {
    w: 960, h: 340, minW: 860, title: "workflow — github-actions-sdet-pipeline",
    labels: [{ x: 14, y: 22, text: "PER-REPO PIPELINE" }, { x: 14, y: 208, text: "PORTFOLIO ORCHESTRATION & EVIDENCE" }],
    nodes: [
      { id: "repos", x: PX[0], y: PT, kind: "teal", title: "Project repos", sub: "ci.yml · ~30 lines" },
      { id: "reuse", x: PX[1], y: PT, kind: "blue", title: "Reusable workflow", sub: "sdet-pipeline.yml" },
      { id: "gate", x: PX[2], y: PT, kind: "purple", title: "Quality gate", sub: "lint · typecheck · unit" },
      { id: "tests", x: PX[3], y: PT, kind: "blue", title: "Automated tests", sub: "real suite · reports" },
      { id: "sum", x: PX[4], y: PT, kind: "amber", title: "Pipeline summary", sub: "always runs" },
      { id: "fail", x: PX[2], y: 170, w: 130, kind: "red", title: "Fail fast", sub: "bad build stops early" },
      { id: "dash", x: PX[0], y: PB, kind: "teal", title: "Portfolio dashboard", sub: "weekly cron + manual" },
      { id: "md", x: PX[1], y: PB, kind: "amber", title: "DASHBOARD.md", sub: "all repos, one view" },
      { id: "art", x: PX[2], y: PB, kind: "amber", title: "Artifacts", sub: "results · reports" },
      { id: "snap", x: PX[3], y: PB, kind: "amber", title: "Dashboard snapshot", sub: "headless Chromium PNGs" },
      { id: "runp", x: PX[4], y: PB, kind: "amber", title: "Run Summary page", sub: "Mermaid flow · pass rate" }
    ],
    edges: [
      { id: "r1", from: "repos", to: "reuse" }, { id: "r2", from: "reuse", to: "gate" },
      { id: "r3", from: "gate", to: "tests", label: "pass", tone: "green" }, { id: "r4", from: "tests", to: "sum" },
      { id: "f1", from: "gate", to: "fail", label: "fail", tone: "red" },
      { id: "v1", from: "dash", to: "repos", label: "triggers" }, { id: "v2", from: "dash", to: "md" },
      { id: "e1", from: "tests", to: "art" }, { id: "e2", from: "tests", to: "snap" }, { id: "e3", from: "sum", to: "runp" }
    ],
    dim: true
  };
  const pipeViews = {
    run: { extra: ["f1"], steps: [
      ["r1", "A push or pull request: the project's ~30-line ci.yml calls the shared reusable workflow."],
      ["r2", "The reusable workflow starts with a fast quality gate: install, lint/typecheck and unit tests."],
      ["r3", "Gate is green, so the real suite runs. A red gate takes the FAIL branch and stops the build early."],
      ["r4", "The summary job always runs and publishes the result, even when tests are red."]] },
    view: { steps: [
      ["v1", "A scheduled orchestrator (Mondays, or on demand) triggers every repo's pipeline in parallel and waits."],
      ["v2", "Results from all repos merge into one DASHBOARD.md: pipelines green, pass rate, per-repo history and failures needing attention."]] },
    evidence: { steps: [
      ["e1", "Every run uploads inspectable artifacts: JUnit/JSON results, HTML reports and traces."],
      ["e2", "A headless Chromium run captures PNG snapshots of each project's QA dashboard."],
      ["e3", "The summary job writes a Run Summary page: coloured Mermaid flow, pass rate and slowest tests."]] }
  };
  const pipeHost = $("#pipe-canvas");
  const pipeFc = pipeHost && window.FlowCanvas ? FlowCanvas.mount(pipeHost, { caption: true }) : null;
  const setPipe = (key) => {
    document.querySelectorAll(".pipe-tab").forEach((t) => { const on = t.dataset.pipe === key; t.classList.toggle("on", on); t.setAttribute("aria-selected", on); });
    const panel = $("#pipe-panel"); if (panel) panel.textContent = pipeCopy[key];
    if (pipeFc) pipeFc.load({ ...pipeBase, ...pipeViews[key] }, { autoplay: true });
  };
  document.querySelectorAll(".pipe-tab").forEach((t) => t.addEventListener("click", () => setPipe(t.dataset.pipe)));
  if ($("#pipe-panel")) setPipe("run");


  /* ---------- Agent / MCP flows: data-driven animated canvas, auto-loops or step through ---------- */
  const FL = window.AGENT_FLOWS, flowHost = $("#flow-canvas");
  if (FL && flowHost && window.FlowCanvas) {
    const CX = [102, 335, 565, 798], CY = [75, 215];
    const names = Object.keys(FL); let cur = names[0];
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tabs = $("#flow-tabs");
    tabs.innerHTML = names.map((k) => `<button class="chip pipe-tab" type="button" role="tab" data-flow="${esc(k)}" aria-selected="false">${esc(FL[k].tab)}</button>`).join("");
    const toSpec = (f) => ({
      w: 900, h: 290, minW: 820, title: `workflow — ${f.title}`,
      nodes: Object.entries(f.nodes).map(([id, n]) => ({ id, x: CX[n.c], y: CY[n.r], w: 176, kind: n.kind, title: n.label, sub: n.sub })),
      edges: f.edges.map(([id, from, to, both]) => ({ id, from, to, both: !!both })),
      steps: f.steps
    });
    const paint = (i) => $("#flow-steps").querySelectorAll("li").forEach((li, k) => {
      li.classList.toggle("on", k === i); li.classList.toggle("done", k < i);
      const b = li.firstElementChild; if (k === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    const fc = FlowCanvas.mount(flowHost, { onStep: paint, onState: (s) => { $("#flow-play").textContent = s.playing ? "❚❚ Pause" : "▶ Play"; } });
    const select = (k) => {
      cur = k; const f = FL[k];
      $("#flow-summary").textContent = `${f.title}. ${f.summary}`;
      $("#flow-human").textContent = f.human;
      $("#flow-steps").innerHTML = f.steps.map(([, t], i) => `<li><button type="button" data-step="${i}">${esc(t)}</button></li>`).join("");
      tabs.querySelectorAll("[data-flow]").forEach((t) => { const on = t.dataset.flow === k; t.classList.toggle("on", on); t.setAttribute("aria-selected", on); });
      fc.load(toSpec(f), { autoplay: true });
    };
    tabs.addEventListener("click", (e) => { const t = e.target.closest("[data-flow]"); if (t) select(t.dataset.flow); });
    $("#flow-prev").onclick = () => fc.prev();
    $("#flow-next").onclick = () => fc.next();
    $("#flow-play").onclick = () => fc.toggle();
    $("#flow-steps").addEventListener("click", (e) => { const b = e.target.closest("[data-step]"); if (b) fc.goto(+b.dataset.step); });
    document.addEventListener("click", (e) => { const b = e.target.closest("[data-showflow]"); if (!b) return; select(b.dataset.showflow); $("#agent-flows").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); });
    window.__flows = FL;
    select(cur);
  }

  /* ---------- repo showcase: two tracks, with live GitHub links once repositories are public ---------- */
  const toolingNames = new Set(["qa-manual-test-case-creation-python", "agile-board-dsu-tracker-python", "app-build-deployment-tool"]);
  const isToolingRepo = (x) => toolingNames.has(x.name) || (x.stack || []).some((t) => ["MCP", "Jira", "Claude"].includes(t));
  const toolingContext = (x) => {
    if (x.name === "qa-manual-test-case-creation-python") return "Connects Jira stories, Claude and Excel/CSV; removes the manual story-to-test-plan authoring loop with reviewable drafts, UAT plans and linked-bug coverage.";
    if (x.name === "agile-board-dsu-tracker-python") return "Connects Jira filter exports to sprint, DSU and history views; removes manual status synthesis and surfaces delivery risk earlier.";
    if (x.name === "app-build-deployment-tool") return "Connects Git, Maven and a Windows service with health checks and rollback; removes manual build-and-deploy steps and failed-release recovery work.";
    if (x.name === "accessibility-testing-python") return "Connects Chrome, Edge and axe-core through MCP; removes cross-browser scan and report collation work.";
    if (x.name === "locust-performance-python") return "Connects Claude Code, public APIs and performance reports through MCP; removes the handoff between test design, execution and analysis.";
    return "Connects test execution to an inspectable MCP workflow, reducing repetitive setup and analysis work.";
  };
  const frameworkContext = (x) => `${x.stack.some((t) => /performance|k6|locust/i.test(t)) ? "Threshold-gated performance" : "CI-ready execution"} · parallelizable runs · diagnostics and report history`;
  /* ---------- interactive architecture: animated stage canvas linked to the folder tree ---------- */
  const archSteps = {};
  function archStage(name) {
    const n = name.toLowerCase();
    if (/^(tests?|features|collections|environments|testdata|data|demo|demo-?app|apps|scenarios|specs?|uitests|playwrighttests|demoshop)$/.test(n)) return 0;
    if (/^(qa_dashboard|dashboard|reporters|results|grafana|docs|assets|static)$|dashboard|store/.test(n)) return 3;
    if (/^(runners|scripts|\.github|\.mvn|\.vscode|config|app\.py|server\.py|mcp_runner\.py|demoshop\.xcodeproj)$/.test(n)) return 2;
    return 1;
  }
  function archUI(map, i) {
    const steps = archSteps[map.dataset.repo], st = steps[i];
    const paths = [...map.querySelectorAll(".repo-node")];
    paths.forEach((b) => { b.classList.toggle("rel", +b.dataset.stage === i); b.classList.toggle("pick", map._picked === b && +b.dataset.stage === i); });
    const related = paths.filter((b) => +b.dataset.stage === i).map((b) => `<code>${b.dataset.path}</code>`).join("");
    map.querySelector(".arch-detail b").textContent = `Stage ${i + 1} of ${steps.length} · ${st.title}`;
    map.querySelector(".arch-detail p").textContent = st.detail;
    map.querySelector(".arch-detail-paths").innerHTML = related ? `<span>Related paths</span>${related}` : "";
  }
  function archMount(map) {
    if (map._fc || !window.FlowCanvas) return;
    const steps = archSteps[map.dataset.repo], kinds = ["teal", "blue", "purple", "amber"];
    const play = map.querySelector('[data-arch="play"]');
    map._fc = FlowCanvas.mount(map.querySelector(".arch-canvas"), {
      onStep: (i) => archUI(map, i),
      onState: (st) => { play.textContent = st.playing ? "❚❚ Pause" : "▶ Play flow"; }
    });
    const pos = [[140, 62], [420, 62], [420, 188], [140, 188]];   // 2×2 snake: → ↓ ←
    map._fc.load({
      w: 560, h: 250, minW: 460, title: `workflow — ${map.dataset.repo}`,
      nodes: steps.map((st, i) => ({ id: "s" + i, x: pos[i % 4][0], y: pos[i % 4][1], w: 220, kind: kinds[i % 4], title: st.title, sub: st.detail })),
      edges: steps.slice(1).map((_, i) => ({ id: "e" + i, from: "s" + i, to: "s" + (i + 1) })),
      steps: steps.map((st, i) => [i ? "e" + (i - 1) : "@s0", st.detail])
    }, { autoplay: true });
  }
  document.addEventListener("click", (e) => {
    const map = e.target.closest(".repo-map"); if (!map || !map._fc) return;
    const node = e.target.closest(".repo-node"), ctl = e.target.closest("[data-arch]");
    if (node) { map._picked = node; map._fc.goto(+node.dataset.stage); }
    else if (ctl) {
      map._picked = null; const act = ctl.dataset.arch, fc = map._fc;
      if (act === "prev") fc.prev(); else if (act === "next") fc.next(); else if (act === "reset") fc.goto(0); else if (act === "play") fc.toggle();
    }
  });
  document.addEventListener("toggle", (e) => {
    const d = e.target; if (!d.classList || !d.classList.contains("repo-map-disclosure") || !d.open) return;
    const map = d.querySelector(".repo-map"); if (map) archMount(map);
  }, true);
  const renderRepoMap = (x) => {
    const map = window.REPO_ARCHITECTURES && window.REPO_ARCHITECTURES[x.name];
    if (!map) return "";
    if (map.unavailable) return `<details class="repo-map-disclosure">
      <summary class="btn small">Repository map unavailable</summary>
      <p class="repo-map-unavailable" role="status">GitHub returned 404 for this repository name, so its folder structure could not be verified.</p>
    </details>`;
    const folders = map.folders.map((name) => `<li><button type="button" class="repo-node" data-stage="${archStage(name)}" data-path="${esc(name)}/"><span class="repo-map-icon" aria-hidden="true">▰</span><code>${esc(name)}/</code></button></li>`);
    const files = (map.files || []).map((name) => `<li><button type="button" class="repo-node" data-stage="${archStage(name)}" data-path="${esc(name)}"><span class="repo-map-icon file" aria-hidden="true">▤</span><code>${esc(name)}</code></button></li>`);
    const structureNodes = [...folders, ...files].join("");
    const architecture = repoArchitecture(x, map);
    archSteps[x.name] = architecture.steps;
    return `<details class="repo-map-disclosure">
      <summary class="btn small">⌘ View architecture</summary>
      <div class="repo-map" role="region" aria-label="Repository architecture for ${esc(x.name)}" data-repo="${esc(x.name)}">
        <header class="repo-map-heading">
          <div><small>${esc(architecture.kind === "qe-tool" ? "AI · MCP · QE TOOLING" : "TEST AUTOMATION ARCHITECTURE")}</small><h4>${esc(x.name)}</h4></div>
          <span class="repo-map-verified"><i aria-hidden="true"></i> Structure verified</span>
        </header>
        <div class="repo-map-layout">
          <section class="repo-tree" aria-label="Repository folders">
            <h5>Repository structure</h5>
            <div class="repo-tree-root"><span class="repo-tree-icon" aria-hidden="true">⌂</span><b>${esc(x.name)}</b></div>
            <ul class="repo-map-nodes">${structureNodes}</ul>
            <p class="repo-map-caption">Click a path to see which stage it serves · verified from GitHub</p>
          </section>
          <section class="repo-flow" aria-label="Project workflow">
            <h5>${esc(architecture.flowTitle)}</h5>
            <div class="arch-canvas"></div>
            <div class="arch-detail" aria-live="polite"><b></b><p></p><div class="arch-detail-paths"></div></div>
            <div class="arch-controls">
              <button type="button" class="btn small" data-arch="prev">‹ Back</button>
              <button type="button" class="btn small primary" data-arch="play">▶ Play flow</button>
              <button type="button" class="btn small" data-arch="next">Next ›</button>
              <button type="button" class="btn small" data-arch="reset">Reset</button>
            </div>
            <p class="repo-map-caption">Click a stage, step through, or press play. Workflow summarized from the project description and stack.</p>
          </section>
        </div>
      </div>
    </details>`;
  };
  function repoArchitecture(repo, tree) {
    const name = repo.name, stack = repo.stack || [], desc = repo.desc || "";
    if (name === "accessibility-testing-python") return { kind: "qe-tool", flowTitle: "From page scan to accessibility evidence", steps: [
      { title: "Choose a page", detail: "URL + Chrome or Edge" },
      { title: "Scan & review", detail: "axe-core + manual WCAG checklist" },
      { title: "MCP assessment", detail: "Browser results combined per run" },
      { title: "Compare & report", detail: "Screenshots · history · dashboard" }
    ] };
    if (name === "qa-manual-test-case-creation-python") return { kind: "qe-tool", flowTitle: "Story to reviewed test plan", steps: [
      { title: "Story source", detail: "Jira export file or live API · linked bugs" },
      { title: "AI draft", detail: "Test cases + UAT plan via the local MCP server" },
      { title: "Human review", detail: "Edit, approve, decide on linked bugs" },
      { title: "Test plan", detail: "Approved cases + UAT plan → Excel / CSV" }
    ] };
    if (name === "agile-board-dsu-tracker-python") return { kind: "qe-tool", flowTitle: "Turn Jira exports into team signals", steps: [
      { title: "Jira filter export", detail: "Local sample or team data" },
      { title: "Agile workspace", detail: "Sprint board + DSU calendar" },
      { title: "Risk & history", detail: "Status trends and delivery signals" },
      { title: "Team insight", detail: "Dashboard · optional MCP tools" }
    ] };
    if (name === "app-build-deployment-tool") return { kind: "qe-tool", flowTitle: "Commit to verified deployment", steps: [
      { title: "Fetch & build", detail: "Git pull · Maven package" },
      { title: "Stop & deploy", detail: "Backup previous JAR · swap · start service" },
      { title: "Verify", detail: "Health check · automatic rollback on failure" },
      { title: "History & alerts", detail: "Live logs · one-click rollback · Teams" }
    ] };
    if (name === "locust-performance-python") return { kind: "qe-tool", flowTitle: "Design, run and analyze load tests", steps: [
      { title: "Scenario design", detail: "HAR capture → Locust scenario" },
      { title: "Load execution", detail: "Python users against demo APIs" },
      { title: "Quality gate", detail: "Thresholds + pass / fail analysis" },
      { title: "Evidence", detail: "HTML / PDF · history · MCP insights" }
    ] };
    if (/^k6-performance-/.test(name)) return { kind: "performance", flowTitle: "Load test to release signal", steps: [
      { title: "Test scenarios", detail: `${stack[0]} ${stack.includes("TypeScript") ? "· TypeScript" : "· JavaScript"}` },
      { title: "Load execution", detail: "Public demo APIs · scripted workloads" },
      { title: "Live telemetry", detail: "Prometheus → provisioned Grafana" },
      { title: "CI quality gate", detail: "Thresholds · results · reports" }
    ] };
    if (name === "postman-newman-api") return { kind: "api", flowTitle: "Collection to API quality signal", steps: [
      { title: "Collections & data", detail: "Requests · environments · test data" },
      { title: "Newman / CLI", detail: "Chained, data-driven API runs" },
      { title: "Contract checks", detail: "Auth paths · JSON schema validation" },
      { title: "Evidence", detail: "CI · reporters · local QA dashboard" }
    ] };
    if (name === "rest-assured-java") return { kind: "api", flowTitle: "API tests to contract confidence", steps: [
      { title: "Test scenarios", detail: "Java · TestNG · REST Assured" },
      { title: "Service checks", detail: "Requests · response assertions" },
      { title: "Contract safety", detail: "JSON schema · WireMock contracts" },
      { title: "Evidence", detail: "Parallel runs · latency · QA dashboard" }
    ] };
    if (/^xcuitest-/.test(name)) return { kind: "mobile", flowTitle: "Native app to simulator evidence", steps: [
      { title: "Sample app", detail: name.includes("tvos") ? "SwiftUI streaming app · tvOS" : "SwiftUI shopping app · iOS / iPadOS" },
      { title: "Screen & component objects", detail: "Swift sources · accessible locators" },
      { title: "XCUITest runs", detail: "Platform simulator · UI test suite" },
      { title: "Run evidence", detail: "Structured events · standalone dashboard" }
    ] };
    if (name === "playwright-csharp-mstest") return { kind: "web", flowTitle: "UI test to QA report", steps: [
      { title: "MSTest scenarios", detail: "C# test project · Playwright config" },
      { title: "Page objects", detail: "Reusable UI interactions" },
      { title: "Browser execution", detail: "Playwright · demo store" },
      { title: "Run evidence", detail: "QA dashboard · failure diagnostics" }
    ] };
    if (stack.includes("Cypress")) return { kind: "web", flowTitle: "Browser test to quality dashboard", steps: [
      { title: "Cypress specs", detail: "JavaScript · reusable test helpers" },
      { title: "Page objects & locators", detail: "YAML · self-healing queries" },
      { title: "Browser execution", detail: "Cypress · demo store · API monitors" },
      { title: "Run evidence", detail: "Reporters · QA dashboard · MCP tools" }
    ] };
    if (stack.includes("Appium") || stack.includes("WebDriverIO")) return { kind: "mobile", flowTitle: "Mobile scenario to device evidence", steps: [
      { title: "BDD scenarios", detail: stack.includes("Cucumber") ? "Gherkin features · step definitions" : "TestNG / native test cases" },
      { title: "Screens & actions", detail: "Reusable page / screen objects" },
      { title: "Device execution", detail: `${stack.filter((s) => ["Appium", "WebDriverIO"].includes(s)).join(" · ")} · local or cloud farm` },
      { title: "Run evidence", detail: "Device diagnostics · reports · dashboard" }
    ] };
    if (stack.some((s) => ["Playwright", "Selenium"].includes(s))) {
      const framework = stack.find((s) => ["Playwright", "Selenium"].includes(s));
      const bdd = stack.some((s) => /Cucumber|BehaveX/.test(s));
      return { kind: "web", flowTitle: "Test design to browser evidence", steps: [
        { title: bdd ? "BDD scenarios" : "Test specifications", detail: bdd ? "Features · steps · test hooks" : `${stack.filter((s) => /pytest|TestNG|JUnit|MSTest/.test(s)).join(" · ") || "Framework test runner"} cases` },
        { title: "Page objects & locators", detail: "Reusable UI actions · test data" },
        { title: "Browser execution", detail: `${framework} · diagnostics · parallel runs` },
        { title: "Run evidence", detail: `${tree.folders.includes("reporters") ? "Reporters · " : ""}QA dashboard · failure analysis` }
      ] };
    }
    return { kind: "web", flowTitle: "Project structure to test evidence", steps: [
      { title: "Test inputs", detail: `${stack.slice(0, 2).join(" · ") || "Project-specific scenarios"}` },
      { title: "Reusable components", detail: "Organized source and test modules" },
      { title: "Execution", detail: desc.split(/[.:;]/)[0] || "Project test runner" },
      { title: "Evidence", detail: `${tree.folders.includes("qa_dashboard") ? "QA dashboard" : "Reports and results"} · diagnostics` }
    ] };
  }
  function renderShowcase(pub = new Set()) {
    const list = R.showcase || []; if (!list.length) return;
    const renderTrack = (hostId, summaryId, items, label) => {
      const host = $(hostId); const summary = $(summaryId); if (!host || !summary) return;
      const open = items.filter((x) => pub.has(x.name)).length;
      const techs = new Set(items.flatMap((x) => x.stack)).size;
      summary.innerHTML = `<b>${items.length} repositories</b><span>${techs} technologies${open ? ` · ${open} public` : ""}</span>`;
      host.innerHTML = items.map((x) => {
        const isPub = pub.has(x.name);
        const context = label === "tooling" ? toolingContext(x) : frameworkContext(x);
        return `<article class="repo-tile">
          <div class="repo-tile-head">${isPub ? `<a href="https://github.com/${esc(C.githubUser)}/${esc(x.name)}" target="_blank" rel="noopener"><b>${esc(x.name)} ↗</b></a>` : `<b>${esc(x.name)}</b>`}</div>
          <p>${esc(x.desc)}</p>
          <div class="chips">${x.stack.map((t) => `<span class="chip core">${esc(t)}</span>`).join("")}</div>
          <p class="track-context">${esc(context)}</p>
          <div class="tile-actions">${label === "tooling" && window.AGENT_FLOWS && window.AGENT_FLOWS[x.name] ? `<button class="btn small" data-showflow="${esc(x.name)}">⌁ View flow</button>` : ""}${x.demo ? `<button class="btn small" data-demo="${esc(x.demo)}" data-name="${esc(x.name)}">▶ Watch demo</button>` : ""}</div>
          ${renderRepoMap(x)}
        </article>`;
      }).join("");
    };
    renderTrack("#frameworks-grid", "#frameworks-summary", list.filter((x) => !isToolingRepo(x)), "frameworks");
    renderTrack("#tooling-grid", "#tooling-summary", list.filter(isToolingRepo), "tooling");
  }
  window.__renderShowcase = renderShowcase; renderShowcase();
  document.addEventListener("click", (e) => {
    const d = e.target.closest("[data-demo]"); if (!d) return;
    let dlg = $("#demo-dlg");
    if (!dlg) {
      dlg = document.createElement("dialog"); dlg.id = "demo-dlg";
      dlg.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:.5rem"><b id="demo-title"></b><button class="btn small" id="demo-close">✕ Close</button></div>
        <video controls playsinline preload="metadata" controlsList="nodownload noplaybackrate" disablePictureInPicture style="width:100%;border-radius:8px;background:#000"></video>`;
      document.body.appendChild(dlg);
      const v = dlg.querySelector("video"); v.addEventListener("contextmenu", (ev) => ev.preventDefault());
      const close = () => { v.pause(); dlg.close(); };
      dlg.querySelector("#demo-close").onclick = close;
      dlg.addEventListener("click", (ev) => { if (ev.target === dlg) close(); });
      dlg.addEventListener("close", () => v.pause());
    }
    dlg.querySelector("#demo-title").textContent = d.dataset.name + " - demo";
    const v = dlg.querySelector("video"); v.src = d.dataset.demo; dlg.showModal(); v.play().catch(() => {});
    if (window.Track) Track.event("repo_demo_play", { repo: d.dataset.name });
  });

  /* ---------- GitHub: live repos ---------- */
  const repoCard = (name, desc, meta, url) => `
    <a class="card repo reveal" href="${esc(url)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none">
      <h3>📦 ${esc(name)}</h3><p>${esc(desc || "No description yet.")}</p><div class="meta">${meta}</div></a>`;
  $("#projects-grid").innerHTML = repoCard(`${b.github.split("/").pop()} on GitHub`, "Browse my repositories: automation frameworks, test utilities and experiments.", "↗ github.com", b.github);

  async function loadRepos() {
    const u = C.githubUser; if (!u) return;
    try {
      let repos = JSON.parse(sessionStorage.getItem("repos:" + u) || "null");
      if (!repos) {
        const r = await fetch(`https://api.github.com/users/${encodeURIComponent(u)}/repos?per_page=100&sort=updated`);
        if (!r.ok) throw new Error(r.status);
        repos = await r.json(); sessionStorage.setItem("repos:" + u, JSON.stringify(repos));
      }
      repos = repos.filter((x) => !x.fork && !x.archived);
      renderShowcase(new Set(repos.map((x) => x.name)));
      if (C.pinnedRepos.length) repos = C.pinnedRepos.map((n) => repos.find((x) => x.name === n)).filter(Boolean);
      else repos = repos.sort((a, c) => c.stargazers_count - a.stargazers_count || new Date(c.pushed_at) - new Date(a.pushed_at)).slice(0, 6);
      if (!repos.length) return;
      $("#projects-grid").innerHTML = repos.map((x) => repoCard(x.name, x.description,
        `${x.language ? "● " + esc(x.language) : ""}<span>★ ${x.stargazers_count}</span><span>⑂ ${x.forks_count}</span>`, x.html_url)).join("");
      $("#gh-note").innerHTML = `Live from <a href="https://github.com/${esc(u)}" target="_blank" rel="noopener">github.com/${esc(u)}</a>`;
      if (C.showContribChart) {
        const c = $("#contrib"); c.hidden = false;
        c.innerHTML = `<img alt="GitHub contribution graph for ${esc(u)}" loading="lazy" src="https://ghchart.rshah.org/6d5ef0/${encodeURIComponent(u)}" onerror="this.closest('#contrib').hidden=true">`;
      }
    } catch (_) { /* keep fallback card */ }
  }
  loadRepos();

  /* ---------- dashboard (computed from R.experience) ---------- */
  const companies = new Set(R.experience.map((e) => e.company));
  const toolCount = R.skillGroups.reduce((n, g) => n + g.items.length, 0);
  const kpis = [
    { label: "Client engagements", value: engs.length, note: `across ${companies.size} employers` },
    { label: "Industries", value: new Set(engs.map((g) => g.domain.split("/")[0].trim())).size, note: "finance, health, telecom, retail, energy, CPG" },
    { label: "Capabilities applied", value: R.capabilities.length, note: "UI · mobile · API · perf · data · AI" },
    { label: "Tools & technologies", value: toolCount, note: "frameworks, languages, CI/CD, test mgmt" }
  ];
  $("#kpis").innerHTML = kpis.map((k) => `<div class="card kpi reveal"><h3>${esc(k.label)}</h3>
    <b class="grad-text" data-count="${k.value}" data-suf="" data-pre="">0</b><span>${esc(k.note)}</span></div>`).join("");

  // Gantt: one row per engagement
  (function gantt() {
    const num = (s) => { const [y, m] = s.split("-").map(Number); return y + (m - 1) / 12; };
    const rows = [...engs].sort((a, c) => num(c.from) - num(a.from) || num(c.to) - num(a.to));
    const min = Math.floor(Math.min(...rows.map((r) => num(r.from)))), max = Math.ceil(Math.max(...rows.map((r) => num(r.to) + 1 / 12)));
    const W = 920, L = 210, rowH = 30, top = 26, H = top + rows.length * rowH + 8;
    const x = (v) => L + ((v - min) / (max - min)) * (W - L - 10);
    const color = { "Publicis Sapient": "var(--accent)", "TELUS": "var(--accent-2)", "SaskTel": "var(--warn)" };
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Timeline of ${rows.length} client engagements from ${min} to ${max}">`;
    for (let yr = min; yr <= max; yr += 2) s += `<line class="grid-l" x1="${x(yr)}" x2="${x(yr)}" y1="${top - 6}" y2="${H - 8}"/><text x="${x(yr)}" y="14" text-anchor="middle">${yr}</text>`;
    rows.forEach((r, i) => {
      const y = top + i * rowH, x1 = x(num(r.from)), w = Math.max(x(num(r.to) + 1 / 12) - x1, 6);
      s += `<text x="${L - 10}" y="${y + 17}" text-anchor="end">${esc(r.client.length > 30 ? r.client.slice(0, 29) + "…" : r.client)}</text>
        <rect x="${x1}" y="${y + 5}" width="${w}" height="18" rx="9" fill="${color[r.company] || "var(--accent)"}" opacity=".9"><title>${esc(r.client)} (${esc(r.company)}): ${esc(r.period)}</title></rect>`;
    });
    $("#gantt").innerHTML = s + `</svg><div class="chips" style="margin-top:.4rem">${Object.entries(color).map(([k, v]) => `<span class="chip"><span class="dot" style="background:${v}"></span>${k}</span>`).join("")}</div>`;
  })();

  // Capability matrix
  (function matrix() {
    const caps = R.capabilities;
    const sorted = [...engs].sort((a, c) => c.from.localeCompare(a.from));
    const total = caps.map((c) => engs.filter((g) => g.caps.includes(c)).length);
    $("#matrix").innerHTML = `<table class="matrix"><thead><tr><th>Engagement</th>${caps.map((c) => `<th scope="col"><span>${esc(c)}</span></th>`).join("")}</tr></thead><tbody>` +
      sorted.map((g) => `<tr><th scope="row">${esc(g.client)}<small>${esc(g.domain)}</small></th>${caps.map((c) => g.caps.includes(c) ? `<td class="on" aria-label="yes">●</td>` : `<td aria-label="no"></td>`).join("")}</tr>`).join("") +
      `</tbody><tfoot><tr><th scope="row">Engagements using it</th>${total.map((t) => `<td>${t}</td>`).join("")}</tr></tfoot></table>`;
  })();

  /* ---------- resume download buttons (tracked) ---------- */
  function fileDownload(href) { const a = document.createElement("a"); a.href = href; a.download = ""; document.body.appendChild(a); a.click(); a.remove(); }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-dl]"); if (!btn) return;
    e.preventDefault();
    const kind = btn.dataset.dl, f = C.resumeFiles || {};
    window.Track && Track.event("resume_download", { format: kind });
    document.querySelectorAll("details.menu").forEach((d) => d.removeAttribute("open"));
    if (kind === "pdf") f.pdf ? fileDownload(f.pdf) : window.open("resume.html?print=1" + (window.Track && Track.ref ? "&r=" + encodeURIComponent(Track.ref) : ""), "_blank");
    else f.docx ? fileDownload(f.docx) : E.downloadWord(E.defaultView(R));
  });
  document.addEventListener("click", (e) => { if (!e.target.closest("details.menu")) document.querySelectorAll("details.menu").forEach((d) => d.removeAttribute("open")); });

  /* ---------- mobile menu ---------- */
  const navEl = $("#nav-links"), menuBtn = $("#menu");
  const setMenu = (open) => { navEl.classList.toggle("open", open); menuBtn.setAttribute("aria-expanded", open); menuBtn.textContent = open ? "✕" : "☰"; menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu"); };
  menuBtn.addEventListener("click", () => setMenu(!navEl.classList.contains("open")));
  navEl.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("click", (e) => { if (!e.target.closest("header.nav")) setMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  /* ---------- count-up + reveal fallback ---------- */
  const io = new IntersectionObserver((es) => es.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target; io.unobserve(el);
    if (el.dataset.count) {
      const end = +el.dataset.count, pre = el.dataset.pre || "", suf = el.dataset.suf || "", t0 = performance.now();
      const step = (t) => { const p = Math.min((t - t0) / 1100, 1); el.textContent = pre + Math.round(end * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    } else el.classList.add("in");
  }), { threshold: 0.2 });
  document.querySelectorAll("[data-count], .reveal").forEach((el) => io.observe(el));
})();
