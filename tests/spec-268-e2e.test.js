// Closing check of spec #268, at the seam `npm run lint && npm test`.
// Blind to: rendered pixels (the `visual` CI check diffs Playwright screenshots
// against tests/visual-snapshots/ in Docker, not this command), and whether a
// lesson or audit report built on these components reads well to a learner.
// jsdom does no layout and draws no diagram: breakout width, print rules, the
// drawn Mermaid label and file:// loading are only seen in Chromium.
import { describe, it, expect, vi } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { components } from "../scripts/components.js";
import { wireChecklist } from "../skills/visual-teach/assets/components/checklist/checklist.js";

const repo = resolve(import.meta.dirname, "..");
const lib = join(repo, "skills/visual-teach/assets");
const read = (p) => readFileSync(resolve(repo, p), "utf8");
const demos = join(repo, "demo/adoption-demos");
const pages = readdirSync(demos, { recursive: true }).filter((f) =>
  /^[^/]+\/visual-teach\/(lessons|reference)\/[^/]+\.html$/.test(f)
);

describe("#269 demos link to the one asset folder", () => {
  it("has 27 pages whose links exist and leave no private copy", () => {
    expect(pages).toHaveLength(27);
    for (const page of pages) {
      const file = join(demos, page);
      const doc = new DOMParser().parseFromString(read(file), "text/html");
      for (const el of doc.querySelectorAll("script[src], link[href]")) {
        const ref = el.getAttribute("src") ?? el.getAttribute("href");
        if (/^(https?:|data:|#)/.test(ref)) continue;
        const target = resolve(dirname(file), ref.split(/[?#]/)[0]);
        expect(existsSync(target), `${page}: ${ref}`).toBe(true);
        const copy = target.match(/adoption-demos\/.*\/assets\/(.+)$/);
        if (copy) expect(existsSync(join(lib, copy[1])), ref).toBe(false);
      }
    }
    expect(existsSync(join(repo, "scripts/sync-demo-assets.js"))).toBe(false);
    expect(read("package.json")).not.toContain("sync-demo");
    expect(read(".github/workflows/ci.yml")).not.toContain("sync-demo");
  });
});

describe("#270 blocks on a full page", () => {
  it("keeps two checklists apart, the first under its old key", () => {
    localStorage.clear();
    document.body.innerHTML =
      `<ol class="vt-checklist"><li><input type="checkbox"><div>a</div></li></ol>`.repeat(
        2
      );
    const lists = [...document.querySelectorAll(".vt-checklist")];
    lists.forEach(wireChecklist);
    for (const list of [lists[1], lists[0]]) {
      const box = list.querySelector("input");
      expect(box.checked).toBe(false);
      box.click();
    }
    expect(Object.keys(localStorage).sort()).toEqual([
      `vt-checklist:${location.pathname}`,
      `vt-checklist:${location.pathname}#1`,
    ]);
    expect(
      document.querySelectorAll('.vt-progress[aria-live="polite"]')
    ).toHaveLength(2);
  });

  it("hands Mermaid the label's <br/> and names a missing KaTeX file", () => {
    document.head.innerHTML = "";
    document.body.innerHTML = `<div class="vt-mermaid">graph TD; A[first<br/>second]</div><div class="vt-math">x</div>`;
    window.mermaid = { initialize() {}, run() {} };
    new Function(read("skills/visual-teach/assets/mermaid.js"))();
    let drawn;
    window.mermaid.run = () => {
      drawn = document.querySelector(".vt-mermaid").innerHTML;
    };
    window.vtMermaid.init(document, { cdn: "https://fake/drawn.js" });
    document.querySelector('script[src="https://fake/drawn.js"]').onload();
    expect(drawn).toContain("first<br>second");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    new Function(read("skills/visual-teach/assets/components/math/math.js"))();
    document
      .querySelector('script[src$="katex.min.js"]')
      .dispatchEvent(new Event("error"));
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/katex\.min\.js$/));
    delete window.mermaid;
  });
});

describe("#271 the component folder is the only list", () => {
  it("builds the showcase from every folder", () => {
    const html = read("demo/showcase.html");
    for (const name of components)
      expect(html).toContain(`id="component-${name}"`);
  });
});

describe("#272 dead code is gone", () => {
  it("leaves window.vtBase as the only component global beside vtMermaid", () => {
    const js = readdirSync(lib, { recursive: true }).filter(
      (f) => f.endsWith(".js") && !/\.min\.js$|^(prism|katex)\//.test(f)
    );
    const globals = js.flatMap((f) =>
      [...read(join(lib, f)).matchAll(/(?:window|root)\.(vt\w+)\s*=/g)].map(
        (m) => m[1]
      )
    );
    expect(globals.filter((g) => !["vtBase", "vtMermaid"].includes(g))).toEqual(
      []
    );
    expect(read(join(lib, "components/code/code.css"))).toMatch(/@media print/);
    expect(read(".gitignore")).not.toContain("course-tests");
  });
});

describe("#273 the adoption study is gone", () => {
  const gone = [
    "scripts/adoption-harness.sh",
    "scripts/adoption-candidates",
    ".claude/skills/teach-course",
    ".github/workflows/clear-in-review.yml",
  ];
  it("deletes the files and names them only in docs/adoption-floor.md", () => {
    for (const path of gone)
      expect(existsSync(join(repo, path)), path).toBe(false);
    const hits = spawnSync(
      "git",
      [
        "grep",
        "-lE",
        "adoption-harness\\.sh|adoption-candidates|teach-course/|clear-in-review\\.yml",
        "--",
        ".",
        ":!tests/spec-268-e2e.test.js",
      ],
      { cwd: repo, encoding: "utf8" }
    )
      .stdout.trim()
      .split("\n");
    expect(hits).toEqual(["docs/adoption-floor.md"]);
    const flags = spawnSync(
      "git",
      [
        "grep",
        "-lE",
        "dangerously-skip-permissions|--permission-mode[ =]bypass",
        "--",
        ".",
        ":!tests/spec-268-e2e.test.js",
      ],
      { cwd: repo, encoding: "utf8" }
    ).stdout;
    expect(flags).toBe("");
  });
});

describe("#274 the installed wording is here", () => {
  it("has a vt-mermaid Catalog row", () => {
    expect(read(join(lib, "visual-teach.md"))).toMatch(/^\|.*vt-mermaid.*\|/m);
    expect(
      execFileSync("git", ["ls-files", join(lib, "visual-teach.md")], {
        cwd: repo,
      }).length
    ).toBeGreaterThan(0);
  });
});
