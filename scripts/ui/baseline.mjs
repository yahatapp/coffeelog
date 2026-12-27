import { verifyReviewNavigation, addReviewLogFixtures } from "./review-regressions.mjs";
import { startUIServer } from "./server.mjs";
import { verifyNotices } from "./notices.mjs";
import { verifyCafePages } from "./cafe-pages.mjs";
import { createCafeFixtures, cafeIds, cafePhoto } from "./cafe-fixtures.mjs";
import { verifyCafeForms, verifyCafeControlHeights } from "./cafe-forms.mjs";
import { verifyBrewPages } from "./brew-pages.mjs";
import { verifyBrewForms } from "./brew-forms.mjs";
import { createBrewFixtures, brewIds } from "./brew-fixtures.mjs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { realpathSync } from "node:fs";
import { mkdir, writeFile, readFile } from "node:fs/promises";
const repo = process.cwd();
const require = createRequire(resolve(repo, "apps/brewlog/package.json"));
const { chromium, webkit, expect } = require("@playwright/test");
const baseline = realpathSync(process.env.UI_SOURCE || repo);
const output = process.env.UI_OUTPUT
  ? resolve(process.env.UI_OUTPUT)
  : resolve(repo, "docs/design-system/evidence", process.env.UI_PHASE || "verification");
