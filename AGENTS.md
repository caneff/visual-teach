# AGENTS.md

Agent instructions for the visual-teach repo. See `docs/PRD.md` for the project
spec, `GLOSSARY.md` for the glossary, and `docs/adr/` for decisions.

## Component catalog is machine-enforced

The folders under `skills/visual-teach/assets/components/` are the only list of
components: `scripts/components.js` reads them for `npm run showcase` and the
tests. `npm run showcase` fails on a folder with no `demo.html`, and the
pre-commit hook runs it and stages `demo/showcase.html`. A new component also
needs a row in the Catalog (`skills/visual-teach/assets/visual-teach.md`) and
screenshot baselines (§ Visual snapshots); nothing adds those for you.

## Demo courses use the one library

The lesson and reference pages under `demo/adoption-demos/` link
`skills/visual-teach/assets/` by relative path. A demo course's own `assets/`
folder holds only the files that belong to its lessons; never copy a library
file into it. `tests/demo-pages.spec.js` (the `visual` CI check) fails when a
lesson or reference page loads a library file from such a copy.

## Agent skills

### Issue tracker

Issues tracked as GitHub issues via the `gh` CLI; external PRs are not a triage surface. See `docs/agents/issue-tracker.md`.

### Triage labels

Six canonical triage labels, default vocabulary (needs-triage, needs-info, ready-for-agent, ready-for-human, backlog, wontfix). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Testing standards

See `TESTING_STANDARDS.md`. Rule summary: test behavior in jsdom; CSS correctness via stylelint; no prose change-detectors; no source-grep tests.

### Visual snapshots (Playwright)

The `visual` CI check screenshots each component (and the base demo) and diffs
against committed baselines in `tests/visual-snapshots/`. Any change that alters
rendered output — adding/removing a component, changing base layout, anything
that shifts page height or pixels — makes this check fail with a screenshot diff.
That is expected: it means the baseline is stale, not that the code is wrong.

To refresh: `npm run docker:regen-baselines`, then commit the changed `*.png`.
Always regenerate in the pinned Playwright container (that's what the script
does) — local fonts render differently and would fail CI. The script self-cleans
`test-results/`/`playwright-report/` first (they can be left root-owned by a
prior container run and otherwise block the regen with EACCES). Review the diff
images under `test-results/` before committing to confirm the change is intended.

## End-to-end seam

- **Seam**: `npm run lint && npm test`
- **Blind to**: rendered pixels (the `visual` CI check diffs Playwright screenshots against `tests/visual-snapshots/` in Docker, not this command), and whether a lesson or audit report built on these components reads well to a learner
