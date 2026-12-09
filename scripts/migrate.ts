import fs from "fs";
import path from "path";
import { loadEnvFiles } from "./load-env";
import { getPool } from "../src/lib/db";

loadEnvFiles();

if (process.env.DATABASE_MIGRATION_URL) {
  process.env.DATABASE_URL = process.env.DATABASE_MIGRATION_URL;
}

async function runMigrations() {
  const pool = getPool();
  const migrationsDir = path.join(process.cwd(), "migrations");

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
      );
    `);

    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    for (const file of files) {
      const existing = await pool.query(
        `SELECT 1 FROM schema_migrations WHERE filename = $1`,
        [file]
      );
      if (existing.rowCount && existing.rowCount > 0) {
        console.log(`Skipping already-applied migration: ${file}`);
        continue;
      }

      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query(
          `INSERT INTO schema_migrations (filename) VALUES ($1)`,
          [file]
        );
        await client.query("COMMIT");
        console.log(`Applied migration: ${file}`);
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    }

    console.log("All migrations completed.");
  } finally {
    await pool.end();
  }
}

runMigrations().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
