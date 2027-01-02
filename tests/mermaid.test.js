import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dir = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(
  join(__dir, "../skills/visual-teach/assets/mermaid.js"),
  "utf8"
);

// Execute the UMD module: in new Function() scope, `module` is not defined so
// the browser branch runs and assigns vtMermaid onto globalThis.
function loadVtm() {
  new Function(SRC)();
  return globalThis.vtMermaid;
}

const vtm = loadVtm();

afterEach(() => {
  vi.restoreAllMocks();
});

function makeDoc(mermaidCount = 0) {
  const nodes = Array.from({ length: mermaidCount }, () =>
    document.createElement("div")
  );
  const scripts = [];
  return {
    querySelectorAll(sel) {
      return sel === ".vt-mermaid" ? nodes : [];
    },
    createElement() {
      return { src: "", onload: null };
    },
    head: {
      appendChild(el) {
        scripts.push(el);
      },
    },
    documentElement: { dataset: {} },
    _scripts: scripts,
  };
}

describe("vtMermaid.init", () => {
  it("no-ops when no .vt-mermaid elements present", () => {
    const doc = makeDoc(0);
    vtm.init(doc, { cdn: "https://fake/mermaid.js" });
    expect(doc._scripts).toHaveLength(0);
  });

  it("appends mermaid script when .vt-mermaid elements exist", () => {
    const doc = makeDoc(2);
    vtm.init(doc, { cdn: "https://fake/mermaid.js" });
    expect(doc._scripts).toHaveLength(1);
    expect(doc._scripts[0].src).toBe("https://fake/mermaid.js");
  });

  it("falls back to the CDN when no script location is derivable", () => {
    const doc = makeDoc(1);
    vtm.init(doc);
    expect(doc._scripts[0].src).toMatch(/cdn\.jsdelivr\.net/);
  });

  it("prefers the vendored sibling derived from the script location", () => {
    const doc = makeDoc(1);
    vtm.init(doc, { self: "https://x/assets/mermaid.js" });
    expect(doc._scripts[0].src).toBe("https://x/assets/mermaid.min.js");
  });

  it("falls back to the CDN when the local script fails to load", () => {
    const doc = makeDoc(1);
    vtm.init(doc, { self: "../assets/mermaid.js" });
    expect(doc._scripts[0].src).toBe("../assets/mermaid.min.js");
    doc._scripts[0].onerror();
    expect(doc._scripts).toHaveLength(2);
    expect(doc._scripts[1].src).toMatch(/cdn\.jsdelivr\.net/);
  });
});

describe("vtMermaid.isDark", () => {
  it('returns true when data-theme is "dark"', () => {
    expect(vtm.isDark({ dataset: { theme: "dark" } })).toBe(true);
  });

  it('returns false when data-theme is "light"', () => {
    expect(vtm.isDark({ dataset: { theme: "light" } })).toBe(false);
  });

  it("falls back to matchMedia and returns true when dark", () => {
    const mm = () => ({ matches: true });
    expect(vtm.isDark({ dataset: {} }, mm)).toBe(true);
  });

  it("falls back to matchMedia and returns false when light", () => {
    const mm = () => ({ matches: false });
    expect(vtm.isDark({ dataset: {} }, mm)).toBe(false);
  });

  it("returns false when no dataset and no matchMedia", () => {
    expect(vtm.isDark({ dataset: {} }, null)).toBe(false);
  });
});

describe("vtMermaid.toRgb", () => {
  const cases = [
    // Safe pass-through formats accepted by mermaid
    ["rgb(255, 255, 255)", "rgb(255, 255, 255)"],
    ["rgba(10, 20, 30, 0.5)", "rgba(10, 20, 30, 0.5)"],
    ["#13171d", "#13171d"],
    // color(srgb ...)
    ["color(srgb 0.964078 0.964863 0.966745)", "rgb(246,246,247)"],
    ["color(srgb 1 0 0 / 0.5)", "rgba(255,0,0,0.5)"],
    ["color(srgb 50% 0% 100%)", "rgb(128,0,255)"],
    ["color(srgb 1.5 -0.2 0.5)", "rgb(255,0,128)"],
    ["color(srgb none 0.5 1)", "rgb(0,128,255)"],
    ["color(srgb 1 0 0 / 1e-7)", "rgba(255,0,0,0)"],
    // oklab(...) — achromatic, chromatic, % scaled by 0.4, and sRGB linear toe
    ["oklab(1 0 0)", "rgb(255,255,255)"],
    ["oklab(0 0 0)", "rgb(0,0,0)"],
    ["oklab(0.07937 0 0)", "rgb(2,2,2)"],
    ["oklab(0.627955 0.224863 0.125846)", "rgb(255,0,0)"],
    ["oklab(62.7955% 56.2158% 31.4615% / 50%)", "rgba(255,0,0,0.5)"],
    // oklch(...) — bare degree hue, --vt-accent-soft, none hue, % chroma
    ["oklch(0.627955 0.257683 29.2339)", "rgb(255,0,0)"],
    ["oklch(62.7955% 64.4208% 29.2339)", "rgb(255,0,0)"],
    ["oklch(0.965889 0.0156127 257.863)", "rgb(237,244,255)"],
    ["oklch(0 0 none / 50%)", "rgba(0,0,0,0.5)"],
    // Fail closed to null on non-string, malformed, or unsupported color spaces
    [null, null],
    [undefined, null],
    [123, null],
    ["", null],
    ["color()", null],
    ["oklab()", null],
    ["oklch()", null],
    ["color(srgb 1 0 0", null],
    ["color(srgb nope 0 0)", null],
    ["color(srgb 1 0 0 / )", null],
    ["color(srgb 1 0 0 / 0.5 / 0.5)", null],
    ["color(display-p3 1 0 0)", null],
    ["oklch(bad)", null],
    ["oklch(0.5 0.1 20deg)", null],
    ["oklab(1 2)", null],
    ["lab(90 5 5)", null],
    ["lch(90 10 200)", null],
  ];

  // A canvas readback stalls headless Chromium for ~30s (#259), so touching
  // one at all is the failure.
  it.each(cases)("normalizes %j to %j without a canvas", (input, want) => {
    vi.spyOn(document, "createElement").mockImplementation(() => {
      throw new Error("canvas forbidden");
    });
    expect(vtm.toRgb(input)).toBe(want);
  });
});

describe("vtMermaid.init edge-label background", () => {
  function labelRule(cardColor) {
    delete document.documentElement.dataset.theme;
    document.head.innerHTML = "";
    document.body.innerHTML = '<div class="vt-mermaid">graph TD; A-->B</div>';
    window.mermaid = { initialize() {}, run() {} };
    vtm.init(document, {
      cdn: "https://fake/mermaid.js",
      getComputedStyle: () => ({ backgroundColor: cardColor }),
      matchMedia: () => ({ matches: false }),
    });
    document.querySelector("script").onload();
    delete window.mermaid;
    return document.getElementById("vt-mermaid-style").textContent;
  }

  it("uses the card colour behind the diagram, as rgb()", () => {
    expect(labelRule("oklch(0.965889 0.0156127 257.863)")).toContain(
      "background-color:rgb(237,244,255)"
    );
  });

  it("falls back to the paper colour when the card colour is unreadable", () => {
    expect(labelRule("lab(90 5 5)")).toContain("background-color:#ffffff");
  });
});
