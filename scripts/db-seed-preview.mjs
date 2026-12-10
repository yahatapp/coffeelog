import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const databaseUrl = process.env.PREVIEW_DATABASE_URL;
const brewlogLineUserId = process.env.PREVIEW_BREWLOG_LINE_USER_ID?.trim();
const cafelogLineUserId = process.env.PREVIEW_CAFELOG_LINE_USER_ID?.trim();
if (!databaseUrl || !brewlogLineUserId || !cafelogLineUserId) {
  console.error(
    "Set PREVIEW_DATABASE_URL, PREVIEW_BREWLOG_LINE_USER_ID and PREVIEW_CAFELOG_LINE_USER_ID.",
  );
  process.exit(1);
}
if ([brewlogLineUserId, cafelogLineUserId].some((id) => !/^U[0-9a-f]{32}$/u.test(id))) {
  console.error("Use the LINE user ID for the tester in each Preview LINE Login channel.");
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
        set_config('coffeelog.preview_brewlog_line_user_id', ${brewlogLineUserId}, true),
        set_config('coffeelog.preview_cafelog_line_user_id', ${cafelogLineUserId}, true)
    `;
    // The checked-in SQL reads the tester IDs from transaction-local settings.
    await tx.unsafe(fixtureSql);
  });
  console.log("Preview database reset and seeded.");
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(
    "Preview seed failed:",
    message
      .replaceAll(databaseUrl, "[REDACTED_DATABASE_URL]")
      .replaceAll(brewlogLineUserId, "[REDACTED_LINE_USER_ID]")
      .replaceAll(cafelogLineUserId, "[REDACTED_LINE_USER_ID]"),
  );
  process.exitCode = 1;
} finally {
  await client?.end({ timeout: 5 });
}
