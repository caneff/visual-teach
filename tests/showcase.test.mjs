// scripts/showcase.js takes its component list from the folders: run it on a
// copy of the tree with one extra component in it.
import { test, expect, beforeEach, afterEach } from "vitest";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const repo = resolve(import.meta.dirname, "..");
const COMPONENTS = "skills/visual-teach/assets/components";
let root;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "vt-showcase-"));
  for (const path of ["package.json", "scripts", COMPONENTS]) {
    cpSync(join(repo, path), join(root, path), { recursive: true });
  }
  mkdirSync(join(root, "demo"));
  mkdirSync(join(root, COMPONENTS, "newcomer"));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

const add = (file, text) =>
  writeFileSync(join(root, COMPONENTS, "newcomer", file), text);

const showcase = () =>
  spawnSync("node", [join(root, "scripts/showcase.js")], { encoding: "utf8" });

test("a component with no demo.html fails the build", () => {
  const run = showcase();

  expect(run.status).toBe(1);
  expect(run.stderr).toContain("missing demo.html in components: newcomer");
});

test("a new component reaches the page with its CSS and script", () => {
  add("demo.html", '<body><p class="vt-newcomer">hello newcomer</p></body>');
  add("newcomer.js", "");

  expect(showcase().status).toBe(0);
  const page = readFileSync(join(root, "demo/showcase.html"), "utf8");
  expect(page).toContain("hello newcomer");
  expect(page).toContain('components/newcomer/newcomer.css"');
  expect(page).toContain('components/newcomer/newcomer.js"');
});
