import { createRequire } from "node:module";
import { resolve } from "node:path";
const require = createRequire(resolve("apps/brewlog/package.json"));
const { expect } = require("@playwright/test");

const SNACKBAR_THEME = {
  brewlog: {
    inverseSurface: "rgb(53, 47, 43)",
    inverseOnSurface: "rgb(247, 240, 234)",
    inversePrimary: "rgb(228, 191, 165)",
  },
  cafelog: {
    inverseSurface: "rgb(46, 50, 44)",
    inverseOnSurface: "rgb(239, 243, 235)",
    inversePrimary: "rgb(169, 210, 140)",
  },
};

export async function verifyNotices(page, { app, width, output }) {
  const tokens = SNACKBAR_THEME[app];
  if (!tokens) throw new Error(`Unsupported app for notice theme verification: ${app}`);
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  for (const [variant, title] of [
    ["success", "完了しました"],
    ["warning", "確認してください"],
    ["error", "エラーが発生しました"],
  ]) {
    const message = "確認用の長い日本語の操作結果です。".repeat(4);
    await page.evaluate((notice) => globalThis.__uiNotify(notice), { variant, message });
    const region = page.getByRole("region", { name: "操作結果の通知" });
    // High-priority notices use a separate live region until focused. Closed notices can remain mounted.
    const heading = region.locator("h2").filter({ hasText: title, visible: true });
    const body = region.getByText(message, { exact: true }).filter({ visible: true });
    const close = region.locator('[aria-label="通知を閉じる"]').filter({ visible: true });
    await expect(heading).toBeVisible();
    await expect(body).toBeVisible();
    await close.focus();
    await expect(region.getByRole("button", { name: "通知を閉じる", exact: true })).toBeVisible();
    const toast = heading.locator("xpath=../../..");
    await expect(toast).not.toHaveAttribute("data-starting-style", "");
    await expect
      .poll(() =>
        toast.evaluate((el) => {
          const style = getComputedStyle(el);
          return (
            style.opacity === "1" &&
            new DOMMatrix(style.transform).m42 === 0 &&
            el.getAnimations().every((anim) => anim.playState === "finished")
          );
        }),
      )
      .toBe(true);
    const t = await toast.boundingBox(),
      h = await heading.boundingBox(),
      header = await heading.locator("..").boundingBox(),
      b = await body.boundingBox(),
      c = await close.boundingBox(),
      icon = await close.locator("svg").boundingBox();
    await expect(toast).toHaveCSS("padding-top", "16px");
    expect(header.y - t.y).toBeCloseTo(t.y + t.height - (b.y + b.height), 0);
    expect(icon.y - t.y).toBeCloseTo(t.x + t.width - (icon.x + icon.width), 0);
    expect(h.x + h.width).toBeLessThanOrEqual(c.x);
    expect(b.y).toBeGreaterThanOrEqual(Math.max(h.y + h.height, c.y + c.height));
    expect(c.y).toBeLessThan(h.y + h.height);
    expect(c.y + c.height).toBeGreaterThan(h.y);
    expect(c.width).toBeGreaterThanOrEqual(48);
    expect(c.height).toBeGreaterThanOrEqual(48);
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(width);
    const statusIcon = heading.locator("..").locator("svg").first();
    const expectedIconColor = variant === "error" ? tokens.inverseOnSurface : tokens.inversePrimary;
    await expect(toast).toHaveCSS("background-color", tokens.inverseSurface);
    await expect(toast).toHaveCSS("color", tokens.inverseOnSurface);
    await expect(heading).toHaveCSS("color", tokens.inverseOnSurface);
    await expect(body).toHaveCSS("color", tokens.inverseOnSurface);
    await expect(statusIcon).toHaveCSS("color", expectedIconColor);
    const contrastRatio = (fg, bg) => {
      const channel = (v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      const luminance = (rgb) => {
        const [r, g, b] = rgb.match(/\d+/g).map(Number);
        return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
      };
      const l1 = luminance(fg);
      const l2 = luminance(bg);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    expect(contrastRatio(tokens.inverseOnSurface, tokens.inverseSurface)).toBeGreaterThanOrEqual(
      4.5,
    );
    expect(contrastRatio(expectedIconColor, tokens.inverseSurface)).toBeGreaterThanOrEqual(3);
    const audit = await new AxeBuilder({ page })
      .include('[aria-label="操作結果の通知"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(audit.violations).toEqual([]);
    const name =
      variant === "warning" ? `${app}-notice-${width}` : `${app}-notice-${variant}-${width}`;
    await page.screenshot({ path: resolve(output, `${name}.png`) });
    await page.keyboard.press("Enter");
    await expect(body).toBeHidden();
  }
}
