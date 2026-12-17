/**
 * Applies the SQL migrations in supabase/migrations in order, safely.
 *
 * Usage (from the kaveria folder):
 *   DATABASE_URL="postgresql://postgres.<ref>:<password>@<host>:5432/postgres" \
 *     node scripts/apply-migrations.mjs
 *
 * - Each migration runs inside a transaction: a failure rolls back that file.
 * - Applied files are recorded in public._kaveria_migrations and skipped on
 *   later runs, so re-running is safe.
 *
 * Get the connection string from Supabase: Project Settings → Database.
 * If the direct connection is IPv6-only on your network, use the
 * "Session pooler" string instead.
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

// Either a full DATABASE_URL or the individual PG* variables can be used.
// Individual variables are safer when the password contains URL characters.
const usingUrl = Boolean(process.env.DATABASE_URL);
if (!usingUrl && (!process.env.PGHOST || !process.env.PGPASSWORD)) {
  console.error(
    "Missing database credentials. Use DATABASE_URL or PGHOST/PGUSER/PGPASSWORD.\n" +
      'Example: PGHOST="db.<ref>.supabase.co" PGUSER=postgres PGPASSWORD="..." node scripts/apply-migrations.mjs',
  );
  process.exit(1);
}

const migrationsDir = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "supabase",
  "migrations",
);

const client = new pg.Client(
  usingUrl
    ? { connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } }
    : {
        host: process.env.PGHOST,
        port: Number(process.env.PGPORT ?? 5432),
        user: process.env.PGUSER ?? "postgres",
        password: process.env.PGPASSWORD,
        database: process.env.PGDATABASE ?? "postgres",
        ssl: { rejectUnauthorized: false },
        connectionTimeoutMillis: 15000,
      },
);

await client.connect();

await client.query(`
  create table if not exists public._kaveria_migrations (
    name text primary key,
    applied_at timestamptz not null default now()
  )
`);

const { rows } = await client.query("select name from public._kaveria_migrations");
const applied = new Set(rows.map((row) => row.name));

const files = readdirSync(migrationsDir)
  .filter((file) => file.endsWith(".sql"))
  .sort();

for (const file of files) {
  if (applied.has(file)) {
    console.log(`skip    ${file} (already applied)`);
    continue;
  }
  console.log(`apply   ${file}`);
  const sql = readFileSync(join(migrationsDir, file), "utf8");
  try {
    await client.query("begin");
    await client.query(sql);
    await client.query("insert into public._kaveria_migrations (name) values ($1)", [file]);
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    console.error(`FAILED  ${file}: ${error.message}`);
    await client.end();
    process.exit(1);
  }
}

await client.end();
console.log("Done - all migrations applied.");
