import { createRequire } from "node:module";
import { resolve } from "node:path";
const require = createRequire(resolve("apps/brewlog/package.json"));
const { expect } = require("@playwright/test");
export async function verifyBrewForms(
  page,
  { baseURL, output, width, ids, hold, count, release, readMode },
) {
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  const audit = async (name) => {
    if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth))
      throw new Error("Form overflows viewport");
    for (const button of await page
      .getByRole("button", { name: /注ぎ回数を|評価上げる|評価下げる/ })
      .all()) {
      const box = await button.boundingBox();
      if (!box || box.width < 48 || box.height < 48) throw new Error("Counter target below 48px");
    }
    const result = await new AxeBuilder({ page })
      .include("form")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    if (result.violations.length)
      throw new Error(
        `${name}: ${JSON.stringify(result.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })))}`,
      );
    await page.waitForTimeout(200);
    await page.screenshot({
      path: resolve(output, `brewlog-${name}-${width}.png`),
      fullPage: true,
      animations: "allow",
      timeout: 30000,
    });
  };
  const save = async ({ success, path, preserve, pending }) => {
    const before = count();
    hold();
    await page.getByRole("button", { name: /保存/ }).last().click();
    await expect.poll(count).toBe(before + 1);
    await expect(page.getByRole("button", { name: /保存中/ })).toBeDisabled();
    await page.keyboard.press("Enter");
    if (pending) await pending();
    await expect.poll(count).toBe(before + 1);
    await release(success ? 200 : 500);
    if (success) await expect(page).toHaveURL(new RegExp(path + "$"));
    else {
      await expect(page.getByRole("button", { name: /保存する/ }).last()).toBeEnabled();
      if (preserve) await preserve();
    }
  };
  const verifyRequiredBrewDate = async (submitLabel, mode) => {
    const brewDate = page.locator("#brewDate");
    const date = await brewDate.inputValue();
    expect(date).not.toBe("");
    const before = count();
    await brewDate.fill("");
    await page.getByRole("button", { name: submitLabel, exact: true }).click();
    await expect(brewDate).toBeFocused();
    await expect(brewDate).toHaveAttribute("aria-invalid", "true");
    await expect(brewDate).toHaveAccessibleDescription("抽出日を入力してください。");
    expect(count()).toBe(before);
    await page.screenshot({ path: resolve(output, `brewlog-${mode}-missing-date-${width}.png`) });
    await brewDate.fill(date);
  };
  await page.goto(baseURL + "/beans/new");
  await page.getByRole("textbox", { name: "豆の名前", exact: true }).fill("検証用の新しい豆");
  await page.locator("label").filter({ hasText: "スペシャルティコーヒー" }).click();
  await page.getByRole("combobox", { name: "購入店 (任意)", exact: true }).selectOption("new");
  await page.getByRole("textbox", { name: "店舗名", exact: true }).fill("新しい検証店");
  await page
    .getByRole("textbox", { name: "お店のリンク 1", exact: true })
    .fill("https://example.com/store");
  const roast = page.getByRole("slider", { name: "焙煎度", exact: true });
  await roast.focus();
  await page.keyboard.press("ArrowRight");
  await expect(roast).toHaveAttribute("aria-valuenow", "4");
  await audit("bean-create");
  await save({
    success: false,
    preserve: () =>
      expect(page.getByRole("textbox", { name: "豆の名前", exact: true })).toHaveValue(
        "検証用の新しい豆",
      ),
  });
  await save({ success: true, path: "/beans" });
  await expect(
    page.getByRole("region", { name: "操作結果の通知" }).getByText("豆を登録しました。"),
  ).toBeVisible();
  await page.goto(baseURL + `/beans/${ids.bean}/edit`);
  const beanName = page.getByRole("textbox", { name: "豆の名前", exact: true });
  await expect(beanName).toHaveValue("検証用コーヒー豆");
  await beanName.fill("編集後の豆");
  await audit("bean-edit");
  await save({ success: false, preserve: () => expect(beanName).toHaveValue("編集後の豆") });
  await save({ success: true, path: "/beans" });
  await expect(
    page.getByRole("region", { name: "操作結果の通知" }).getByText("豆を更新しました。"),
  ).toBeVisible();
  await page.goto(baseURL + `/beans/new?parentBeanId=${ids.bean}`);
  await expect(page.getByRole("textbox", { name: "豆の名前", exact: true })).toBeDisabled();
  await page.getByLabel("購入日", { exact: true }).fill("2026-11-01");
  await expect(page.getByRole("textbox", { name: "バージョン名", exact: true })).toHaveValue(
    "2026.11.01",
  );
  await save({ success: true, path: "/beans" });
  await page.goto(baseURL + `/logs/new?beanId=${ids.bean}`);
  await expect(page.getByRole("combobox", { name: "コーヒー豆", exact: true })).toHaveValue(
    ids.bean,
  );
  await expect(page.getByRole("combobox", { name: "ドリッパー", exact: true })).toHaveValue(
    ids.dripper,
  );
  const grind = page.getByRole("slider", { name: /挽き目/ });
  await grind.focus();
  await page.keyboard.press("ArrowRight");
  await expect(grind).toHaveAttribute("aria-valuenow", "11");
  const alignment = await page.locator("[data-slider-mark]").evaluateAll((nodes) =>
    nodes.map((el) => {
      const label = document.querySelector(`[data-slider-label="${el.dataset.sliderMark}"]`);
      const a = el.getBoundingClientRect(),
        b = label.getBoundingClientRect();
      return Math.abs(a.left + a.width / 2 - (b.left + b.width / 2));
    }),
  );
  if (alignment.some((delta) => delta > 1.5))
    throw new Error("Slider marks and labels are misaligned");
  const track = await page.locator("[data-slider-track]").boundingBox();
  await page.mouse.click(track.x + track.width * 0.75, track.y + track.height / 2);
  await expect
    .poll(async () => Number(await grind.getAttribute("aria-valuenow")))
    .toBeGreaterThan(11);
  const labels = await page.locator("[data-slider-label]").evaluateAll((nodes) =>
    nodes
      .filter((el) => getComputedStyle(el).visibility !== "hidden")
      .map((el) => ({
        left: el.getBoundingClientRect().left,
        right: el.getBoundingClientRect().right,
      })),
  );
  for (let i = 1; i < labels.length; i++)
    if (labels[i].left < labels[i - 1].right) throw new Error("Slider labels overlap");
  await page.getByRole("button", { name: /アイス/ }).click();
  await page.getByRole("spinbutton", { name: /氷の量/ }).fill("100");
  await page.getByRole("spinbutton", { name: "注ぎ回数 (投)", exact: true }).fill("2");
  await page.getByRole("combobox", { name: "注水量 (ml)", exact: true }).first().selectOption("50");
  await page.getByRole("combobox", { name: "時間 (秒)", exact: true }).first().selectOption("30");
  await page
    .getByRole("combobox", { name: "注ぎ方", exact: true })
    .first()
    .selectOption("center_only");
  await page.getByRole("button", { name: "評価上げる", exact: true }).click();
  const rinse = page.getByRole("switch", { name: "リンス", exact: true });
  const bypass = page.getByRole("switch", { name: "加水", exact: true });
  await expect(rinse).not.toBeChecked();
  await rinse.press("Space");
  await expect(rinse).toBeChecked();
  await expect(bypass).not.toBeChecked();
  await page.getByText("加水", { exact: true }).click();
  await expect(bypass).toBeChecked();
  const brewComment = page.getByRole("textbox", { name: "抽出コメント", exact: true });
  const firstPourPreset = page.getByRole("button", { name: "一投目ステア", exact: true });
  const fourthPourPreset = page.getByRole("button", { name: "四投目75度", exact: true });
  const presetSurface = firstPourPreset.locator(":scope > span");
  await expect(presetSurface).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(presetSurface).toHaveCSS("border-top-style", "solid");
  await expect(presetSurface).toHaveCSS("padding-top", "4px");
  await expect(presetSurface).toHaveCSS("font-size", "12px");
  const beforePresets = count();
  await firstPourPreset.press("Enter");
  await expect(brewComment).toHaveValue("一投目ステア\n");
  await fourthPourPreset.click();
  await expect(brewComment).toHaveValue("一投目ステア\n四投目75度\n");
  expect(count()).toBe(beforePresets);
  const savedComment = "一投目ステア\n四投目75度\n試験した抽出コメント";
  await brewComment.fill(savedComment);
  await expect(page.getByText(/仕上がり量/)).toHaveCount(0);
  const waterTemp = page.getByRole("spinbutton", { name: /湯温/ });
  const beforeInvalid = count();
  await waterTemp.fill("0");
  await page.getByRole("button", { name: "記録を保存する", exact: true }).click();
  await expect(waterTemp).toBeFocused();
  await expect(waterTemp).toHaveAttribute("aria-invalid", "true");
  expect(count()).toBe(beforeInvalid);
  await waterTemp.fill("85");
  await verifyRequiredBrewDate("記録を保存する", "create");
  await audit("log-create");
  await save({
    success: false,
    pending: async () => {
      await expect(brewComment).toBeDisabled();
      await expect(firstPourPreset).toBeDisabled();
      await expect(
        page.getByRole("spinbutton", { name: "注ぎ回数 (投)", exact: true }),
      ).toBeDisabled();
      await expect(page.getByRole("navigation")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "戻る", exact: true })).toBeDisabled();
      await expect(page).toHaveURL(/\/logs\/new/);
    },
    preserve: async () => {
      await expect(page.getByRole("alert")).toContainText("入力内容は保持されています");
      await expect(rinse).toBeChecked();
      await expect(bypass).toBeChecked();
      await expect(brewComment).toHaveValue(savedComment);
    },
  });
  await save({ success: true, path: "/logs" });
  await expect(
    page.getByRole("region", { name: "操作結果の通知" }).getByText("抽出記録を保存しました。"),
  ).toBeVisible();
  await page.getByRole("link", { name: /アイス/ }).click();
  const rinseDetail = page.getByText("リンス", { exact: true }).locator("..").locator("dd");
  await expect(rinseDetail).toHaveText("あり");
  const bypassDetail = page.getByText("加水", { exact: true }).locator("..").locator("dd");
  await expect(bypassDetail).toHaveText("あり");
  const commentDetail = page.getByRole("heading", { name: "抽出コメント", exact: true });
  await expect(commentDetail.locator("../..").locator("p")).toHaveText(savedComment);
  const logPath = new URL(page.url()).pathname;
  await page.goto(baseURL + `${logPath}/edit`);
  await expect(brewComment).toHaveValue(savedComment);
  await fourthPourPreset.click();
  await expect(brewComment).toHaveValue(`${savedComment}\n四投目75度\n`);
  await expect(bypass).toBeChecked();
  await expect(rinse).toBeChecked();
  await rinse.click();
  await expect(rinse).not.toBeChecked();
  await bypass.press("Space");
  await expect(bypass).not.toBeChecked();
  await page
    .getByRole("textbox", { name: "テイスティングノート", exact: true })
    .fill("編集したノート");
  await expect(page.getByText(/未保存の変更があります/)).toBeVisible();
  await expect(page.getByText(/仕上がり量/)).toHaveCount(0);
  await verifyRequiredBrewDate("変更を保存する", "edit");
  await audit("log-edit");
  await save({
    success: false,
    pending: () =>
      expect(
        page.getByRole("textbox", { name: "テイスティングノート", exact: true }),
      ).toBeDisabled(),
    preserve: async () => {
      await expect(page.getByRole("alert")).toContainText("入力内容は保持されています");
      await expect(bypass).not.toBeChecked();
      await expect(
        page.getByRole("textbox", { name: "テイスティングノート", exact: true }),
      ).toHaveValue("編集したノート");
    },
  });
  await save({ success: true, path: logPath });
  await expect(rinseDetail).toHaveText("なし");
  await expect(bypassDetail).toHaveText("なし");
  await expect(page.getByText("編集したノート")).toBeVisible();
  await expect(page.getByText(/仕上がり量/)).toHaveCount(0);
  await expect(
    page
      .getByRole("region", { name: "操作結果の通知" })
      .getByText("抽出記録を更新しました。", { exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: resolve(output, `brewlog-edit-success-notice-${width}.png`) });
  readMode("error");
  await page.goto(baseURL + `${logPath}/edit`);
  await expect(page.getByText("編集データの取得に失敗しました。")).toBeVisible();
  readMode("success");
  await page.getByRole("button", { name: "再試行", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "テイスティングノート", exact: true }),
  ).toHaveValue("編集したノート");
}
