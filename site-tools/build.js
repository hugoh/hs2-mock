// Builds the documentation site into site/: the README as the guide, and an API
// reference generated from index.d.ts. In its own package because TypeDoc
// cannot run on the TypeScript 7 the mock is checked with.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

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
extra_css = ["badges.css"]
nav = [{ "Guide" = "index.md" }, { "API" = "api.md" }]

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

// The tabs already link the two pages, so the navigation sidebar adds nothing.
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

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escapeHtml = (text) => text.replace(/[&<>"]/g, (c) => ENTITIES[c]);

function renderApi({ Comment, ReflectionKind }, project) {
  const text = (comment) =>
    Comment.combineDisplayParts(comment?.summary ?? []).trim();
  const isFunction = (item) =>
    item.kind === ReflectionKind.Function ||
    item.kind === ReflectionKind.Method;
  const interfaces = project.children.filter(
    (child) => child.kind !== ReflectionKind.Function,
  );
  const mentions = new RegExp(
    `\\b(${interfaces.map((item) => item.name).join("|")})\\b`,
    "g",
  );
  // HTML, because a Markdown code span cannot hold a link.
  const linked = (type) => {
    const html = escapeHtml(String(type).replace(/\s+/g, " "))
      .replaceAll("|", "&#124;")
      .replace(mentions, '<a href="#$1">$1</a>');
    return `<code>${html}</code>`;
  };
  const describe = (row) =>
    text(row.comment ?? row.signatures?.[0]?.comment)
      .replace(/\s+/g, " ")
      .replaceAll("|", "\\|");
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
  const callable = (kind, prefix) => (member) =>
    member.signatures.flatMap((signature) => {
      const parameters = signature.parameters ?? [];
      const list = parameters
        .map(
          (p) => `${p.name}${p.flags.isOptional ? "?" : ""}: ${String(p.type)}`,
        )
        .join(", ");
      return entry(kind, `${member.name}()`, member.name, [
        block(`${prefix}${member.name}(${list}): ${String(signature.type)}`),
        text(signature.comment),
        parameters.length ? table("Parameter", parameters) : "",
      ]);
    });
  const property = (member) =>
    entry("var", member.name, member.name, [
      block(`ctl.${member.name}: ${String(member.type ?? "number")}`),
      text(member.comment ?? member.getSignature?.comment),
    ]);

  const controls = interfaces.find((item) => item.name === "Controls");
  const parts = [
    "# API",
    "## Functions",
    ...project.children.filter(isFunction).flatMap(callable("func", "")),
    "## Controls",
    text(controls.comment),
    "What `createHs()` returns as `ctl`.",
    ...controls.children.flatMap((member) =>
      member.signatures ? callable("meth", "ctl.")(member) : property(member),
    ),
    "## Types",
    ...interfaces
      .filter((item) => item !== controls)
      .flatMap((item) =>
        entry("type", item.name, item.name, [
          text(item.comment),
          table("Property", item.children ?? []),
        ]),
      ),
  ];
  return `${parts.filter(Boolean).join("\n\n")}\n`;
}

async function renderReference(tsconfig) {
  const typedoc = await import("typedoc");
  fs.writeFileSync(
    tsconfig,
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        lib: ["ES2022"],
        types: [],
        noEmit: true,
        skipLibCheck: true,
      },
      files: [path.join(ROOT, "index.d.ts")],
    }),
  );
  const app = await typedoc.Application.bootstrapWithPlugins({
    entryPoints: [path.join(ROOT, "index.d.ts")],
    tsconfig,
    skipErrorChecking: true,
    sort: ["source-order"],
    logLevel: "Warn",
  });
  const project = await app.convert();
  if (!project) throw new Error("TypeDoc could not read index.d.ts");
  return renderApi(typedoc, project);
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
      FRONT_MATTER + (await renderReference(path.join(work, "tsconfig.json"))),
    );
    fs.writeFileSync(path.join(source, "badges.css"), BADGES);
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
