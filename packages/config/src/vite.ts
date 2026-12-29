import path from "node:path";
import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export interface AppViteConfigOptions {
  appUrl: string;
  port: number;
}

export function createViteConfig({ appUrl, port }: AppViteConfigOptions) {
  const appDir = path.dirname(fileURLToPath(appUrl));

  return defineConfig(({ mode }) => {
    // 環境変数をロード (VITE_ プレフィックスの付いた変数を読み込む)
    const env = loadEnv(mode, appDir);

    // 環境変数 VITE_ALLOWED_HOSTS からカンマ区切りでホストリストを取得
    const envAllowedHosts = env.VITE_ALLOWED_HOSTS
      ? env.VITE_ALLOWED_HOSTS.split(",")
          .map((h) => h.trim())
          .filter(Boolean)
      : [];

    return {
      lint: {
        categories: {
          correctness: "error",
        },
        plugins: ["typescript", "unicorn", "oxc", "react"],
        rules: {
          "no-eval": "error",
          "no-new-func": "error",
          "react/jsx-no-script-url": "error",
          "react/no-danger": "error",
          "react/no-danger-with-children": "error",
          "react/react-in-jsx-scope": "off",
          "typescript/no-explicit-any": "error",
          "typescript/no-implied-eval": "error",
          "typescript/no-unsafe-argument": "error",
          "typescript/no-unsafe-assignment": "error",
          "typescript/no-unsafe-call": "error",
          "typescript/no-unsafe-member-access": "error",
          "typescript/no-unsafe-return": "error",
          "unicorn/no-abusive-eslint-disable": "error",
        },
        options: {
          typeAware: true,
          typeCheck: true,
        },
      },
      // Vitest runs in a regular Node environment. The Cloudflare plugin rejects
      // Vitest's Node externals, so only load it for development and builds.
      plugins: [react(), ...(mode === "test" ? [] : [cloudflare()])],
      test: {
        globals: true,
      },
      resolve: {
        alias: {
          "@": path.resolve(appDir, "./src"),
        },
      },
      server: {
        port,
        allowedHosts: ["localhost", ...envAllowedHosts],
      },
    };
  });
}
