// Every vt-* class a demo uses is defined in the shipped CSS. The demos are the
// documentation, so there is no list to keep. css-tree gives exact class names
// and skips comments and strings, which a substring search would not.
import { readFileSync } from "fs";
import { resolve, join } from "path";
import { test, expect } from "vitest";
import * as csstree from "css-tree";
import { components, componentsDir } from "../scripts/components.js";

const base = resolve(componentsDir, "../base");
const read = (p) => readFileSync(p, "utf8");

const defined = new Set();
for (const file of [
  join(base, "base.css"),
  ...components.map((name) => join(componentsDir, name, `${name}.css`)),
]) {
  csstree.walk(csstree.parse(read(file), { parseValue: false }), (node) => {
    if (node.type === "ClassSelector") defined.add(node.name);
  });
}

test("every vt-* class a demo uses is defined in the CSS", () => {
  const undefinedClasses = [
    join(base, "demo.html"),
    ...components.map((name) => join(componentsDir, name, "demo.html")),
  ].flatMap((file) => {
    const doc = new DOMParser().parseFromString(read(file), "text/html");
    return [...doc.querySelectorAll("[class]")]
      .flatMap((el) => [...el.classList])
      .filter((c) => c.startsWith("vt-") && !defined.has(c))
      .map((c) => `${c} (${file})`);
  });

  expect(undefinedClasses).toEqual([]);
});
