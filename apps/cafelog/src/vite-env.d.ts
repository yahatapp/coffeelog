/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ALLOWED_HOSTS?: string;
  readonly VITE_LINE_MINI_APP_LIFF_ID?: string;
  readonly VITE_PREVIEW_AUTH_BYPASS?: string;
  readonly VITE_GA4_MEASUREMENT_ID?: string;
  readonly VITE_CLARITY_PROJECT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
