// code.js hands out one export object to both of its consumers (CommonJS and
// the browser global).
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";

const SRC = readFileSync(
  resolve(
    import.meta.dirname,
    "../skills/visual-teach/assets/components/code/code.js"
  ),
  "utf8"
);
const API = ["initPrism", "wireCodeBlock", "wireCopyButton", "wireIO"];

describe("code.js export surface", () => {
  it("exports the four functions through module.exports", () => {
    const module = { exports: {} };
    runInNewContext(SRC, { module, console: { warn() {} } });
    expect(Object.keys(module.exports).sort()).toEqual(API);
  });

  it("exports the same four as window.vtCode", () => {
    const window = {};
    runInNewContext(SRC, { window, console: { warn() {} } });
    expect(Object.keys(window.vtCode).sort()).toEqual(API);
  });
});
