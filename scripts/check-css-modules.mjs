import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import postcss from "postcss";
const roots = ["packages/ui/src", "apps/brewlog/src", "apps/cafelog/src", "scripts/ui"];
const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`],
  );
function splitTopLevelCommas(input) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth < 0) return null;
    } else if (ch === "," && depth === 0) {
      parts.push(input.slice(start, i).trim());
      start = i + 1;
    }
  }
  if (depth !== 0) return null;
  parts.push(input.slice(start).trim());
  return parts;
}

const COLOR_MIX_SPACE =
  /^in\s+(?:srgb|srgb-linear|display-p3|a98-rgb|prophoto-rgb|rec2020|lab|oklab|xyz|xyz-d50|xyz-d65|(?:hsl|hwb|lch|oklch)(?:\s+(?:shorter|longer|increasing|decreasing)\s+hue)?)$/i;

function isApprovedColorMixOperand(operand) {
  const trimmed = operand.trim();
  const pct = "(?:\\d*\\.?\\d+%|var\\(--[\\w-]+\\))";
  const leadingPct = trimmed.match(new RegExp(`^${pct}\\s+([\\s\\S]+)$`));
  if (leadingPct && isApprovedColorValue(leadingPct[1].trim())) return true;
  const trailingPct = trimmed.match(new RegExp(`^([\\s\\S]+?)\\s+${pct}$`));
  if (trailingPct && isApprovedColorValue(trailingPct[1].trim())) return true;
  return isApprovedColorValue(trimmed);
}

function isApprovedColorValue(value) {
  const trimmed = value.trim();
  if (/^(?:currentColor|transparent|none|inherit)$/i.test(trimmed)) return true;
  if (/^var\(--[\w-]+\)$/.test(trimmed)) return true;
  const varWithFallback = trimmed.match(/^var\(--[\w-]+\s*,\s*([\s\S]+)\)$/);
  if (varWithFallback) return isApprovedColorValue(varWithFallback[1]);
  if (/^color-mix\(/i.test(trimmed) && trimmed.endsWith(")")) {
    const inner = trimmed.slice(trimmed.indexOf("(") + 1, -1).trim();
    const parts = splitTopLevelCommas(inner);
    if (!parts || parts.length !== 3) return false;
    return (
      COLOR_MIX_SPACE.test(parts[0]) &&
      isApprovedColorMixOperand(parts[1]) &&
      isApprovedColorMixOperand(parts[2])
    );
  }
  return false;
}

export function moduleIssues(css, layer) {
  const errors = [];
  const classes = new Set();
  const local = new Set();
  const tree = postcss.parse(css);
  tree.walkDecls((d) => {
    if (d.prop.startsWith("--")) local.add(d.prop);
  });
  tree.walkRules((rule) => {
    if (rule.parent.type === "atrule" && rule.parent.name.endsWith("keyframes")) return;
    for (const match of rule.selector.matchAll(/\.([a-zA-Z_][\w-]*)/g)) classes.add(match[1]);
    if (!rule.selector.startsWith(".")) errors.push(`Selector needs local class: ${rule.selector}`);
    if (rule.selector.includes(":global")) errors.push("Global selector");
    let p = rule.parent;
    while (p && !(p.type === "atrule" && p.name === "layer")) p = p.parent;
    if (!p || p.params !== layer) errors.push(`Expected layer ${layer}`);
  });
  tree.walkDecls((d) => {
    if (/var\(--cl-ref-/.test(d.value)) errors.push("Primitive token reference");
    if (
      /^(color|background|background-color|border-color|outline-color|accent-color|fill|stroke)$/.test(
        d.prop,
      ) &&
      !isApprovedColorValue(d.value)
    )
      errors.push(`Unapproved color in ${d.prop}`);
    if (/#[\da-f]{3,8}\b|\b(?:rgb|hsl|oklch|oklab|lab|lch|hwb)a?\(/i.test(d.value))
      errors.push(`Raw color in ${d.prop}`);
    const withoutVars = d.value.replace(/var\([^)]*\)/g, "");
    if (/\b\d*\.?\d+(?:px|rem|ms|s)\b/.test(withoutVars)) errors.push(`Raw dimension in ${d.prop}`);
    if (
      ["font-weight", "opacity", "z-index"].includes(d.prop) &&
      /^\d/.test(d.value) &&
      !["0", "1"].includes(d.value)
    )
      errors.push(`Raw number in ${d.prop}`);
    for (const [, name] of d.value.matchAll(/var\((--[\w-]+)/g)) {
      if (name.startsWith("--cl-") && !contractNames.has(name) && !local.has(name))
        errors.push(`Unknown public token: ${name}`);
      if (name.startsWith("--_") && !local.has(name))
        errors.push(`Missing local variable: ${name}`);
    }
  });
  return { errors: [...new Set(errors)], classes };
}
const contractNames = new Set(
  Object.keys(JSON.parse(readFileSync("packages/ui/src/styles/tokens/contract.json", "utf8"))),
);
export function classReferenceIssues(source, directory, modules) {
  const issues = [];
  for (const [, name, path] of source.matchAll(
    /import\s+(\w+)\s+from\s+["']([^"']+\.module\.css)["']/g,
  )) {
    const classes = modules.get(resolve(directory, path));
    const access = new RegExp(String.raw`(?<![\w/.-])${name}\.(\w+)`, "g");
    for (const [, className] of source.matchAll(access))
      if (!classes?.has(className)) issues.push(`Missing class ${name}.${className}`);
  }
  return issues;
}
export function checkModules() {
  const issues = [];
  const modules = new Map();
  for (const file of roots.flatMap(files).filter((f) => f.endsWith(".module.css"))) {
    const result = moduleIssues(
      readFileSync(file, "utf8"),
      file.includes("packages/ui")
        ? "components"
        : file.startsWith("scripts/ui/") || file.includes("/pages/")
          ? "pages"
          : "components",
    );
    issues.push(...result.errors.map((e) => `${file}: ${e}`));
    modules.set(resolve(file), result.classes);
    const declaration = file + ".d.ts";
    if (!existsSync(declaration)) {
      issues.push(`Missing CSS declaration: ${declaration}`);
      continue;
    }
    const declared = new Set(
      [...readFileSync(declaration, "utf8").matchAll(/readonly\s+(\w+)\s*:/g)].map((m) => m[1]),
    );
    if (
      [...result.classes].some((c) => !declared.has(c)) ||
      [...declared].some((c) => !result.classes.has(c))
    )
      issues.push(`Stale CSS declaration: ${declaration}`);
  }
  for (const file of roots.flatMap(files).filter((f) => /\.tsx?$/.test(f))) {
    const source = readFileSync(file, "utf8");
    issues.push(
      ...classReferenceIssues(source, dirname(file), modules).map((issue) => `${file}: ${issue}`),
    );
  }

  return issues;
}
if (
  process.argv[1]?.endsWith("/check-css-modules.mjs") ||
  process.argv[1] === "scripts/check-css-modules.mjs"
) {
  const issues = checkModules();
  if (issues.length) throw new Error(issues.join("\n"));
  console.log("CSS Modules, layers, values and declarations verified.");
}
