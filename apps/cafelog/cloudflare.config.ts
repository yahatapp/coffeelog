import { bindings } from "cf/config";
import { createCloudflareConfig } from "@yahatapp/config/cloudflare";

export default createCloudflareConfig({
  name: "cafelog",
  env: (ctx) => ({
    CAFELOG_IMAGES: bindings.r2({
      name: ctx.isPreview ? "cafelog-images-preview" : "cafelog-images",
    }),
  }),
});
