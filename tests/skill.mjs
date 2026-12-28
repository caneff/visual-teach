import { test, expect } from "vitest";
import { existsSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { components } from "../scripts/components.js";

const __dir = dirname(fileURLToPath(import.meta.url));
const root = join(__dir, "../skills/visual-teach");

// ── Base files ─────────────────────────────────────────────────
test("assets/base/base.css exists", () => {
  expect(existsSync(join(root, "assets/base/base.css"))).toBe(true);
});

test("assets/base/base.js exists", () => {
  expect(existsSync(join(root, "assets/base/base.js"))).toBe(true);
});

// ── Component structure ────────────────────────────────────────
for (const name of components) {
  test(`components/${name}/demo.html exists`, () => {
    expect(existsSync(join(root, "assets/components", name, "demo.html"))).toBe(
      true
    );
  });

  test(`components/${name}/${name}.css exists`, () => {
    expect(
      existsSync(join(root, "assets/components", name, `${name}.css`))
    ).toBe(true);
  });
}
