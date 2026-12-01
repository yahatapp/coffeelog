import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

export function declarations(css) {
  return new Map(
    [...css.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+);/g)].map((match) => [match[1], match[2].trim()]),
  );
}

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
const OKLCH_PATTERN =
  /^oklch\(\s*\d*\.?\d+%?\s+\d*\.?\d+%?\s+-?\d*\.?\d+(?:deg|rad|grad|turn)?(?:\s*\/\s*\d*\.?\d+%?)?\s*\)$/i;

function isValidColorMixColor(value) {
  return /^(?:transparent|currentColor)$/i.test(value) || isValidColor(value);
}

function isValidColorMixOperand(operand) {
  const trimmed = operand.trim();
  const leadingPct = trimmed.match(/^\d*\.?\d+%\s+([\s\S]+)$/);
  if (leadingPct) return isValidColorMixColor(leadingPct[1].trim());
  const trailingPct = trimmed.match(/^([\s\S]+?)\s+\d*\.?\d+%$/);
  if (trailingPct) return isValidColorMixColor(trailingPct[1].trim());
  return isValidColorMixColor(trimmed);
}

function isValidColor(value) {
  const trimmed = value.trim();
  if (/^(#[\da-f]{6}|rgba?\([\d\s.,/%]+\))$/i.test(trimmed)) return true;
  if (OKLCH_PATTERN.test(trimmed)) return true;
  if (/^color-mix\(/i.test(trimmed) && trimmed.endsWith(")")) {
    const inner = trimmed.slice(trimmed.indexOf("(") + 1, -1).trim();
    const parts = splitTopLevelCommas(inner);
    if (!parts || parts.length !== 3) return false;
    return (
      COLOR_MIX_SPACE.test(parts[0]) &&
      isValidColorMixOperand(parts[1]) &&
      isValidColorMixOperand(parts[2])
    );
  }
  return false;
}

export function validateTokens(contract, common, theme) {
  const values = new Map([...common, ...theme]);
  const errors = [];
  const resolving = new Set();
  const cache = new Map();
  function expand(name) {
    if (cache.has(name)) return cache.get(name);
    if (!values.has(name)) throw new Error(`Undefined token: ${name}`);
    if (resolving.has(name)) throw new Error(`Circular token: ${name}`);
    resolving.add(name);
    const result = values
      .get(name)
      .replace(/var\((--[\w-]+)\)/g, (_, reference) => expand(reference));
    resolving.delete(name);
    cache.set(name, result);
    return result;
  }
  const validators = {
    color: isValidColor,
    length: (value) => /^(?:0|-?\d*\.?\d+(?:rem|em|px|dvh|vh|vw|%))$/.test(value),
    duration: (value) => /^\d+(ms|s)$/.test(value),
    easing: (value) =>
      /^(?:linear|cubic-bezier\(\s*-?\d*\.?\d+(?:\s*,\s*-?\d*\.?\d+){3}\s*\)|linear\(\s*-?\d*\.?\d+(?:\s+\d*\.?\d+%){0,2}(?:\s*,\s*-?\d*\.?\d+(?:\s+\d*\.?\d+%){0,2})+\s*\))$/i.test(
        value,
      ),
    number: (value) => /^\d+(\.\d+)?$/.test(value),
    font: (value) => /\S/.test(value),
    shadow: (value) => /^.+$/.test(value),
  };
  for (const [name, rule] of Object.entries(contract)) {
    if (!values.has(name) && !rule.required) continue;
    try {
      const value = expand(name);
      if (!validators[rule.type]?.(value))
        errors.push(`Invalid ${rule.type}: ${name} = ${value}`);
    } catch (error) {
      errors.push(error.message);
      resolving.clear();
    }
  }
  for (const name of values.keys()) {
    try {
      expand(name);
    } catch (error) {
      errors.push(error.message);
      resolving.clear();
    }
  }
  return [...new Set(errors)];
}

export function checkRepository() {
  const root = new URL("../packages/ui/src/styles/", import.meta.url);
  const read = (file) => readFileSync(new URL(file, root), "utf8");
  const contract = JSON.parse(read("tokens/contract.json"));
  const common = declarations(read("tokens/primitives.css") + read("tokens/semantic.css"));
  const errors = [];
  for (const theme of ["brewlog", "cafelog"]) {
    errors.push(
      ...validateTokens(contract, common, declarations(read(`themes/${theme}.css`))).map(
        (error) => `${theme}: ${error}`,
      ),
    );
  }
  if (errors.length) throw new Error(errors.join("\n"));
  return Object.keys(contract).length;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`Validated ${checkRepository()} tokens in both themes.`);
}
