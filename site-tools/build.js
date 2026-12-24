// Builds the documentation site into site/: the README as the guide, and an API
// reference generated from index.d.ts, and what the mock covers of the real API. In its own package because the TypeScript
// compiler API it reads that with is not in the TypeScript 7 the mock is checked
// with.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { coverage } = require("./coverage.js");
const { extractApi } = require("./extract.js");

const ROOT = path.join(__dirname, "..");
const REPOSITORY = "hugoh/hs2-mock";

const CONFIG = `[project]
site_name = "hs2-mock"
site_description = "Strict mock of the Hammerspoon 2 hs global, for testing Spoons"
repo_url = "https://github.com/${REPOSITORY}"
repo_name = "${REPOSITORY}"
site_url = "https://hs2-mock.larve.net/"
docs_dir = "src"
site_dir = "site"
extra_css = ["badges.css", "coverage.css"]
nav = [{ "Guide" = "index.md" }, { "API" = "api.md" }, { "Coverage" = "coverage.md" }]

[project.theme]
features = ["content.code.copy", "navigation.tabs", "toc.follow"]

[[project.theme.palette]]
media = "(prefers-color-scheme: light)"
scheme = "default"
toggle.icon = "lucide/sun"
toggle.name = "Switch to dark mode"

[[project.theme.palette]]
media = "(prefers-color-scheme: dark)"
scheme = "slate"
toggle.icon = "lucide/moon"
toggle.name = "Switch to light mode"
`;

// The tabs already link the pages, so the navigation sidebar adds nothing.
const FRONT_MATTER = "---\nhide:\n  - navigation\n---\n\n";

const BADGE_COLORS = {
  func: "#06b6d4",
  var: "#3b82f6",
  meth: "#8b5cf6",
  type: "#10b981",
};

const BADGES = `
.badge {
  display: inline-block;
  margin-right: 0.4em;
  padding: 0 0.35em;
  border-radius: 0.2rem;
  font: 600 0.7em/1.6 var(--md-code-font-family, monospace);
  vertical-align: middle;
}
${Object.entries(BADGE_COLORS)
  .map(
    ([
      kind,
      color,
    ]) => `.badge-${kind} { color: ${color}; background: ${color}1f; }
.badge-${kind}::after { content: "${kind}"; }`,
  )
  .join("\n")}
`;

