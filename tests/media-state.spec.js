import { test, expect } from "@playwright/test";
import { injectAxe, checkA11y } from "axe-playwright";
import { writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath, pathToFileURL } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "../skills/visual-teach");

function url(path) {
  return `file://${resolve(root, path)}`;
}

async function pseudoStyle(page, selector, pseudo, prop) {
  return page.evaluate(
    ({ selector, pseudo, prop }) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      return window.getComputedStyle(el, pseudo).getPropertyValue(prop);
    },
    { selector, pseudo, prop }
  );
}

const WCAG_OPTIONS = {
  axeOptions: {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
  },
};

// ── Print ──────────────────────────────────────────────────────────────────

test.describe("print media", () => {
  test("code demo — printed code blocks show no copy button", async ({
    page,
  }) => {
    await page.goto(url("assets/components/code/demo.html"));
    await page.waitForLoadState("networkidle");
    const copies = page.locator(".vt-code-copy");
    await expect(copies.first()).toBeVisible();
    await page.emulateMedia({ media: "print" });
    for (const btn of await copies.all()) {
      await expect(btn).toBeHidden();
    }
  });

  test("base demo — theme toggle hidden, light tokens active", async ({
    page,
  }) => {
    await page.goto(url("assets/base/demo.html"));
    await page.waitForLoadState("networkidle");

    await page.emulateMedia({ media: "print" });

    const toggle = page.locator(".vt-theme-toggle");
    await expect(toggle).toBeHidden();

    // Light-theme token is active even if data-theme="dark" is set.
    // Read a resolved background-color, not the raw --vt-paper property:
    // light-dark() only resolves when the token is used as a real color value.
    const paper = await page.evaluate(() => {
      document.documentElement.dataset.theme = "dark";
      const probe = document.createElement("div");
      probe.style.backgroundColor = "var(--vt-paper)";
      document.body.appendChild(probe);
      return window.getComputedStyle(probe).backgroundColor;
    });
    expect(paper).toBe("rgb(255, 255, 255)");
  });

  test("callout demo — callout block has break-inside: avoid in print", async ({
    page,
  }) => {
    await page.goto(url("assets/components/callout/demo.html"));
    await page.waitForLoadState("networkidle");
    await page.emulateMedia({ media: "print" });

    const breakInside = await page.evaluate(() => {
      const el = document.querySelector(".vt-callout");
      return window.getComputedStyle(el).breakInside;
    });
    expect(breakInside).toBe("avoid");
  });

  test("quiz demo — quiz block has break-inside: avoid in print", async ({
    page,
  }) => {
    await page.goto(url("assets/components/quiz/demo.html"));
    await page.waitForLoadState("networkidle");
    await page.emulateMedia({ media: "print" });

    const breakInside = await page.evaluate(() => {
      const el = document.querySelector(".vt-quiz");
      return window.getComputedStyle(el).breakInside;
    });
    expect(breakInside).toBe("avoid");
  });
});

// ── Forced colors ──────────────────────────────────────────────────────────

test.describe("forced-colors", () => {
  test("callout demo — type labels injected via ::after in forced-colors mode", async ({
    page,
  }) => {
    await page.goto(url("assets/components/callout/demo.html"));
    await page.waitForLoadState("networkidle");
    await page.emulateMedia({ forcedColors: "active" });

    const warnContent = await pseudoStyle(
      page,
      ".vt-callout.warn",
      "::after",
      "content"
    );
    expect(warnContent).toMatch(/⚠/);

    const infoContent = await pseudoStyle(
      page,
      ".vt-callout.info",
      "::after",
      "content"
    );
    expect(infoContent).toMatch(/ℹ/);
  });

  test("chip demo — pill status labels injected via ::before in forced-colors mode", async ({
    page,
  }) => {
    await page.goto(url("assets/components/chip/demo.html"));
    await page.waitForLoadState("networkidle");
    await page.emulateMedia({ forcedColors: "active" });

    const goodContent = await pseudoStyle(
      page,
      ".vt-pill.good",
      "::before",
      "content"
    );
    expect(goodContent).toMatch(/✓/);

    const badContent = await pseudoStyle(
      page,
      ".vt-pill.bad",
      "::before",
      "content"
    );
    expect(badContent).toMatch(/✗/);

    const levelBeginner = await pseudoStyle(
      page,
      ".vt-level.beginner",
      "::before",
      "content"
    );
    expect(levelBeginner).toMatch(/○/);
  });

  test("quiz demo — correct/wrong labels injected via ::before in forced-colors mode", async ({
    page,
  }) => {
    await page.goto(url("assets/components/quiz/demo.html"));
    await page.waitForLoadState("networkidle");
    await page.emulateMedia({ forcedColors: "active" });

    // Add correct/wrong classes to buttons to simulate answered state
    await page.evaluate(() => {
      const opts = document.querySelectorAll(".vt-quiz button.opt");
      if (opts[0]) opts[0].classList.add("correct");
      if (opts[1]) opts[1].classList.add("wrong");
    });

    const correctContent = await pseudoStyle(
      page,
      ".vt-quiz button.opt.correct",
      "::before",
      "content"
    );
    expect(correctContent).toMatch(/✓/);

    const wrongContent = await pseudoStyle(
      page,
      ".vt-quiz button.opt.wrong",
      "::before",
      "content"
    );
    expect(wrongContent).toMatch(/✗/);
  });
});

