import { test } from "node:test";
import assert from "node:assert/strict";
import { declarations, validateTokens, checkRepository } from "./check-design-tokens.mjs";
const contract = { "--cl-text": { type: "color", required: true } };
test("required tokens, reference chains, cycles and types", () => {
  assert.deepEqual(
    validateTokens(contract, new Map(), declarations("--ref: #123456; --cl-text: var(--ref);")),
    [],
  );
  assert.match(validateTokens(contract, new Map(), new Map()).join(), /Undefined/);
  assert.match(
    validateTokens(contract, new Map(), declarations("--cl-text: var(--missing);")).join(),
    /Undefined/,
  );
  assert.match(
    validateTokens(
      contract,
      new Map(),
      declarations("--cl-text: var(--ref); --ref: var(--cl-text);"),
    ).join(),
    /Circular/,
  );
  assert.match(
    validateTokens(contract, new Map(), declarations("--cl-text: 1rem;")).join(),
    /Invalid color/,
  );
});
test("extended token types validate easing, modern color syntax and extended lengths", () => {
  const extendedContract = {
    "--cl-ease-linear": { type: "easing", required: true },
    "--cl-ease-bezier": { type: "easing", required: true },
    "--cl-ease-linear-fn": { type: "easing", required: true },
    "--cl-color-mix": { type: "color", required: true },
    "--cl-color-oklch": { type: "color", required: true },
    "--cl-len-zero": { type: "length", required: true },
    "--cl-len-neg-em": { type: "length", required: true },
    "--cl-len-neg-px": { type: "length", required: true },
  };
  assert.deepEqual(
    validateTokens(
      extendedContract,
      declarations("--ref-a: #242424; --ref-b: #ffffff;"),
      declarations(`
        --cl-ease-linear: linear;
        --cl-ease-bezier: cubic-bezier(0.05, 0.7, 0.1, 1);
        --cl-ease-linear-fn: linear(0, 0.25 75%, 1);
        --cl-color-mix: color-mix(in srgb, var(--ref-a) 8%, transparent);
        --cl-color-oklch: oklch(0.55 0.12 45 / 80%);
        --cl-len-zero: 0;
        --cl-len-neg-em: -0.01em;
        --cl-len-neg-px: -0.25px;
      `),
    ),
    [],
  );
  assert.match(
    validateTokens(
      { "--cl-ease": { type: "easing", required: true } },
      new Map(),
      declarations("--cl-ease: ease-invalid;"),
    ).join(),
    /Invalid easing/,
  );
  assert.match(
    validateTokens(
      { "--cl-ease": { type: "easing", required: true } },
      new Map(),
      declarations("--cl-ease: cubic-bezier(0.2, 0, 1);"),
    ).join(),
    /Invalid easing/,
  );
  assert.match(
    validateTokens(
      { "--cl-col": { type: "color", required: true } },
      new Map(),
      declarations("--cl-col: color-mix(in srgb, red 8%, transparent);"),
    ).join(),
    /Invalid color/,
  );
  assert.match(
    validateTokens(
      { "--cl-col": { type: "color", required: true } },
      new Map(),
      declarations("--cl-col: oklch(invalid);"),
    ).join(),
    /Invalid color/,
  );
  assert.match(
    validateTokens(
      { "--cl-len": { type: "length", required: true } },
      new Map(),
      declarations("--cl-len: 10;"),
    ).join(),
    /Invalid length/,
  );
});
test("both repository themes meet the public contract", () => assert.ok(checkRepository() > 0));
test("theme text pairs and input boundaries meet contrast requirements", async () => {
  const { readFileSync } = await import("node:fs");
  const root = new URL("../packages/ui/src/styles/", import.meta.url);
  function luminance(hex) {
    const channels = hex
      .slice(1)
      .match(/../g)
      .map((n) => parseInt(n, 16) / 255)
      .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }
  function contrast(a, b) {
    const x = luminance(a),
      y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  for (const theme of ["brewlog", "cafelog"]) {
    const values = new Map([
      ...declarations(readFileSync(new URL("tokens/semantic.css", root), "utf8")),
      ...declarations(readFileSync(new URL(`themes/${theme}.css`, root), "utf8")),
    ]);
    const resolveColor = (token) => {
      const value = values.get(token);
      const ref = value.match(/^var\(([^)]+)\)$/);
      return ref ? resolveColor(ref[1]) : value;
    };
    const color = (name) => resolveColor(`--cl-${name}`);
    assert.equal(color("color-surface"), "#f5f5f5");
    assert.equal(color("color-background"), color("color-surface"));
    for (const [foreground, background] of [
      ["color-text", "color-background"],
      ["color-text-muted", "color-background"],
      ["color-text-muted", "color-surface-container-lowest"],
      ["color-text-subtle", "color-background"],
      ["color-text-subtle", "color-surface-container-lowest"],
      ["color-on-surface", "color-surface"],
      ["color-on-surface-variant", "color-surface"],
      ["color-on-action-primary", "color-action-primary"],
      ["color-on-action-primary", "color-action-primary-hover"],
      ["color-action-primary", "color-surface"],
      ["color-action-primary", "color-surface-container-lowest"],
      ["color-action-primary", "color-surface-tonal"],
      ["color-action-primary", "color-action-secondary-hover"],
      ["color-on-action-secondary", "color-action-secondary-hover"],
      ["color-on-action-secondary", "color-action-secondary"],
      ["color-on-primary-container", "color-primary-container"],
      ["color-on-secondary", "color-secondary"],
      ["color-on-secondary-container", "color-secondary-container"],
      ["color-on-tertiary", "color-tertiary"],
      ["color-on-tertiary-container", "color-tertiary-container"],
      ["color-on-error-container", "color-error-container"],
      ["color-inverse-on-surface", "color-inverse-surface"],
      ["color-inverse-primary", "color-inverse-surface"],
      ["color-on-surface", "color-surface-container-low"],
      ["color-on-surface-variant", "color-surface-container-low"],
      ["color-on-surface", "color-surface-container"],
      ["color-on-surface-variant", "color-surface-container"],
      ["color-on-surface", "color-surface-container-high"],
      ["color-on-surface-variant", "color-surface-container-high"],
      ["color-on-surface", "color-surface-container-highest"],
      ["color-on-surface-variant", "color-surface-container-highest"],
      ["color-success", "color-success-surface"],
      ["color-warning", "color-warning-surface"],
      ["color-error", "color-error-surface"],
    ])
      assert.ok(
        contrast(color(foreground), color(background)) >= 4.5,
        `${theme}: ${foreground}/${background}`,
      );
    for (const background of [
      "color-surface",
      "color-surface-container-lowest",
      "color-surface-container-low",
      "color-surface-container",
      "color-surface-container-high",
      "color-surface-container-highest",
      "color-surface-tonal",
      "color-tertiary-container",
    ])
      assert.ok(
        contrast(color("color-outline"), color(background)) >= 3,
        `${theme}: color-outline/${background}`,
      );
    for (const background of [
      "color-surface",
      "color-surface-container-lowest",
      "color-surface-container-low",
      "color-surface-container",
      "color-surface-container-high",
      "color-surface-container-highest",
      "color-surface-tonal",
      "color-primary-container",
      "color-tertiary-container",
    ]) {
      const ratio = contrast(color("color-focus"), color(background));
      assert.ok(
        ratio >= 3.5 && ratio <= 5,
        `${theme}: color-focus/${background} (${ratio.toFixed(2)})`,
      );
    }
    assert.equal(values.get("--cl-focus-width"), "2px");
    assert.equal(color("color-border-input"), color("color-outline"));
    assert.equal(color("color-border-decorative"), color("color-outline-variant"));
  }
});