const portBase = Number(process.env.UI_PORT_BASE || 5371);
await mkdir(output, { recursive: true });
const browserName = process.env.UI_BROWSER || "chromium";
const browserType = { chromium, webkit }[browserName];
if (!browserType) throw new Error(`Unsupported UI_BROWSER: ${browserName}`);
const browser = await browserType.launch({ headless: true });
const results = [];
try {
  for (const [index, app] of ["brewlog", "cafelog"].entries()) {
    if (process.env.UI_APP && process.env.UI_APP !== app) continue;
    const server = await startUIServer({ app, port: portBase + index, source: baseline });
    try {
      for (const width of process.env.UI_WIDTH ? [Number(process.env.UI_WIDTH)] : [320, 390]) {
        const context = await browser.newContext({
          viewport: { width, height: 844 },
          reducedMotion: "reduce",
          locale: "ja-JP",
          timezoneId: "Asia/Tokyo",
        });
        const traceEnabled = process.env.UI_TRACE === "1";
        if (traceEnabled) {
          await context.tracing.start({ screenshots: true, snapshots: true, sources: true });
        }
        const page = await context.newPage();
        const errors = [];
        let pendingReads = [];
        const releasePendingReads = () => {
          const pending = pendingReads;
          pendingReads = [];
          for (const resolve of pending) resolve();
        };
        try {
          await page.clock.setFixedTime(new Date("2026-10-31T03:00:00Z"));
          if (process.env.UI_SHELL === "1") {
            const cdp = await context.newCDPSession(page);
            await cdp.send("Emulation.setSafeAreaInsetsOverride", {
              insets: { top: 30, bottom: 34, left: 0, right: 0 },
            });
          }
          page.setDefaultTimeout(10000);
          let brewFixtures = createBrewFixtures();
          let cafeFixtures = createCafeFixtures(),
            releaseUpload = null;
          let fixturePhase = "base";
          let saveMode = "success",
            saveCount = 0,
            releaseSave = null,
            readMode = "success";
          const setReadMode = (value) => {
            readMode = value;
            if (value !== "loading") releasePendingReads();
          };
          page.on("pageerror", (error) => {
            errors.push(error.message);
            console.log("browser error", error.message);
          });
          await page.route("https://**/*", async (route) => {
            const url = new URL(route.request().url());
            if (url.hostname === "flagcdn.com" || url.href === "https://example.com/avatar.svg")
              await route.fulfill({
                contentType: "image/svg+xml",
                body: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="18" viewBox="0 0 24 18"><path fill="#527a37" d="M0 0h24v6H0z"/><path fill="#e9d892" d="M0 6h24v6H0z"/><path fill="#994b38" d="M0 12h24v6H0z"/></svg>',
              });
            else await route.abort();
          });
          await page.route("**/api/**", async (route) => {
            const path = new URL(route.request().url()).pathname;
            const scenario = process.env.UI_SCENARIO;
            if (
              process.env.UI_BREW_PAGES === "1" &&
              app === "brewlog" &&
              fixturePhase === "data" &&
              route.request().method() === "GET" &&
              path !== "/api/auth/init"
            ) {
              if (readMode === "loading") {
                await new Promise((resolve) => pendingReads.push(resolve));
                await route.abort().catch(() => {});
                return;
              }
              if (readMode === "all-error") {
                await route.fulfill({
                  status: 500,
                  contentType: "application/json",
                  body: JSON.stringify({ error: "fixture" }),
                });
                return;
              }
              if (
                readMode === "empty" &&
                [
                  "/api/beans",
                  "/api/logs",
                  "/api/stores",
                  "/api/drippers",
                  "/api/grinders",
                ].includes(path)
              ) {
                await route.fulfill({ contentType: "application/json", body: "[]" });
                return;
              }
            }

            if (
              path === "/api/auth/init" &&
              new URL(page.url()).searchParams.get("uiAuth") === "expired"
            ) {
              await route.fulfill({
                status: 401,
                contentType: "application/json",
                body: JSON.stringify({ error: "expired" }),
              });
              return;
            }

            if (path !== "/api/auth/init" && scenario === "loading") {
              await new Promise(() => {});
              return;
            }
            if (
              path !== "/api/auth/init" &&
              (scenario === "error" ||
                (scenario === "save-error" && route.request().method() !== "GET"))
            ) {
              await route.fulfill({
                status: 500,
                contentType: "application/json",
                body: JSON.stringify({ error: "検証用の通信エラー" }),
              });
              return;
            }
            if (process.env.UI_CAFE_FORMS === "1" && app === "cafelog" && fixturePhase === "data") {
              const method = route.request().method();
              if (path !== "/api/auth/init" && method === "GET") {
                if (readMode === "loading") {
                  await new Promise((resolve) => pendingReads.push(resolve));
                  await route.abort().catch(() => {});
                  return;
                }
                if (
                  readMode === "all-error" ||
                  (readMode === "images-error" && path.includes("/images"))
                ) {
                  await route.fulfill({
                    status: 500,
                    contentType: "application/json",
                    body: JSON.stringify({ error: "fixture" }),
                  });
                  return;
                }
                if (readMode === "empty" && ["/api/logs", "/api/stores"].includes(path)) {
                  await route.fulfill({ contentType: "application/json", body: "[]" });
                  return;
                }
              }
              const imagePost = method === "POST" && path.endsWith("/images");
              const payload =
                method === "GET" || method === "DELETE" || imagePost
                  ? {}
                  : route.request().postDataJSON();
              if (method !== "GET" && path.startsWith("/api/logs")) {
                saveCount++;
                if (
                  (saveMode === "hold" && !imagePost) ||
                  (saveMode === "upload-hold" && imagePost)
                ) {
                  await new Promise((resolve) => {
                    const release = async (status) => {
                      const response =
                        status === 200
                          ? cafeFixtures.respond(path, method, payload)
                          : { error: "fixture" };
                      await route.fulfill({
                        status,
                        contentType: "application/json",
                        body: JSON.stringify(response),
                      });
                      resolve();
                    };
                    if (imagePost) releaseUpload = release;
                    else releaseSave = release;
                  });
                  return;
                }
                if (imagePost && saveMode === "upload-error") {
                  await route.fulfill({ status: 400, body: "Invalid image" });
                  return;
                }
              }
              const response = cafeFixtures.respond(path, method, payload);
              if (response !== undefined) {
                await route.fulfill({
                  status: 200,
                  contentType: Buffer.isBuffer(response) ? "image/png" : "application/json",
                  body: Buffer.isBuffer(response) ? response : JSON.stringify(response),
                });
                return;
              }
            }
            if (process.env.UI_BREW_FORMS === "1" && app === "brewlog" && fixturePhase === "data") {
              if (
                readMode === "error" &&
                route.request().method() === "GET" &&
                path.startsWith("/api/logs/")
              ) {
                await route.fulfill({
                  status: 500,
                  contentType: "application/json",
                  body: JSON.stringify({ error: "fixture" }),
                });
                return;
              }
              const method = route.request().method();
              const payload = method === "GET" ? {} : route.request().postDataJSON();
              if (method !== "GET" && /^\/api\/(beans|logs)/.test(path)) {
                saveCount++;
                if (saveMode === "hold") {
                  await new Promise((resolve) => {
                    releaseSave = async (status) => {
                      await route.fulfill({
                        status,
                        contentType: "application/json",
                        body: JSON.stringify(
                          status === 200
                            ? brewFixtures.respond(path, method, payload)
                            : { error: "検証用の保存失敗" },
                        ),
                      });
                      resolve();
                    };
                  });
                  return;
                }
              }
              const response = brewFixtures.respond(path, method, payload);
              if (response !== undefined) {
                await route.fulfill({
                  status: 200,
                  contentType: "application/json",
                  body: JSON.stringify(response),
                });
                return;
              }
            }
            let data = [];
            if (process.env.UI_COMPOSITES === "1" && path === "/api/stores")
              data = [
                { id: "fixture-store", name: "東京の店舗", prefecture: "東京都", links: [] },
                { id: "fixture-osaka", name: "大阪の店舗", prefecture: "大阪府", links: [] },
              ];
            if (path === "/api/stores/fixture-store")
              data = {
                store: {
                  id: "fixture-store",
                  name: "確認用の店舗",
                  prefecture: "東京都",
                  links: [],
                },
                cafeRecords: [
                  {
                    id: "fixture-log",
                    visitDate: "2026-10-31",
                    flavorNotes: [],
                    rating: 4,
                    note: "確認用の記録",
                  },
                ],
                brewRecords: [],
              };
            if (path === "/api/auth/init")
              data = {
                profile: { lineUserId: "fixture-user", displayName: "確認用ユーザー" },
                household: { id: "fixture-household", name: "確認用" },
              };
            await route.fulfill({
              status: 200,
              contentType: "application/json",
              body: JSON.stringify(data),
            });
          });
          if (process.env.UI_INJECT_FAILURE === "1") {
            await page.goto(`http://127.0.0.1:${portBase + index}/`);
            throw new Error("Injected UI verification failure");
          }
          if (process.env.UI_FOCUSED !== "1") {
            for (const [name, path] of [
              ["home", "/"],
              ["form", app === "brewlog" ? "/beans/new" : "/logs/new"],
              ["stores", "/stores"],
              ["settings", "/settings"],
              ["modal", "/stores/fixture-store"],
            ]) {
              await page.goto(`http://127.0.0.1:${portBase + index}${path}`);
              if (name === "form") {
                await page.locator("form").waitFor();
                await expect(page.getByRole("navigation")).toHaveCount(0);
              } else {
                await page.getByRole("navigation").waitFor();
              }
              await expect(page.locator("html")).toHaveCSS(
                "background-color",
                "rgb(245, 245, 245)",
              );
              await expect(page.locator('[data-clarity-mask="True"]')).toHaveCSS(
                "background-color",
                "rgb(245, 245, 245)",
              );
              console.log(app, width, page.url());
              if (process.env.UI_SHELL === "1") {
                if (name !== "form") {
                  const nav = page.getByRole("navigation");
                  if (
                    Math.abs(
                      (await nav.evaluate((el) => el.getBoundingClientRect().height)) - 106,
                    ) > 1
                  )
                    throw new Error("Safe-area not included in navigation height");
                  await expect(nav.locator('a[aria-current="page"]')).toHaveCount(1);
                  for (const link of await nav.getByRole("link").all()) {
                    const box = await link.boundingBox();
                    if (!box || box.height < 48 || box.width < 48)
                      throw new Error("Navigation target too small");
                  }
                }
                if ((await page.locator('[data-clarity-mask="True"]').count()) !== 1)
                  throw new Error("Analytics mask missing");
              }

              if (name === "form" && app === "cafelog") await verifyCafeControlHeights(page);
              if (name === "form")
                await page
                  .locator(
                    "input:not([type=radio]):not([type=checkbox]):not([type=file]):not([type=date]):not([type=number])",
                  )
                  .first()
                  .fill("確認用の長い日本語の入力");
              if (name === "stores" && process.env.UI_COMPOSITES === "1") {
                await page.getByRole("button", { name: "都道府県順", exact: true }).click();
                await page.getByRole("button", { name: "店舗を検索", exact: true }).click();
                const search = page.getByRole("searchbox");
                await search.fill("東京都");
                await expect(page.getByRole("button", { name: /東京の店舗/ })).toBeVisible();
                await expect(page.getByRole("button", { name: /大阪の店舗/ })).toHaveCount(0);
                await search.fill("存在しない店舗");
                await expect(page.getByText("店舗が見つかりません。")).toBeVisible();
                await page.getByRole("button", { name: "検索を閉じる", exact: true }).click();
                await expect(page.getByRole("button", { name: /大阪の店舗/ })).toBeVisible();
              }
              if (name === "modal") {
                await page.getByRole("button", { name: /2026/ }).click();
                await page.getByRole("dialog").waitFor();
                if (process.env.UI_COMPOSITES === "1") {
                  const dialog = page.getByRole("dialog");
                  if (
                    (await dialog.evaluate((el) => parseFloat(getComputedStyle(el).paddingTop))) <
                    16
                  )
                    throw new Error("Reset overrode dialog padding");
                  await expect
                    .poll(() => dialog.evaluate((el) => el.contains(document.activeElement)))
                    .toBe(true);
                  for (let i = 0; i < 4; i++) {
                    await page.keyboard.press("Tab");
                    await expect
                      .poll(() => dialog.evaluate((el) => el.contains(document.activeElement)), {
                        timeout: 1500,
                      })
                      .toBe(true);
                  }
                  const { default: AxeBuilder } = await import("@axe-core/playwright");
                  const audit = await new AxeBuilder({ page })
                    .include('[role="dialog"]')
                    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
                    .analyze();
                  if (audit.violations.length)
                    throw new Error(
                      JSON.stringify(
                        audit.violations.map((v) => ({
                          id: v.id,
                          nodes: v.nodes.map((n) => n.target),
                        })),
                      ),
                    );
                }
              }
              if (name === "form" && process.env.UI_SHELL === "1") {
                await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
                const save = page.getByRole("button", { name: /保存/ }).last();
                await expect(page.getByRole("navigation")).toHaveCount(0);
                const saveBox = await save.boundingBox();
                if (!saveBox || saveBox.y + saveBox.height > page.viewportSize().height)
                  throw new Error("Save action obscured by viewport");
              }
              await page.waitForLoadState("networkidle");
              await page.evaluate(() => document.fonts.ready);
              await page.screenshot({
                path: resolve(output, `${app}-${name}-${width}.png`),
                fullPage: true,
                animations: "allow",
                timeout: 10000,
              });
              results.push({
                app,
                width,
                path,
                tokens: await page.evaluate(() => ({
                  theme: document.documentElement.dataset.appTheme,
                  primary: getComputedStyle(document.documentElement)
                    .getPropertyValue("--cl-color-action-primary")
                    .trim(),
                })),
                errors: [...errors],
                inputs: await page.locator("input").count(),
              });
              if (name === "modal" && process.env.UI_COMPOSITES === "1") {
                await page.keyboard.press("Escape");
                await expect(page.getByRole("dialog")).toHaveCount(0);
                await expect(page.getByRole("button", { name: /2026/ })).toBeFocused();
              }
            }
            await page.goto(`http://127.0.0.1:${portBase + index}/`);
            await page.getByRole("navigation").waitFor();
            console.log(app, width, page.url());
            await verifyNotices(page, { app, width, output });
            results.push({
              app,
              width,
              path: "notification",
              closed: true,
              tokens: await page.locator("body").evaluate((el) => ({
                primary: getComputedStyle(el).getPropertyValue("--cl-color-action-primary").trim(),
              })),
              errors: [...errors],
            });
          }

          if (process.env.UI_SHELL === "1") {
            if (page.url() === "about:blank")
              await page.goto(`http://127.0.0.1:${portBase + index}/`);
            for (const [label, value] of [
              ["許可する", "enabled"],
              ["許可しない", "disabled"],
            ]) {
              await page.evaluate(
                (app) => localStorage.removeItem(`coffeelog.analytics.${app}.v1`),
                app,
              );
              await page.goto(`http://127.0.0.1:${portBase + index}/`);
              await expect(
                page.getByRole("complementary", { name: "利用状況の計測について" }),
              ).toBeVisible();
              const before = await page.evaluate(() => performance.timeOrigin);
              const nav = page.getByRole("navigation");
              await nav.getByRole("link", { name: "記録", exact: true }).click();
              await page
                .getByRole("main")
                .getByRole("link", {
                  name: app === "brewlog" ? "抽出を記録する" : "記録を追加",
                  exact: true,
                })
                .click();
              const input = page.getByRole(app === "brewlog" ? "textbox" : "combobox", {
                name: app === "brewlog" ? "抽出コメント" : "店舗名",
                exact: true,
              });
              await input.fill("同意選択時の入力");
              await page.getByRole("button", { name: label, exact: true }).click();
              await expect(input).toHaveValue("同意選択時の入力");
              expect(await page.evaluate(() => performance.timeOrigin)).toBe(before);
              await expect(
                page.getByRole("complementary", { name: "利用状況の計測について" }),
              ).toHaveCount(0);
              const views = await page.evaluate(
                () =>
                  (globalThis.dataLayer ?? []).filter((command) => command[1] === "page_view")
                    .length,
              );
              expect(views).toBe(value === "enabled" ? 1 : 0);
              await input.fill("");
              await expect(page.getByRole("navigation")).toHaveCount(0);
              if (
                (await page.evaluate(
                  (app) => localStorage.getItem(`coffeelog.analytics.${app}.v1`),
                  app,
                )) !== value
              )
                throw new Error("Consent not stored");
            }
            await page.goto(`http://127.0.0.1:${portBase + index}/?uiAuth=loading`);
            await expect(page.getByRole("status")).toContainText("読み込み中");
            await page.screenshot({ path: resolve(output, `${app}-auth-loading-${width}.png`) });
            await page.goto(`http://127.0.0.1:${portBase + index}/?uiAuth=error`);
            await expect(page.getByText("検証用の認証エラー")).toBeVisible();
            await page.screenshot({ path: resolve(output, `${app}-auth-error-${width}.png`) });
            await page.goto(`http://127.0.0.1:${portBase + index}/?uiAuth=expired`);
            await page.getByRole("button", { name: "LINEで再ログイン" }).click();
            if ((await page.evaluate(() => globalThis.__uiLoginCount)) !== 1)
              throw new Error("Relogin not called");
            results.push({
              app,
              width,
              path: "shell",
              consent: true,
              auth: true,
              navigation: true,
              errors: [...errors],
            });
          }
          fixturePhase = "data";
          if (
            process.env.UI_BREW_FORMS === "1" &&
            (process.env.UI_BREW_PAGES !== "1" || process.env.UI_ALL === "1") &&
            app === "brewlog"
          ) {
            await verifyBrewForms(page, {
              baseURL: `http://127.0.0.1:${portBase + index}`,
              output,
              width,
              ids: brewIds,
              hold: () => {
                saveMode = "hold";
                releaseSave = null;
              },
              count: () => saveCount,
              release: async (status) => {
                if (!releaseSave) throw new Error("No pending save");
                await releaseSave(status);
              },
              readMode: setReadMode,
            });
            results.push({ app, width, path: "brew-forms", verified: true, errors: [...errors] });
          }

          if (process.env.UI_BREW_PAGES === "1" && app === "brewlog") {
            const routes = await verifyBrewPages(page, {
              baseURL: `http://127.0.0.1:${portBase + index}`,
              output,
              width,
              ids: brewIds,
              reset: () => {
                brewFixtures = createBrewFixtures();
                saveMode = "success";
                setReadMode("success");
                return brewFixtures;
              },
              readMode: setReadMode,
            });
            results.push({ app, width, path: "brew-pages", routes, errors: [...errors] });
          }
          if (
            process.env.UI_CAFE_FORMS === "1" &&
            (process.env.UI_CAFE_PAGES !== "1" || process.env.UI_ALL === "1") &&
            app === "cafelog"
          ) {
            const routes = await verifyCafeForms(page, {
              baseURL: `http://127.0.0.1:${portBase + index}`,
              output,
              width,
              ids: cafeIds,
              photo: cafePhoto,
              reset: () => {
                cafeFixtures = createCafeFixtures();
                setReadMode("success");
                saveMode = "success";
                return cafeFixtures;
              },
              hold: () => {
                saveMode = "hold";
                releaseSave = null;
              },
              mode: (value) => {
                saveMode = value;
              },
              readMode: setReadMode,
              count: () => saveCount,
              release: async (status) => {
                if (!releaseSave) throw new Error("No pending save");
                saveMode = "success";
                await releaseSave(status);
              },
              releaseUpload: async (status) => {
                if (!releaseUpload) throw new Error("No pending upload");
                saveMode = "success";
                await releaseUpload(status);
              },
            });
            results.push({ app, width, path: "cafe-forms", routes, errors: [...errors] });
          }
          if (process.env.UI_CAFE_PAGES === "1" && app === "cafelog") {
            const routes = await verifyCafePages(page, {
              baseURL: `http://127.0.0.1:${portBase + index}`,
              output,
              width,
              ids: cafeIds,
              reset: () => {
                cafeFixtures = createCafeFixtures();
                setReadMode("success");
                saveMode = "success";
                return cafeFixtures;
              },
              readMode: setReadMode,
              hold: () => {
                saveMode = "hold";
                releaseSave = null;
              },
              count: () => saveCount,
              release: async (status) => {
                await expect.poll(() => Boolean(releaseSave)).toBe(true);
                saveMode = "success";
                await releaseSave(status);
              },
            });
            results.push({ app, width, path: "cafe-pages", routes, errors: [...errors] });
          }
          if (process.env.UI_ALL === "1") {
            brewFixtures = createBrewFixtures();
            cafeFixtures = createCafeFixtures();
            setReadMode("success");
            saveMode = "success";
            const data = app === "brewlog" ? brewFixtures : cafeFixtures;
            addReviewLogFixtures(app, data);
            await verifyReviewNavigation(page, {
              app,
              width,
              output,
              data,
              baseURL: `http://127.0.0.1:${portBase + index}`,
            });
            results.push({ app, width, path: "review-navigation", errors: [...errors] });
          }
          if (process.env.UI_CATALOG === "1") {
            await page.goto(`http://127.0.0.1:${portBase + index}/__catalog`);
            await page.getByRole("heading", { name: "UI部品の確認" }).waitFor();
            await page.waitForLoadState("networkidle");
            await expect(page.getByText("ヘッダーなしの本文").locator("..")).toHaveCSS(
              "padding-top",
              "16px",
            );
            await expect(page.getByLabel("名前", { exact: true }).locator("..")).toHaveCSS(
              "padding-top",
              "0px",
            );
            const inputHeight = await page
              .locator("#catalog-input")
              .evaluate((el) => el.getBoundingClientRect().height);
            const [outline, outlineVariant, error, focusColor] = await page.evaluate(() => {
              const theme = getComputedStyle(document.documentElement);
              const swatch = document.createElement("span");
              return ["outline", "outline-variant", "error", "focus"].map((role) => {
                swatch.style.color = theme.getPropertyValue(`--cl-color-${role}`);
                return swatch.style.color;
              });
            });
            await expect(page.locator("#catalog-input")).toHaveCSS("border-top-color", outline);
            await expect(page.locator("#catalog-select")).toHaveCSS("border-top-color", outline);
            await expect(page.locator("#catalog-note")).toHaveCSS("border-top-color", outline);
            await expect(page.locator("#catalog-invalid")).toHaveCSS("border-top-color", error);
            for (const selector of ["#catalog-input", "#catalog-select", "#catalog-note"]) {
              const control = page.locator(selector);
              await control.focus();
              await expect(control).toHaveCSS("outline-style", "solid");
              await expect(control).toHaveCSS("outline-width", "2px");
              await expect(control).toHaveCSS("outline-offset", "-2px");
              await expect(control).toHaveCSS("outline-color", focusColor);
            }
            const invalidControl = page.locator("#catalog-invalid");
            await invalidControl.focus();
            await expect(invalidControl).toHaveCSS("outline-style", "solid");
            await expect(invalidControl).toHaveCSS("outline-width", "2px");
            await expect(invalidControl).toHaveCSS("outline-offset", "-2px");
            await expect(invalidControl).toHaveCSS("outline-color", error);
            const outlinedButton = page.getByRole("button", {
              name: "outline-variant",
              exact: true,
            });
            await expect(outlinedButton).toHaveCSS("border-top-color", outlineVariant);
            const outlinedCard = page.getByText("ヘッダーなしの本文").locator("../..");
            await expect(outlinedCard).toHaveCSS("border-top-color", outlineVariant);
            await expect(outlinedCard).toHaveCSS("box-shadow", "none");
            const checkbox = page.locator("#catalog-check");
            await expect(checkbox.locator("+ span")).toHaveCSS("border-top-color", outline);
            const targetBox = await checkbox.boundingBox();
            expect(targetBox.width).toBeGreaterThanOrEqual(48);
            expect(targetBox.height).toBeGreaterThanOrEqual(48);
            const indicatorBox = await checkbox.locator("+ span").boundingBox();
            expect(indicatorBox.width).toBeLessThan(targetBox.width);
            await checkbox.click({ position: { x: 2, y: 2 } });
            await expect(checkbox).toBeChecked();
            await checkbox.focus();
            await page.keyboard.press("Space");
            await expect(checkbox).not.toBeChecked();
            await expect(checkbox.locator("..")).toHaveCSS("outline-style", "solid");
            await expect(page.locator("#catalog-disabled-check")).toBeDisabled();
            const toggle = page.getByRole("switch", { name: "オフ", exact: true });
            const toggleTarget = await toggle.boundingBox();
            expect(toggleTarget.width).toBeGreaterThanOrEqual(48);
            expect(toggleTarget.height).toBeGreaterThanOrEqual(48);
            await expect(toggle.locator("+ span")).toHaveCSS("border-top-color", outline);
            await expect(toggle).not.toBeChecked();
            await page.locator('label[for="catalog-switch-off"]').click();
            await expect(toggle).toBeChecked();
            await toggle.press("Space");
            await expect(toggle).not.toBeChecked();
            await expect(toggle.locator("..")).toHaveCSS("outline-style", "solid");
            await expect(page.getByRole("switch", { name: "オン", exact: true })).toBeChecked();
            await expect(page.getByRole("switch", { name: "無効", exact: true })).toBeDisabled();
            for (const select of await page.locator("select").all()) {
              expect(await select.evaluate((el) => el.getBoundingClientRect().height)).toBe(
                inputHeight,
              );
            }
            const { default: AxeBuilder } = await import("@axe-core/playwright");
            const audit = await new AxeBuilder({ page })
              .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
              .analyze();
            await writeFile(
              resolve(output, `${app}-catalog-${width}-axe.json`),
              JSON.stringify(audit.violations, null, 2),
            );
            if (audit.violations.length) throw new Error(JSON.stringify(audit.violations));
            if (process.env.UI_COMPOSITES === "1") {
              if (audit.violations.length)
                throw new Error(
                  JSON.stringify(
                    audit.violations.map((v) => ({
                      id: v.id,
                      nodes: v.nodes.map((n) => n.target),
                    })),
                  ),
                );
              const status = page.getByRole("status");
              await expect(status).toContainText("読み込み中");
              await page.getByRole("button", { name: /ホット/ }).click();
              await expect(page.getByRole("button", { name: /ホット/ })).toHaveAttribute(
                "aria-pressed",
                "true",
              );
              await page.getByRole("button", { name: "評価で降順に並べ替え", exact: true }).click();
              await expect(
                page.getByRole("button", { name: "評価で昇順に並べ替え", exact: true }),
              ).toHaveAttribute("aria-pressed", "true");

              if (
                (await status
                  .locator("span[aria-hidden]")
                  .evaluate((el) => getComputedStyle(el).animationName)) !== "none"
              )
                throw new Error("Reduced motion not applied");
            }
            const basic = await new AxeBuilder({ page })
              .include('section[aria-label="基本部品"]')
              .include('section[aria-label="入力部品"]')
              .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
              .analyze();
            if (basic.violations.length)
              throw new Error(
                JSON.stringify(
                  basic.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
                ),
              );
            if (!(await page.getByRole("button", { name: "保存中", exact: true }).isDisabled()))
              throw new Error("Loading button enabled");
            const link = page.getByRole("link", { name: "保存中のリンク" });
            await link.focus();
            await page.keyboard.press("Enter");
            if (new URL(page.url()).hash) throw new Error("Disabled link navigated");
            const field = page.getByRole("textbox", { name: "店名" });
            if (
              (await field.getAttribute("aria-invalid")) !== "true" ||
              !(await field.getAttribute("aria-describedby"))
            )
              throw new Error("Field association missing");
            await page
              .getByRole("radiogroup", { name: "提供温度", exact: true })
              .locator("label")
              .filter({ hasText: "アイス" })
              .click();
            if (
              !(await page
                .getByRole("radiogroup", { name: "提供温度", exact: true })
                .getByRole("radio", { name: "アイス", exact: true })
                .isChecked())
            )
              throw new Error("Segment pointer selection failed");
            await page
              .getByRole("radiogroup", { name: "提供温度", exact: true })
              .getByRole("radio", { name: "ホット", exact: true })
              .focus();
            await page.keyboard.press("Space");
            if (
              !(await page
                .getByRole("radiogroup", { name: "提供温度", exact: true })
                .getByRole("radio", { name: "ホット", exact: true })
                .isChecked())
            )
              throw new Error("Segment keyboard selection failed");
            for (const size of ["xs", "sm", "md", "lg", "icon", "icon-lg"]) {
              const box = await page
                .getByRole("button", { name: `サイズ ${size}`, exact: true })
                .boundingBox();
              if (!box || box.height < 48) throw new Error(`Insufficient target size: ${size}`);
            }
            const outlineChip = page.getByRole("button", { name: "枠線のチップ", exact: true });
            const chipFace = outlineChip.locator(":scope > span");
            const chipTarget = await outlineChip.boundingBox();
            expect(chipTarget.width).toBeGreaterThanOrEqual(48);
            expect(chipTarget.height).toBeGreaterThanOrEqual(48);
            expect((await chipFace.boundingBox()).height).toBeLessThan(chipTarget.height);
            await expect(chipFace).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
            await expect(chipFace).toHaveCSS("border-top-style", "solid");
            await expect(chipFace).toHaveCSS("border-top-color", outlineVariant);
            await expect(chipFace).toHaveCSS("font-size", "12px");
            await expect(
              page
                .getByRole("button", { name: "背景ありのチップ", exact: true })
                .locator(":scope > span"),
            ).toHaveCSS("font-size", "12px");
            await outlineChip.focus();
            await expect(outlineChip).toHaveCSS("outline-style", "solid");
            await expect(
              page.getByRole("button", { name: "利用不可のチップ", exact: true }),
            ).toBeDisabled();
            const primary = page.getByRole("button", { name: "primary", exact: true });
            const expectedPrimaryHover = await primary.evaluate((button) => {
              const swatch = document.createElement("span");
              // The reduced-motion stylesheet still allows a 0.01ms transition.
              swatch.style.transitionProperty = "none";
              swatch.style.backgroundColor =
                "color-mix(in srgb, var(--cl-color-on-action-primary) var(--cl-state-hover-percent), var(--cl-color-action-primary))";
              button.after(swatch);
              const color = getComputedStyle(swatch).backgroundColor;
              swatch.remove();
              return color;
            });
            await primary.hover();
            await expect
              .poll(() => primary.evaluate((el) => getComputedStyle(el).backgroundColor), {
                timeout: 3000,
              })
              .toBe(expectedPrimaryHover);
            await expect(primary).not.toHaveCSS("box-shadow", "none");
            await primary.focus();
            await expect(primary).toHaveCSS("outline-style", "solid");
            await expect(primary).toHaveCSS("outline-width", "2px");
            await expect(primary).toHaveCSS("outline-color", focusColor);

            await page.screenshot({
              path: resolve(output, `${app}-catalog-${width}.png`),
              fullPage: true,
              animations: "allow",
            });
            results.push({ app, width, path: "catalog", verified: true, errors: [...errors] });
          }
          if (errors.length) throw new Error("Unhandled browser errors: " + errors.join("; "));
          if (traceEnabled) {
            await context.tracing.stop();
          }
        } catch (error) {
          await writeFile(
            resolve(output, `${app}-${width}-failure.json`),
            JSON.stringify(
              { app, width, url: page.url(), message: String(error), browserErrors: errors },
              null,
              2,
            ),
          );
          await page
            .screenshot({ path: resolve(output, `${app}-${width}-failure.png`), timeout: 5000 })
            .catch(() => {});
          if (traceEnabled) {
            await context.tracing.stop({ path: resolve(output, `${app}-${width}-trace.zip`) });
          }
          throw error;
        } finally {
          releasePendingReads();
          await context.close();
        }
      }
    } finally {
      await server.close();
    }
  }
} finally {
  await browser.close();
  await writeFile(resolve(output, "results.json"), JSON.stringify(results, null, 2) + "\n");
  await writeFile(
    resolve(output, "environment.json"),
    JSON.stringify(
      {
        platform: process.platform,
        node: process.version,
        browserName,
        browser: browser.version(),
        locale: "ja-JP",
        timezone: "Asia/Tokyo",
        viewports: process.env.UI_WIDTH ? [Number(process.env.UI_WIDTH)] : [320, 390],
      },
      null,
      2,
    ),
  );
}
await writeFile(resolve(output, "results.json"), JSON.stringify(results, null, 2) + "\n");
if (results.some((r) => r.errors.length)) throw new Error("Browser errors: inspect results.json");
console.log(`Captured ${results.length} verification cases.`);
