// Tests for .vt-math KaTeX rendering block.
import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const JS_SRC = readFileSync(
  resolve(__dirname, "../skills/visual-teach/assets/components/math/math.js"),
  "utf8"
);

function setup(html) {
  document.body.innerHTML = html;
  new Function(JS_SRC.replace(/^export\s+/gm, ""))();
}

beforeEach(() => {
  vi.restoreAllMocks();
  delete globalThis.katex;
  delete globalThis.renderMathInElement;
});

describe("initKatex — no KaTeX loaded", () => {
  it("no-ops silently when katex is not defined", () => {
    expect(() => {
      setup('<div class="vt-math">\\gamma</div>');
    }).not.toThrow();
  });

  it("leaves raw text intact when KaTeX is absent", () => {
    setup('<div class="vt-math">\\gamma</div>');
    expect(document.querySelector(".vt-math").textContent).toBe("\\gamma");
  });
});

describe("initKatex — renders .vt-math blocks", () => {
  beforeEach(() => {
    globalThis.katex = {
      renderToString: vi.fn(function (tex) {
        return '<span class="katex-rendered">' + tex + "</span>";
      }),
    };
  });

  it("calls katex.renderToString for each .vt-math element", () => {
    setup(`
      <div class="vt-math">\\gamma</div>
      <div class="vt-math">E = mc^2</div>
    `);
    expect(globalThis.katex.renderToString).toHaveBeenCalledTimes(2);
  });

  it("passes displayMode:true and throwOnError:false", () => {
    setup('<div class="vt-math">\\alpha</div>');
    const [, opts] = globalThis.katex.renderToString.mock.calls[0];
    expect(opts.displayMode).toBe(true);
    expect(opts.throwOnError).toBe(false);
  });

  it("replaces .vt-math innerHTML with rendered output", () => {
    setup('<div class="vt-math">\\beta</div>');
    expect(document.querySelector(".vt-math").innerHTML).toContain(
      "katex-rendered"
    );
  });

  it("does not call renderMathInElement when it is not defined", () => {
    // renderMathInElement is deleted in beforeEach; no error should occur
    expect(() => {
      setup('<div class="vt-math">\\pi</div>');
    }).not.toThrow();
  });
});

describe("initKatex — inline math via renderMathInElement", () => {
  beforeEach(() => {
    globalThis.katex = {
      renderToString: vi.fn(() => '<span class="katex-rendered"></span>'),
    };
    globalThis.renderMathInElement = vi.fn();
  });

  it("calls renderMathInElement on document.body", () => {
    setup("<p>Some inline math \\(x^2\\) here</p>");
    expect(globalThis.renderMathInElement).toHaveBeenCalledWith(
      document.body,
      expect.objectContaining({ throwOnError: false })
    );
  });

  it("passes both \\( and \\[ delimiters", () => {
    setup("<p>Inline \\(x\\) and block \\[y\\]</p>");
    const [, opts] = globalThis.renderMathInElement.mock.calls[0];
    const lefts = opts.delimiters.map((d) => d.left);
    expect(lefts).toContain("\\(");
    expect(lefts).toContain("\\[");
  });

  it("ignores already-rendered katex output and .vt-math blocks", () => {
    setup("<p>Inline \\(x\\)</p>");
    const [, opts] = globalThis.renderMathInElement.mock.calls[0];
    expect(opts.ignoredClasses).toContain("katex");
    expect(opts.ignoredClasses).toContain("vt-math");
  });
});

describe("initKatex — self-loads KaTeX when absent", () => {
  it("injects katex css + js + auto-render when katex global is missing", () => {
    setup('<div class="vt-math">\\gamma</div>');
    const scripts = [...document.querySelectorAll("head script")].map((s) =>
      s.getAttribute("src")
    );
    const links = [...document.querySelectorAll("head link")].map((l) =>
      l.getAttribute("href")
    );
    expect(links.some((h) => h && h.endsWith("katex/katex.min.css"))).toBe(
      true
    );
    expect(scripts.some((s) => s && s.endsWith("katex/katex.min.js"))).toBe(
      true
    );
    expect(
      scripts.some((s) => s && s.endsWith("katex/auto-render.min.js"))
    ).toBe(false); // auto-render loads only after katex.min.js resolves
  });

  it("injects katex.min.css at the START of head so author CSS wins", () => {
    // katex.min.css sets .katex{font:…1.21em…}; math.css resets it to 1em at
    // equal specificity — the reset only wins if the KaTeX sheet loads first.
    document.head.innerHTML =
      '<link rel="stylesheet" href="/assets/visual-teach.css">';
    setup('<div class="vt-math">\\gamma</div>');
    const first = document.head.firstElementChild;
    expect(first.tagName).toBe("LINK");
    expect(first.getAttribute("href").endsWith("katex/katex.min.css")).toBe(
      true
    );
  });
});

describe("initKatex — error resilience", () => {
  it("leaves raw text when katex.renderToString throws", () => {
    globalThis.katex = {
      renderToString: vi.fn(() => {
        throw new Error("KaTeX parse error");
      }),
    };
    setup('<div class="vt-math">\\broken{</div>');
    expect(document.querySelector(".vt-math").textContent).toBe("\\broken{");
  });
});

describe("initKatex — a KaTeX file is missing", () => {
  it("names the file in the console", () => {
    document.head.innerHTML = "";
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    setup('<div class="vt-math">\\gamma</div>');
    document
      .querySelector('script[src$="katex.min.js"]')
      .dispatchEvent(new Event("error"));
    expect(warn).toHaveBeenCalledWith(
      expect.stringMatching(/could not load .*katex\/katex\.min\.js$/)
    );
  });
});