// ── Reduced motion ─────────────────────────────────────────────────────────

test.describe("prefers-reduced-motion", () => {
  test("checklist demo — progress bar transition is none when reduced motion preferred", async ({
    page,
  }) => {
    await page.goto(url("assets/components/checklist/demo.html"));
    await page.waitForLoadState("networkidle");
    await page.emulateMedia({ reducedMotion: "reduce" });

    const transition = await page.evaluate(() => {
      const el = document.querySelector(".vt-progress-bar-fill");
      return window.getComputedStyle(el).transition;
    });
    expect(transition).toBe("none");
  });
});

// ── RTL ────────────────────────────────────────────────────────────────────

test.describe("dir=rtl", () => {
  test("diagram demo — flow connector arrow flips to ← in RTL", async ({
    page,
  }) => {
    await page.goto(url("assets/components/diagram/demo.html"));
    await page.waitForLoadState("networkidle");

    await page.evaluate(() => {
      document.documentElement.setAttribute("dir", "rtl");
    });

    const arrowContent = await pseudoStyle(
      page,
      ".vt-flow > * + *",
      "::before",
      "content"
    );
    // CSS content is returned as a quoted string e.g. '"←"'
    expect(arrowContent).toMatch(/←/);
  });
});

// ── Grid layout geometry ───────────────────────────────────────────────────

test.describe("main grid layout", () => {
  test("body has 18px font-size", async ({ page }) => {
    await page.goto(url("assets/base/demo.html"));
    await page.waitForLoadState("networkidle");
    const fontSize = await page.evaluate(
      () => window.getComputedStyle(document.body).fontSize
    );
    expect(fontSize).toBe("18px");
  });

  test("main is a CSS grid", async ({ page }) => {
    await page.goto(url("assets/base/demo.html"));
    await page.waitForLoadState("networkidle");
    const display = await page.evaluate(
      () => window.getComputedStyle(document.querySelector("main")).display
    );
    expect(display).toBe("grid");
  });

  test(".vt-wide is left-anchored — same left edge as prose, wider to the right", async ({
    page,
  }) => {
    await page.goto(url("assets/base/demo.html"));
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => {
      const main = document.querySelector("main");
      const prose = document.createElement("p");
      prose.id = "test-prose";
      prose.textContent = "Probe";
      const wide = document.createElement("div");
      wide.className = "vt-wide";
      wide.id = "test-wide";
      wide.textContent = "Wide probe";
      main.appendChild(prose);
      main.appendChild(wide);
    });
    const [proseLeft, proseRight, wideLeft, wideRight] = await page.evaluate(
      () => {
        const pr = document
          .getElementById("test-prose")
          .getBoundingClientRect();
        const wr = document.getElementById("test-wide").getBoundingClientRect();
        return [pr.left, pr.right, wr.left, wr.right];
      }
    );
    expect(wideLeft).toBe(proseLeft);
    expect(wideRight).toBeGreaterThan(proseRight);
  });
});

// ── wireBreakout auto-detection ───────────────────────────────────────────

