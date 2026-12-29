import { Hono } from "hono";
import { describe, expect, it, vi } from "vitest";
import app from "./index";
import { authMiddleware } from "./middleware/auth";
import type { Env } from "./types";

const bindings = {
  DATABASE_URL: "postgres://guardrail.invalid/cafelog",
  LINE_MINI_APP_CHANNEL_ID: "guardrail-channel-id",
  ALLOWED_LINE_USER_IDS: "guardrail-user-id",
  CAFELOG_IMAGES: {} as R2Bucket,
} satisfies Env["Bindings"];

const createAuthTestApp = () =>
  new Hono<Env>()
    .use("/*", authMiddleware)
    .get("/ok", (c) => c.json({ lineUserId: c.get("lineUserId") }));

const concretePath = (path: string) =>
  path.replaceAll(/:[^/]+/g, "00000000-0000-4000-8000-000000000000");

describe("API authentication boundary", () => {
  const protectedRoutes = app.routes.filter((route) => route.method !== "ALL");

  it("registers business routes behind the global middleware", () => {
    expect(protectedRoutes.length).toBeGreaterThan(0);
  });

  for (const route of protectedRoutes) {
    it(`${route.method} ${route.path} rejects a missing ID token before accessing data`, async () => {
      const response = await app.request(
        concretePath(route.path),
        { method: route.method },
        bindings,
      );
      const body = await response.text();

      expect(response.status).toBe(401);
      expect(body).not.toContain(bindings.DATABASE_URL);
      expect(body).not.toContain(bindings.LINE_MINI_APP_CHANNEL_ID);
      expect(body).not.toContain(bindings.ALLOWED_LINE_USER_IDS);
    });
  }

  it("does not expose JWT parser details for an invalid token", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    try {
      const response = await app.request(
        "/api/logs",
        { headers: { Authorization: "Bearer invalid-token" } },
        bindings,
      );
      const body = await response.text();

      expect(response.status).toBe(401);
      expect(body).toBe("Unauthorized: Invalid ID Token");
    } finally {
      consoleError.mockRestore();
    }
  });

  it("ignores runtime preview bypass vars when build flag is not enabled", async () => {
    for (const extra of [
      bindings,
      { DATABASE_URL: bindings.DATABASE_URL, CAFELOG_IMAGES: bindings.CAFELOG_IMAGES },
    ] satisfies Env["Bindings"][]) {
      const response = await app.request(
        "/api/logs",
        {},
        {
          ...extra,
          PREVIEW_AUTH_BYPASS: "true",
          PREVIEW_USER_ID: "preview-user",
        },
      );
      expect(response.status).toBe(401);
    }
  });

  it("fails closed when preview bypass is enabled alongside LINE auth config", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubEnv("VITE_PREVIEW_AUTH_BYPASS", "true");
    try {
      for (const lineConfig of [
        { LINE_MINI_APP_CHANNEL_ID: "guardrail-channel-id" },
        { ALLOWED_LINE_USER_IDS: "guardrail-user-id" },
        {
          LINE_MINI_APP_CHANNEL_ID: "guardrail-channel-id",
          ALLOWED_LINE_USER_IDS: "guardrail-user-id",
        },
      ]) {
        const response = await createAuthTestApp().request(
          "/ok",
          {},
          {
            DATABASE_URL: bindings.DATABASE_URL,
            CAFELOG_IMAGES: bindings.CAFELOG_IMAGES,
            PREVIEW_AUTH_BYPASS: "true",
            PREVIEW_USER_ID: "preview-user",
            ...lineConfig,
          },
        );
        const body = await response.text();
        expect(response.status).toBe(500);
        expect(body).not.toContain("guardrail-channel-id");
        expect(body).not.toContain("guardrail-user-id");
      }
    } finally {
      vi.unstubAllEnvs();
      consoleError.mockRestore();
    }
  });

  it("fails closed when preview bypass is enabled without a valid PREVIEW_USER_ID", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubEnv("VITE_PREVIEW_AUTH_BYPASS", "true");
    try {
      for (const previewUserId of [undefined, "", "   "]) {
        const response = await createAuthTestApp().request(
          "/ok",
          {},
          {
            DATABASE_URL: bindings.DATABASE_URL,
            CAFELOG_IMAGES: bindings.CAFELOG_IMAGES,
            PREVIEW_AUTH_BYPASS: "true",
            PREVIEW_USER_ID: previewUserId,
          },
        );
        expect(response.status).toBe(500);
      }
    } finally {
      vi.unstubAllEnvs();
      consoleError.mockRestore();
    }
  });

  it("sets lineUserId when all preview bypass guards are satisfied", async () => {
    vi.stubEnv("VITE_PREVIEW_AUTH_BYPASS", "true");
    try {
      const response = await createAuthTestApp().request(
        "/ok",
        {},
        {
          DATABASE_URL: bindings.DATABASE_URL,
          CAFELOG_IMAGES: bindings.CAFELOG_IMAGES,
          PREVIEW_AUTH_BYPASS: "true",
          PREVIEW_USER_ID: "preview-user",
        },
      );
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ lineUserId: "preview-user" });
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
