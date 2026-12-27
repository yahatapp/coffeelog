import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const databaseUrl = process.env.PREVIEW_DATABASE_URL;
const previewUserId = (process.env.PREVIEW_USER_ID ?? "preview-user").trim();
if (!databaseUrl) {
  console.error("Set PREVIEW_DATABASE_URL.");
  process.exit(1);
}
if (!previewUserId || previewUserId === "preview-partner" || previewUserId === "preview-other") {
  console.error("Use a non-empty PREVIEW_USER_ID other than preview-partner or preview-other.");
  process.exit(1);
}

const fixtureSql = await readFile(
  new URL("../packages/database/db/preview-seed/data.sql", import.meta.url),
  "utf8",
);
const requireFromBrewlog = createRequire(new URL("../apps/brewlog/package.json", import.meta.url));
const { default: postgres } = await import(requireFromBrewlog.resolve("postgres"));

let client;
try {
  client = postgres(databaseUrl, { connect_timeout: 15, max: 1, prepare: false });
  await client.begin(async (tx) => {
    const [{ enabled }] = await tx`
      SELECT to_regnamespace('coffeelog_preview_seed') IS NOT NULL AS enabled
    `;
    if (!enabled) {
      throw new Error("Connected database is missing the coffeelog_preview_seed schema.");
    }

    // Serialize with other resets and with scripts/db-migrate.mjs.
    await tx`SET LOCAL lock_timeout = '10s'`;
    await tx`SELECT pg_advisory_xact_lock(880088)`;
    await tx`
      SELECT
        set_config('coffeelog.preview_brewlog_line_user_id', ${previewUserId}, true),
        set_config('coffeelog.preview_cafelog_line_user_id', ${previewUserId}, true)
    `;
    // The checked-in SQL reads the preview user ID from transaction-local settings.
    await tx.unsafe(fixtureSql);
  });
  console.log("Preview database reset and seeded.");
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(
    "Preview seed failed:",
    message.replaceAll(databaseUrl, "[REDACTED_DATABASE_URL]"),
  );
  process.exitCode = 1;
} finally {
  await client?.end({ timeout: 5 });
}