test.describe("wireBreakout", () => {
  test("narrow SVG diagram does NOT gain .vt-wide", async ({ page }) => {
    await page.goto(url("assets/components/diagram/demo.html"));
    await page.waitForLoadState("networkidle");

    const hasWide = await page.evaluate(() => {
      const main = document.querySelector("main");
      const diagram = document.createElement("div");
      diagram.className = "vt-diagram";
      diagram.id = "test-narrow-diagram";
      // SVG intrinsic width 200px — fits well inside the 700px prose column
      diagram.innerHTML =
        '<svg width="200" height="100" viewBox="0 0 200 100"><rect width="200" height="100"/></svg>';
      main.appendChild(diagram);
      window.vtBase.wireBreakout();
      return document
        .getElementById("test-narrow-diagram")
        .classList.contains("vt-wide");
    });
    expect(hasWide).toBe(false);
  });

  test("resize re-evaluates breakout — stale .vt-wide removed when diagram shrinks", async ({
    page,
  }) => {
    await page.goto(url("assets/components/diagram/demo.html"));
    await page.waitForLoadState("networkidle");

    // Start wide (1500px SVG), confirm .vt-wide added.
    await page.evaluate(() => {
      const main = document.querySelector("main");
      const diagram = document.createElement("div");
      diagram.className = "vt-diagram";
      diagram.id = "test-resize-diagram";
      diagram.innerHTML =
        '<svg width="1500" height="100" viewBox="0 0 1500 100"><rect width="1500" height="100"/></svg>';
      main.appendChild(diagram);
      window.vtBase.wireBreakout();
    });
    const wideBefore = await page.evaluate(() =>
      document
        .getElementById("test-resize-diagram")
        .classList.contains("vt-wide")
    );
    expect(wideBefore).toBe(true);

    // Replace the SVG with a narrow one then manually fire applyBreakout via resize.
    // wireBreakout debounces on resize; calling wireBreakout() again re-runs applyBreakout.
    const wideAfter = await page.evaluate(() => {
      const diagram = document.getElementById("test-resize-diagram");
      diagram.innerHTML =
        '<svg width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100"/></svg>';
      // Re-run wireBreakout to pick up the new SVG (simulates post-resize evaluation).
      window.vtBase.wireBreakout();
      return diagram.classList.contains("vt-wide");
    });
    expect(wideAfter).toBe(false);
  });

  test("wide SVG diagram auto-gains .vt-wide", async ({ page }) => {
    await page.goto(url("assets/components/diagram/demo.html"));
    await page.waitForLoadState("networkidle");

    const hasWide = await page.evaluate(() => {
      const main = document.querySelector("main");
      const diagram = document.createElement("div");
      diagram.className = "vt-diagram";
      diagram.id = "test-wide-diagram";
      // SVG intrinsic width 1500px — well beyond the 700px prose column
      diagram.innerHTML =
        '<svg width="1500" height="100" viewBox="0 0 1500 100"><rect width="1500" height="100"/></svg>';
      main.appendChild(diagram);
      window.vtBase.wireBreakout();
      return document
        .getElementById("test-wide-diagram")
        .classList.contains("vt-wide");
    });
    expect(hasWide).toBe(true);
  });
});

// ── Axe accessibility ──────────────────────────────────────────────────────

test.describe("axe a11y", () => {
  test("quiz demo — no axe violations", async ({ page }) => {
    await page.goto(url("assets/components/quiz/demo.html"));
    await page.waitForLoadState("networkidle");
    await injectAxe(page);
    await checkA11y(page, undefined, WCAG_OPTIONS);
  });

  test("checklist demo — no axe violations", async ({ page }) => {
    await page.goto(url("assets/components/checklist/demo.html"));
    await page.waitForLoadState("networkidle");
    await injectAxe(page);
    await checkA11y(page, undefined, WCAG_OPTIONS);
  });

  test("callout demo — no axe violations", async ({ page }) => {
    await page.goto(url("assets/components/callout/demo.html"));
    await page.waitForLoadState("networkidle");
    await injectAxe(page);
    await checkA11y(page, undefined, WCAG_OPTIONS);
  });
});

// ── Blocks on a loaded page ────────────────────────────────────────────────
// Each of these went wrong only on a real page: two blocks together, or a block
// drawn after load.

// A page on disk that links the library as a lesson does, so scripts run in
// real load order.
async function loadPage(page, testInfo, body, scripts = []) {
  const tags = ["assets/base/base.js", ...scripts]
    .map((s) => `<script src="${url(s)}"></script>`)
    .join("");
  const css = [
    "assets/base/base.css",
    "assets/components/code/code.css",
    "assets/components/diagram/diagram.css",
  ]
    .map((s) => `<link rel="stylesheet" href="${url(s)}">`)
    .join("");
  const file = testInfo.outputPath("page.html");
  writeFileSync(
    file,
    `<!DOCTYPE html><meta charset="utf-8">${css}${tags}<main>${body}</main>`
  );
  await page.goto(pathToFileURL(file).href);
  await page.waitForLoadState("networkidle");
}

const CHECKLIST_JS = "assets/components/checklist/checklist.js";
const checklist = `<ol class="vt-checklist">
  <li><input type="checkbox"><div>Step one</div></li>
</ol>`;

