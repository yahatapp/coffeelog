import { bindings, defineConfig } from "cf/config";
import type { ConfigContext, WorkerConfig } from "cf/config";

export type WorkerEnv = NonNullable<WorkerConfig["env"]>;

export interface AppCloudflareConfigOptions {
  name: string;
  env?: (ctx: ConfigContext) => WorkerEnv | undefined;
}

export function createCloudflareConfig({ name, env }: AppCloudflareConfigOptions) {
  return defineConfig((ctx) => {
    const baseWorker = {
      name,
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

    const appEnv = env?.(ctx);
    const mergedEnv: WorkerEnv | undefined = ctx.isPreview
      ? {
          PREVIEW_AUTH_BYPASS: bindings.text("true"),
          PREVIEW_USER_ID: bindings.text("preview-user"),
          ...appEnv,
        }
      : appEnv;

    if (mergedEnv) {
      return {
        worker: {
          ...baseWorker,
          env: mergedEnv,
        },
      };
    }

    return { worker: baseWorker };
  });
}
