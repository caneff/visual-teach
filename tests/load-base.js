// Components reach base.js's helpers through window.vtBase, as a page does by
// linking base.js first.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

new Function(
  readFileSync(
    resolve(import.meta.dirname, "../skills/visual-teach/assets/base/base.js"),
    "utf8"
  )
)();