test.describe("two checklists on one page", () => {
  test("ticking the second leaves the first alone, also after a reload", async ({
    page,
  }, testInfo) => {
    await loadPage(page, testInfo, checklist + checklist, [CHECKLIST_JS]);
    const boxes = page.locator(".vt-checklist input");
    await page.locator(".vt-checklist label").nth(1).click();
    await expect(boxes.nth(1)).toBeChecked();
    await expect(boxes.nth(0)).not.toBeChecked();

    await page.reload();
    await expect(boxes.nth(1)).toBeChecked();
    await expect(boxes.nth(0)).not.toBeChecked();
  });

  test("a single checklist keeps the ticks saved under its old key", async ({
    page,
  }, testInfo) => {
    await loadPage(page, testInfo, checklist, [CHECKLIST_JS]);
    await page.evaluate(() =>
      localStorage.setItem(
        "vt-checklist:" + location.pathname,
        JSON.stringify({ 0: true })
      )
    );
    await page.reload();
    await expect(page.locator(".vt-checklist input")).toBeChecked();
  });
});

test.describe("mermaid labels", () => {
  const draw = async (page, testInfo, source) => {
    await loadPage(
      page,
      testInfo,
      `<div class="vt-diagram"><div class="vt-mermaid">${source}</div></div>`,
      ["assets/mermaid.js"]
    );
    await page.waitForSelector(".vt-mermaid svg");
    return page.locator(".vt-mermaid .nodeLabel").first();
  };

  test("a <br/> in a label breaks the line", async ({ page }, testInfo) => {
    const node = await draw(
      page,
      testInfo,
      "flowchart LR\n A[first<br/>second]"
    );
    expect(await node.innerText()).toBe("first\nsecond");
  });

  test("an escaped <T> is no syntax error, and #lt;T#gt; shows it", async ({
    page,
  }, testInfo) => {
    const node = await draw(
      page,
      testInfo,
      'flowchart LR\n A["List&lt;T&gt;"]'
    );
    await expect(node).toContainText("List");

    const written = await draw(
      page,
      testInfo,
      'flowchart LR\n A["List#lt;T#gt;"]'
    );
    await expect(written).toHaveText("List<T>");
  });
});

const SOURCES = {
  "a raw <T>": "flowchart LR\n A[List<T>] --> B[end]",
  "a raw <<interface>>":
    "classDiagram\n class Shape {\n <<interface>>\n draw()\n }",
  "a pre wrapper": "<pre><code>flowchart LR\n A --> B</code></pre>",
  "an HTML comment": "<!-- note -->\nflowchart LR\n A --> B",
};

test.describe("mermaid sources with markup", () => {
  for (const [name, source] of Object.entries(SOURCES)) {
    test(`${name} still draws`, async ({ page }, testInfo) => {
      await loadPage(
        page,
        testInfo,
        `<div class="vt-diagram"><div class="vt-mermaid">${source}</div></div>`,
        ["assets/mermaid.js"]
      );
      const svg = page.locator(".vt-mermaid svg");
      await expect(svg).toBeVisible();
      await expect(svg).not.toContainText("Syntax error");
    });
  }
});

test("a change elsewhere leaves a wide diagram where the reader scrolled it", async ({
  page,
}, testInfo) => {
  await loadPage(
    page,
    testInfo,
    `<div class="vt-diagram" id="d"><svg width="2400" height="100"></svg></div><p id="out"></p>`
  );
  const diagram = page.locator("#d");
  await diagram.evaluate((el) => (el.scrollLeft = 900));
  await page.locator("#out").evaluate((el) => (el.textContent = "Correct"));
  expect(await diagram.evaluate((el) => el.scrollLeft)).toBe(900);
});

test.describe("breakout on load", () => {
  const code = (id) =>
    `<div class="vt-code" id="${id}"><pre><code>${"x".repeat(45)}</code></pre></div>`;
  const width = (page, sel) =>
    page.locator(sel).evaluate((el) => el.getBoundingClientRect().width);

  test("a code block below a split keeps the column width", async ({
    page,
  }, testInfo) => {
    await loadPage(
      page,
      testInfo,
      `<div class="vt-split"><div>${code("nested")}</div><div>b</div></div>${code("plain")}`
    );
    expect(await width(page, "#plain")).toBe(700);
  });

  test("a mermaid diagram has the same width on load and after a resize", async ({
    page,
  }, testInfo) => {
    const nodes = Array.from(
      { length: 6 },
      (_, i) => `N${i}[Step number ${i}]`
    );
    await loadPage(
      page,
      testInfo,
      `<div class="vt-diagram" id="d"><div class="vt-mermaid">flowchart LR\n ${nodes.join(" --> ")}</div></div>`,
      ["assets/mermaid.js"]
    );
    await page.waitForSelector(".vt-mermaid svg");
    const onLoad = await width(page, "#d");

    await page.evaluate(() => window.dispatchEvent(new Event("resize")));
    await page.waitForTimeout(400); // past the resize debounce
    expect(await width(page, "#d")).toBe(onLoad);
  });
});
