// The service starts with prisma migrate deploy. Back up the existing volume
// once, before that command introduces the MCP schema.
import { existsSync, renameSync, chmodSync } from "node:fs";
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";

const file = (process.env.DATABASE_URL || "file:./prisma/dev.db").replace(
  /^file:/,
  "",
);
if (existsSync(file)) {
  const db = new Database(file, { readonly: true, fileMustExist: true });
  try {
    const schema = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('User','McpGrant')",
      )
      .all();
    if (
      schema.some((row) => row.name === "User") &&
      !schema.some((row) => row.name === "McpGrant")
    ) {
      const target = file + ".before-mcp.sqlite";
      const temp = target + "." + randomUUID() + ".tmp";
      await db.backup(temp);
      chmodSync(temp, 0o600);
      renameSync(temp, target);
      console.log("Backed up SQLite before applying the MCP schema.");
    }
  } finally {
    db.close();
  }
}
