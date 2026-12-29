import { createViteConfig } from "@yahatapp/config/vite";

export default createViteConfig({
  appUrl: import.meta.url,
  port: 5173,
});
