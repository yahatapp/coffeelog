import { test } from "node:test";
import assert from "node:assert/strict";
import { moduleIssues, checkModules, classReferenceIssues } from "./check-css-modules.mjs";
test("module rules reject global selectors, wrong layers, raw values and private references", () => {
  assert.deepEqual(
    moduleIssues(
      "@layer components { .root { color: var(--cl-color-text); margin: 0; } }",
      "components",
    ).errors,
    [],
  );
  assert.deepEqual(
    moduleIssues(
      "@layer components { .root { background: color-mix(in srgb, var(--cl-color-on-primary-container) 8%, var(--cl-color-primary-container)); } }",
      "components",
    ).errors,
    [],
  );
  for (const css of [
    ".root { color: red; }",
    "@layer components { .root { background: red; } }",
    "@layer components { .root { background: #ffffff; } }",
    "@layer components { .root { background: oklch(0.5 0.1 120); } }",
    "@layer components { .root { background: color-mix(in srgb, red 8%, var(--cl-color-surface)); } }",
    "@layer components { .root { background: color-mix(in srgb, #123456 8%, transparent); } }",
    "@layer pages { .root { margin: 1rem; } }",
    "@layer components { button { color: #123456; } }",
    "@layer components { .root { color: var(--cl-ref-brand-primary); } }",
    "@layer components { .root { color: var(--cl-no-such-token); } }",
  ])
    assert.ok(moduleIssues(css, "components").errors.length, css);
});
test("current modules and class declarations agree", () => assert.deepEqual(checkModules(), []));

test("missing CSS class references fail independently of handwritten types", () => {
  const modules = new Map([["/tmp/sample.module.css", new Set(["root"])]]);
  assert.deepEqual(
    classReferenceIssues('import styles from "./sample.module.css"; styles.root;', "/tmp", modules),
    [],
  );
  assert.deepEqual(
    classReferenceIssues(
      'import "@yahatapp/ui/styles.css"; import styles from "./sample.module.css"; styles.root;',
      "/tmp",
      modules,
    ),
    [],
  );
  assert.match(
    classReferenceIssues(
      'import styles from "./sample.module.css"; styles.missing;',
      "/tmp",
      modules,
    ).join(),
    /Missing class/,
  );
});
