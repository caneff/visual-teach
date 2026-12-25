// base.js's shared helpers, and what a component does when base.js is missing.
import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const CODE_SRC = readFileSync(
  resolve(
    import.meta.dirname,
    "../skills/visual-teach/assets/components/code/code.js"
  ),
  "utf8"
);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("vtBase.register", () => {
  it("warns about a block that throws and still wires the next one", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    document.body.innerHTML = '<i class="x">1</i><i class="x">2</i>';
    const wired = [];

    window.vtBase.register(
      ".x",
      (el) => {
        if (el.textContent === "1") throw new Error("boom");
        wired.push(el.textContent);
      },
      "x"
    );

    expect(wired).toEqual(["2"]);
    expect(warn).toHaveBeenCalledWith(
      "visual-teach x: failed to wire",
      expect.any(Error)
    );
  });
});

describe("a component loaded without base.js", () => {
  it("warns and leaves its blocks unwired", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const vtBase = window.vtBase;
    delete window.vtBase;
    document.body.innerHTML =
      '<div class="vt-code"><button class="vt-code-copy"></button><pre></pre></div>';
    try {
      new Function(CODE_SRC)();
    } finally {
      window.vtBase = vtBase;
    }

    expect(document.querySelector(".vt-code-copy").innerHTML).toBe("");
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("code.js loaded without")
    );
  });
});
