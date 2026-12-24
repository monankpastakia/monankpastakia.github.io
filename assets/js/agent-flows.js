/* Agent / MCP flow definitions for the "AI agents, MCP servers & QE tooling" track.
   Grid layout: col 0-3, row 0-1. kind: human | agent | mcp | system.
   Edges join horizontally adjacent nodes or vertically aligned nodes; both:true draws arrows on both ends.
   Each step lights one edge (and its two nodes); earlier steps stay lit. */
window.AGENT_FLOWS = {
  "qa-manual-test-case-creation-python": {
    tab: "Test Case Studio",
    title: "Jira story → reviewed test plan",
    summary: "Claude drafts test cases, a UAT plan and linked-bug coverage through MCP; nothing reaches the test plan until a tester approves it.",
    human: "Human checkpoint: a tester edits and approves every case before export.",
    nodes: {
      tester: { c: 0, r: 0, kind: "human",  label: "Tester",            sub: "picks a story" },
      app:    { c: 1, r: 0, kind: "system", label: "Test Case Studio",  sub: "web app · MCP client" },
      claude: { c: 2, r: 0, kind: "agent",  label: "Claude (headless)", sub: "claude -p" },
      mcp:    { c: 3, r: 0, kind: "mcp",    label: "MCP server",        sub: "story context · drafts · UAT · bugs" },
      jira:   { c: 3, r: 1, kind: "system", label: "Story data",        sub: "stories · QA sub-tasks · bugs" },
      review: { c: 1, r: 1, kind: "human",  label: "Review grid",       sub: "edit · approve · bug decisions" },
      out:    { c: 0, r: 1, kind: "system", label: "Excel / CSV plan",  sub: "approved cases + UAT plan" }
    },
    edges: [
      ["e1", "tester", "app"], ["e2", "app", "claude", true], ["e3", "claude", "mcp", true],
      ["e4", "mcp", "jira", true], ["e5", "app", "review"], ["e6", "review", "out"]
    ],
    steps: [
      ["e1", "Tester selects stories, the scenarios to cover, the access steps and how many cases."],
      ["e2", "The app builds the prompt (story, steps, scenarios, instructions, plain-language rule) and launches headless Claude."],
      ["e3", "Claude calls get_story_context, then save_test_case_draft; the UAT plan and bug coverage are saved the same way."],
      ["e4", "The MCP server reads the story, its QA sub-tasks, linked bugs and any existing cases, so drafts don't duplicate work."],
      ["e5", "Drafts open in the review grid with shared steps, flagged as AI-generated; QA decides on each linked bug."],
      ["e6", "Tester edits and approves; only approved cases and UAT scenarios are written to the Excel/CSV test plan."]
    ]
  },
  "agile-board-dsu-tracker-python": {
    tab: "Agile & DSU",
    title: "Jira exports → team insight",
    summary: "An MCP tool turns raw Jira filter exports into one self-contained sprint and stand-up dashboard.",
    human: "Human checkpoint: the scrum master owns the DSU notes; the dashboard only surfaces risk.",
    nodes: {
      sm:     { c: 0, r: 0, kind: "human",  label: "Scrum master",       sub: "asks for the report" },
      claude: { c: 1, r: 0, kind: "agent",  label: "Claude Code",        sub: "MCP client" },
      mcp:    { c: 2, r: 0, kind: "mcp",    label: "MCP server",         sub: "build_static_dashboard" },
      jira:   { c: 3, r: 0, kind: "system", label: "Jira filter exports", sub: "CSV · API optional" },
      html:   { c: 2, r: 1, kind: "system", label: "dashboard.html",     sub: "one file · no server" },
      board:  { c: 1, r: 1, kind: "system", label: "Sprint board · DSU", sub: "calendar · history · risk" },
      local:  { c: 0, r: 1, kind: "system", label: "Local files",        sub: "tracking file · snapshots" }
    },
    edges: [
      ["e1", "sm", "claude"], ["e2", "claude", "mcp", true], ["e3", "mcp", "jira", true],
      ["e4", "mcp", "html"], ["e5", "html", "board"], ["e6", "board", "local"]
    ],
    steps: [
      ["e1", "The scrum master asks for the sprint and DSU view of both teams."],
      ["e2", "Claude calls the build_static_dashboard MCP tool."],
      ["e3", "The server reads Jira filter exports (the live Jira API path is switched off by default)."],
      ["e4", "It generates one self-contained HTML file that runs offline with no credentials."],
      ["e5", "The board shows sprint progress, a DSU calendar and risk signals such as stale or blocked work."],
      ["e6", "Notes and history are saved to the local file system, never to a third-party service."]
    ]
  },
  "accessibility-testing-python": {
    tab: "Accessibility",
    title: "URL → cross-browser WCAG report",
    summary: "One prompt scans a page in Chrome and Edge with axe-core and returns a report plus a manual checklist.",
    human: "Human checkpoint: automation covers rules; a tester completes the 95-item manual checklist.",
    nodes: {
      qe:      { c: 0, r: 0, kind: "human",  label: "Tester",             sub: "gives a page URL" },
      claude:  { c: 1, r: 0, kind: "agent",  label: "Claude Code",        sub: "/run-accessibility-scan" },
      mcp:     { c: 2, r: 0, kind: "mcp",    label: "Accessibility MCP",  sub: "scan tool + prompt" },
      browser: { c: 3, r: 0, kind: "system", label: "Chrome + Edge",      sub: "real browsers" },
      axe:     { c: 3, r: 1, kind: "system", label: "axe-core",           sub: "508 · WCAG 2.x A/AA" },
      report:  { c: 2, r: 1, kind: "system", label: "Report per browser", sub: "results + screenshots" },
      dash:    { c: 1, r: 1, kind: "system", label: "Dashboard",          sub: "history · comparison" },
      manual:  { c: 0, r: 1, kind: "human",  label: "Manual test run",    sub: "pass · N/A · fail + notes" }
    },
    edges: [
      ["e1", "qe", "claude"], ["e2", "claude", "mcp", true], ["e3", "mcp", "browser", true],
      ["e4", "browser", "axe"], ["e5", "axe", "report"], ["e6", "report", "dash"], ["e7", "dash", "manual"]
    ],
    steps: [
      ["e1", "Tester gives Claude a page URL to assess."],
      ["e2", "Claude calls the scan tool on the local accessibility MCP server."],
      ["e3", "The server opens the page in Google Chrome and Microsoft Edge."],
      ["e4", "axe-core runs in each browser and returns violations, with a screenshot."],
      ["e5", "Results merge with the manual checklist into one assessment report per browser."],
      ["e6", "Reports land in scan history; the dashboard compares browsers and runs side by side."],
      ["e7", "A tester works through the manual checks and records pass, N/A or fail with evidence."]
    ]
  },
  "locust-performance-python": {
    tab: "Performance",
    title: "Recorded traffic → analysed load test",
    summary: "Claude designs, runs and interprets Locust tests through MCP, starting from a real HAR capture.",
    human: "Human checkpoint: the engineer sets the load goal and decides what the thresholds should be.",
    nodes: {
      eng:    { c: 0, r: 0, kind: "human",  label: "Performance engineer", sub: "sets the load goal" },
      claude: { c: 1, r: 0, kind: "agent",  label: "Claude Code",          sub: "designs · analyses" },
      mcp:    { c: 2, r: 0, kind: "mcp",    label: "perftest MCP server",  sub: "HAR + scenario tools" },
      har:    { c: 3, r: 0, kind: "system", label: "HAR capture",          sub: "recorded real traffic" },
      scen:   { c: 3, r: 1, kind: "system", label: "Locust scenario",      sub: "generated Python" },
      run:    { c: 2, r: 1, kind: "system", label: "Locust run",           sub: "public demo APIs" },
      dash:   { c: 1, r: 1, kind: "system", label: "Run-history dashboard", sub: "HTML/PDF · pass/fail gate" }
    },
    edges: [
      ["e1", "eng", "claude"], ["e2", "claude", "mcp", true], ["e3", "mcp", "har", true],
      ["e4", "har", "scen"], ["e5", "scen", "run"], ["e6", "run", "dash"], ["e7", "dash", "claude"]
    ],
    steps: [
      ["e1", "Engineer describes the load goal, for example a checkout flow at 200 users."],
      ["e2", "Claude calls list_har_files and analyze_har_file on the MCP server."],
      ["e3", "The server reads the HAR and works out endpoints, payloads and think times."],
      ["e4", "generate_scenario_from_har writes a ready-to-run Locust scenario."],
      ["e5", "Locust runs the scenario against the public demo APIs."],
      ["e6", "Metrics, thresholds and history land in the dashboard, with HTML/PDF reports and a pass/fail gate."],
      ["e7", "Claude reads the results, explains bottlenecks and proposes the next test."]
    ]
  },
  "design-ui-visual-comparision-python": {
    tab: "Design vs UI",
    title: "Design mock-up → visual defect list",
    summary: "Compares a design with the live page and returns annotated defects, ready to raise as Jira bugs.",
    human: "Human checkpoint: pixels can't judge fonts, icons or copy, so a person (or Claude) reviews the annotated images.",
    nodes: {
      qe:     { c: 0, r: 0, kind: "human",  label: "QE / designer",   sub: "design + page URL" },
      claude: { c: 1, r: 0, kind: "agent",  label: "Claude Code",     sub: "calls compare tool" },
      mcp:    { c: 2, r: 0, kind: "mcp",    label: "Visual-diff MCP", sub: "compare · save session" },
      design: { c: 3, r: 0, kind: "system", label: "Design source",   sub: "image · URL · Figma frame" },
      live:   { c: 3, r: 1, kind: "system", label: "Live page",       sub: "Chrome · saved login" },
      diff:   { c: 2, r: 1, kind: "system", label: "Pixel diff",      sub: "colour · shift · missing" },
      report: { c: 1, r: 1, kind: "system", label: "Annotated report", sub: "heat-map · crops · severity" },
      jira:   { c: 0, r: 1, kind: "human",  label: "Jira bug draft",  sub: "Copy Jira · evidence" }
    },
    edges: [
      ["e1", "qe", "claude"], ["e2", "claude", "mcp", true], ["e3", "mcp", "design", true],
      ["e4", "design", "live"], ["e5", "live", "diff"], ["e6", "diff", "report"], ["e7", "report", "jira"]
    ],
    steps: [
      ["e1", "QE supplies a design reference and the page to check."],
      ["e2", "Claude calls the compare tool on the local visual-diff MCP server."],
      ["e3", "The server fetches the design: a local image, an image URL or a Figma frame via its API."],
      ["e4", "The design is scaled to the live page width and the signed-in page is captured."],
      ["e5", "Both are aligned and compared pixel by pixel: colour, shift, missing, extra, page height."],
      ["e6", "Each issue gets a severity by % of page affected, with design and live crops and a diff heat-map."],
      ["e7", "Claude and the tester review fonts and copy, then raise confirmed defects with Copy Jira."]
    ]
  }
};
