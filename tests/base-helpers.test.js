// base.js's shared helpers, and what a component does when base.js is missing.
import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const COMPONENTS = ["checklist", "code", "diagram", "math", "quiz", "sandbox"];
const source = (name) =>
  readFileSync(
    resolve(
      import.meta.dirname,
      `../skills/visual-teach/assets/components/${name}/${name}.js`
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

// A workspace can hold no base.js at all, or one copied before `register`
// existed; either way the component must stay inert rather than throw.
describe.each([
  ["no base.js", undefined],
  ["an older base.js", { init() {} }],
])("a component loaded with %s", (_, base) => {
  it.each(COMPONENTS)("%s warns and does not throw", (name) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const vtBase = window.vtBase;
    window.vtBase = base;
    try {
      expect(() => new Function(source(name))()).not.toThrow();
    } finally {
      window.vtBase = vtBase;
    }

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(`${name}.js loaded without`)
    );
  });
});
