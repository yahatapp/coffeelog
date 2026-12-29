export type Env = {
  Bindings: {
    DATABASE_URL: string;
    LINE_MINI_APP_CHANNEL_ID?: string;
    ALLOWED_LINE_USER_IDS?: string;
    PREVIEW_AUTH_BYPASS?: string;
    PREVIEW_USER_ID?: string;
    CAFELOG_IMAGES: R2Bucket;
  };
  Variables: {
    lineUserId: string;
  };
};
