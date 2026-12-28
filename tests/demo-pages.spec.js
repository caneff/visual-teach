import { test, expect } from "@playwright/test";
import { existsSync, readdirSync } from "fs";
import { dirname, join, relative, resolve } from "path";
import { fileURLToPath, pathToFileURL } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repo = resolve(__dirname, "..");
const library = join(repo, "skills/visual-teach/assets");
const demos = join(repo, "demo/adoption-demos");

// Every lesson and reference page of every demo course.
const PAGES = readdirSync(demos, { withFileTypes: true })
  .filter((course) => course.isDirectory())
  .flatMap((course) =>
    ["lessons", "reference"].flatMap((kind) => {
      const dir = join(demos, course.name, "visual-teach", kind);
      return readdirSync(dir)
        .filter((file) => file.endsWith(".html"))
        .map((file) => join(dir, file));
    })
  );

// A file the library has, requested from a demo course's own asset folder.
function isPrivateCopy(url) {
  const [, rel] =
    url.match(/\/demo\/adoption-demos\/[^/]+\/visual-teach\/assets\/(.+)$/) ??
    [];
  return rel !== undefined && existsSync(join(library, rel));
}

test("finds the demo pages", () => {
  expect(PAGES.length).toBeGreaterThan(0);
});

for (const path of PAGES) {
  test(`${relative(demos, path)} loads cleanly from the one library`, async ({
    page,
  }) => {
    const failed = [];
    const copies = [];
    const errors = [];
    page.on("requestfailed", (request) => failed.push(request.url()));
    page.on("request", (request) => {
      if (isPrivateCopy(request.url())) copies.push(request.url());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    // A block that fails to wire is caught and only warned about.
    page.on("console", (message) => {
      if (message.text().startsWith("visual-teach"))
        errors.push(message.text());
    });

    await page.goto(pathToFileURL(path).href);
    await page.waitForLoadState("networkidle");

    expect(failed, "failed requests").toEqual([]);
    expect(errors, "script errors").toEqual([]);
    expect(copies, "loaded from a copy of the library").toEqual([]);
  });
}
