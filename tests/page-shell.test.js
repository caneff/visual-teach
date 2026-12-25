// The page shell an author copies out of visual-teach.md is the bare frame.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const DOC = readFileSync(
  resolve(import.meta.dirname, "../skills/visual-teach/assets/visual-teach.md"),
  "utf8"
);
const OPT_IN = [
  ".vt-metabar",
  ".vt-objectives",
  ".vt-recap",
  ".vt-teacher",
  ".vt-upnext",
];

// The copyable snippets, parsed as the markup an author would paste.
const snippets = [...DOC.matchAll(/^```html\n(.*?)^```/gms)].map((m) => {
  const doc = document.implementation.createHTMLDocument("");
  doc.body.innerHTML = m[1];
  return { source: m[1], doc };
});
const skeletons = snippets.filter((s) => s.source.startsWith("<main>"));
const others = snippets.filter((s) => !s.source.startsWith("<main>"));

describe("page shell", () => {
  it("has one skeleton holding the frame and no opt-in block", () => {
    expect(skeletons).toHaveLength(1);
    const { doc } = skeletons[0];
    for (const sel of [".vt-kicker", ".vt-lede", "h2"]) {
      expect(doc.querySelector(sel), sel).not.toBeNull();
    }
    expect(OPT_IN.filter((sel) => doc.querySelector(sel))).toEqual([]);
  });

  it("gives each opt-in block its markup outside the skeleton", () => {
    expect(
      OPT_IN.filter((sel) => !others.some((s) => s.doc.querySelector(sel)))
    ).toEqual([]);
  });
});
