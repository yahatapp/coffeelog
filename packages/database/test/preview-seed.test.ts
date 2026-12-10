import { readFile } from "node:fs/promises";
import { expect, it } from "vitest";
import { createTestDatabase } from "./database";

it("replaces Preview records and matches the migrated app schemas", async () => {
  const db = await createTestDatabase();
  try {
    const fixtures = new URL("../db/preview-seed/", import.meta.url);
    const sql = await readFile(new URL("data.sql", fixtures), "utf8");
    const brewUser = "U00000000000000000000000000000001";
    const cafeUser = "U00000000000000000000000000000002";
    const seed = () =>
      db.transaction(async (tx) => {
        await tx.query(
          `SELECT set_config('coffeelog.preview_brewlog_line_user_id', $1, true),
                  set_config('coffeelog.preview_cafelog_line_user_id', $2, true)`,
          [brewUser, cafeUser],
        );
        await tx.exec(sql);
      });

    await seed();
    await db.exec("INSERT INTO coffeelog.stores (name) VALUES ('Created during Preview')");
    await seed();
    expect(
      (await db.query("SELECT name FROM coffeelog.stores WHERE name = 'Created during Preview'"))
        .rows,
    ).toEqual([]);

    const tables = await db.query<{ schemaname: string; tablename: string }>(`
      SELECT schemaname, tablename FROM pg_tables
      WHERE schemaname IN ('brewlog', 'cafelog', 'coffeelog')
    `);
    expect(tables.rows.length).toBeGreaterThanOrEqual(12);
    for (const { schemaname, tablename } of tables.rows) {
      const table = `${schemaname}.${tablename}`;
      const { rows } = await db.query<{ count: number }>(
        `SELECT count(*)::int AS count FROM ${table}`,
      );
      expect(rows[0].count, table).toBeGreaterThanOrEqual(2);
    }

    for (const [table, userId] of [
      ["brewlog.brew_logs", brewUser],
      ["cafelog.cafe_logs", cafeUser],
    ] as const) {
      const { rows } = await db.query<{ count: number }>(
        `SELECT count(*)::int AS count FROM ${table} WHERE user_id = $1`,
        [userId],
      );
      expect(rows[0].count).toBeGreaterThanOrEqual(2);
    }

    const photos = await db.query<{ object_key: string; byte_size: number }>(
      "SELECT object_key, byte_size FROM cafelog.cafe_log_images",
    );
    for (const { object_key, byte_size } of photos.rows) {
      const bytes = await readFile(
        new URL(object_key.replace("preview-seed/", "images/"), fixtures),
      );
      expect(bytes.length).toBe(byte_size);
    }
  } finally {
    await db.close();
  }
}, 30000);