const COVERAGE_CSS = `
.md-typeset details.coverage {
  margin: 0;
  padding: 0;
  border: 0;
  border-bottom: 1px solid var(--md-default-fg-color--lightest);
  border-radius: 0;
  background: none;
  box-shadow: none;
  font-size: inherit;
}
.md-typeset .coverage summary {
  display: grid;
  grid-template-columns: minmax(0, 17em) minmax(3em, 1fr) 4.5em 1.5em;
  gap: 1em;
  align-items: center;
  margin: 0;
  padding: 0.4em 0;
  min-height: 0;
  border: 0;
  background: none;
  font-weight: normal;
}
.md-typeset .coverage summary::before { display: none; }
.md-typeset .coverage summary::after { position: static; margin: 0; }
.md-typeset .coverage summary code { overflow-wrap: anywhere; background: none; }
.coverage .bar { height: 0.5em; border-radius: 1em; background: var(--md-default-fg-color--lightest); }
.coverage .bar span { display: block; height: 100%; border-radius: inherit; background: #10b981; }
.coverage .count { text-align: right; font-variant-numeric: tabular-nums; }
.md-typeset .coverage ul { display: flex; flex-wrap: wrap; gap: 0.2em 1.2em; margin: 0 0 1em; padding: 0; list-style: none; }
.md-typeset .coverage li { margin: 0; font-family: var(--md-code-font-family, monospace); font-size: 0.85em; }
.coverage .mocked::before { content: "✓ " / "mocked: "; color: #10b981; }
.coverage .missing { color: var(--md-default-fg-color--light); }
.coverage .missing::before { content: "○ " / "not mocked: "; }
`;

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escapeHtml = (text) => text.replace(/[&<>"]/g, (c) => ENTITIES[c]);

function renderApi({ functions, interfaces }) {
  const mentions = new RegExp(
    `\\b(${interfaces.map((item) => item.name).join("|")})\\b`,
    "g",
  );
  // HTML, because a Markdown code span cannot hold a link.
  const linked = (type) => {
    const html = escapeHtml(type.replace(/\s+/g, " "))
      .replaceAll("|", "&#124;")
      .replace(mentions, '<a href="#$1">$1</a>');
    return `<code>${html}</code>`;
  };
  const describe = (row) =>
    row.summary.replace(/\s+/g, " ").replaceAll("|", "\\|");
  const table = (heading, rows) => {
    const described = rows.some(describe);
    const line = (cells) => `| ${cells.join(" | ")} |`;
    const columns = [heading, "Type", ...(described ? ["Description"] : [])];
    return [
      line(columns),
      line(columns.map(() => "---")),
      ...rows.map((row) =>
        line([
          `\`${row.name}\``,
          linked(row.type ?? "function"),
          ...(described ? [describe(row)] : []),
        ]),
      ),
    ].join("\n");
  };
  const block = (source) => `\`\`\`ts\n${source}\n\`\`\``;
  const entry = (kind, title, anchor, body) => [
    `### <span class="badge badge-${kind}"></span> ${title} { #${anchor} }`,
    ...body,
    "---",
  ];
  const callable = (kind, prefix) => (member) => {
    const list = member.parameters
      .map((p) => `${p.name}${p.optional ? "?" : ""}: ${p.type}`)
      .join(", ");
    return entry(kind, `${member.name}()`, member.name, [
      block(`${prefix}${member.name}(${list}): ${member.returns}`),
      member.summary,
      member.parameters.length ? table("Parameter", member.parameters) : "",
    ]);
  };
  const property = (member) =>
    entry("var", member.name, member.name, [
      block(`ctl.${member.name}: ${member.type}`),
      member.summary,
    ]);

  const controls = interfaces.find((item) => item.name === "Controls");
  const parts = [
    "# API",
    "## Functions",
    ...functions.flatMap(callable("func", "")),
    "## Controls",
    controls.summary,
    "What `createHs()` returns as `ctl`.",
    ...controls.members.flatMap((member) =>
      member.parameters ? callable("meth", "ctl.")(member) : property(member),
    ),
    "## Types",
    ...interfaces
      .filter((item) => item !== controls)
      .flatMap((item) =>
        entry("type", item.name, item.name, [
          item.summary,
          table("Property", item.members),
        ]),
      ),
  ];
  return `${parts.filter(Boolean).join("\n\n")}\n`;
}

const countMocked = ({ members }) => members.filter((m) => m.mocked).length;

function renderCoverage({ modules, objects }) {
  const row = (item) => {
    const { name, members } = item;
    const count = countMocked(item);
    const width = members.length ? (100 * count) / members.length : 0;
    const list = members
      .map(
        (m) => `<li class="${m.mocked ? "mocked" : "missing"}">${m.name}</li>`,
      )
      .join("");
    return `<details class="coverage"><summary><code>${name}</code><span class="bar"><span style="width: ${width.toFixed(1)}%"></span></span><span class="count">${count} / ${members.length}</span></summary><ul>${list}</ul></details>`;
  };
  const section = (kind, items) => {
    const mocked = items.filter(countMocked);
    const missing = items.filter((item) => !countMocked(item));
    const sum = (count) => items.reduce((n, item) => n + count(item), 0);
    return [
      `## ${kind}`,
      `${mocked.length} of ${items.length} have something mocked: ${sum(countMocked)} of ${sum((item) => item.members.length)} members.`,
      mocked.map(row).join("\n"),
      `### ${kind} not mocked`,
      missing.map(row).join("\n"),
    ];
  };
  const release = fs.readFileSync(path.join(ROOT, "types/VERSION"), "utf8");
  return `${[
    "# Coverage",
    `What the mock has of the Hammerspoon 2 \`${release.trim()}\` API. It has what Spoons have needed so far, so a low count is not a fault. A member counts as mocked when it exists, even if it does less than the real one. Open a row for its members: ✓ is mocked, ○ is not.`,
    ...section("Modules", modules),
    ...section("Objects", objects),
  ].join("\n\n")}\n`;
}

async function main() {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "hs2-mock-docs-"));
  try {
    const source = path.join(work, "src");
    fs.mkdirSync(source);
    const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
    fs.writeFileSync(
      path.join(source, "index.md"),
      FRONT_MATTER + readme.replaceAll("](index.d.ts)", "](api.md)"),
    );
    fs.writeFileSync(
      path.join(source, "api.md"),
      FRONT_MATTER + renderApi(extractApi(path.join(ROOT, "index.d.ts"))),
    );
    fs.writeFileSync(
      path.join(source, "coverage.md"),
      FRONT_MATTER + renderCoverage(coverage()),
    );
    fs.writeFileSync(path.join(source, "badges.css"), BADGES);
    fs.writeFileSync(path.join(source, "coverage.css"), COVERAGE_CSS);
    fs.writeFileSync(path.join(work, "zensical.toml"), CONFIG);
    execFileSync(
      "uvx",
      ["--from", "zensical>=0.1.6", "zensical", "build", "--clean", "--strict"],
      { cwd: work, stdio: "inherit" },
    );
    const site = path.join(ROOT, "site");
    fs.rmSync(site, { recursive: true, force: true });
    fs.cpSync(path.join(work, "site"), site, { recursive: true });
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
