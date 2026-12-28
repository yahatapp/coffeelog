import { bindings, defineConfig } from "cf/config";

export default defineConfig((ctx) => {
  const worker = {
    name: "brewlog",
    compatibilityDate: "2025-05-15",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "src/api/index.ts",
    workersDev: false,
    previewUrls: false,
    observability: {
      enabled: true,
    },
    assets: {
      notFoundHandling: "single-page-application" as const,
    },
  };

  if (ctx.isPreview) {
    return {
      worker: {
        ...worker,
        env: {
          PREVIEW_AUTH_BYPASS: bindings.text("true"),
          PREVIEW_USER_ID: bindings.text("preview-user"),
        },
      },
    };
  }

  return { worker };
});
