import { readFileSync, existsSync } from "fs";
import { defineConfig } from "drizzle-kit";

let databaseUrl = process.env.DATABASE_URL ?? "";

if (!databaseUrl && existsSync(".env.local")) {
  const content = readFileSync(".env.local", "utf8");
  const match = content.match(/^DATABASE_URL=(.+)$/m);
  if (match) {
    databaseUrl = match[1].trim();
  }
}

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl,
  },
});
