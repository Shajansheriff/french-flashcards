import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Create postgres connection
const connectionString = process.env.DATABASE_URL!;

// For use in server components and API routes
const client = postgres(connectionString, { prepare: false });
export const db = drizzle(client, { schema });

// Export schema for convenience
export * from "./schema";

