import { Pool } from "pg";

const globalForPg = globalThis as unknown as {
  toysoldierPgPool?: Pool;
};

export function isLocalPgConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getLocalPgPool(): Pool {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured");
  }

  if (!globalForPg.toysoldierPgPool) {
    globalForPg.toysoldierPgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });
  }

  return globalForPg.toysoldierPgPool;
}
