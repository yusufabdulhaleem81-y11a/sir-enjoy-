import pg from "pg";
import type { AppConfig } from "./config.js";

export type QueryParams = unknown[] | undefined;

/**
 * Central PostgreSQL connection management.
 *
 * One pool per process, created from validated config. All queries go
 * through `query` with parameterised values (no string-built SQL anywhere).
 */
export interface Database {
  query<T extends pg.QueryResultRow = pg.QueryResultRow>(
    text: string,
    params?: QueryParams,
  ): Promise<pg.QueryResult<T>>;
  withTransaction<T>(work: (tx: Transaction) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export interface Transaction {
  query<T extends pg.QueryResultRow = pg.QueryResultRow>(
    text: string,
    params?: QueryParams,
  ): Promise<pg.QueryResult<T>>;
}

export function createDatabase(config: AppConfig): Database {
  const pool = new pg.Pool({
    connectionString: config.databaseUrl,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

  pool.on("error", (error) => {
    console.error("[db] idle client error:", error.message);
  });

  return {
    async query<T extends pg.QueryResultRow = pg.QueryResultRow>(
      text: string,
      params?: QueryParams,
    ): Promise<pg.QueryResult<T>> {
      return pool.query<T>(text, params ?? []);
    },
    async withTransaction<T>(work: (tx: Transaction) => Promise<T>): Promise<T> {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await work({
          query: (text, params) => client.query(text, params ?? []),
        });
        await client.query("COMMIT");
        return result;
      } catch (error) {
        try {
          await client.query("ROLLBACK");
        } catch {
          // connection may already be broken; the pool will discard it
        }
        throw error;
      } finally {
        client.release();
      }
    },
    async close() {
      await pool.end();
    },
  };
}
