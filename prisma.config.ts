import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Fallback allows `prisma generate` during CI/Vercel builds before DB env vars are bound
    url: process.env.DATABASE_URL?.trim() || "file:./prisma/dev.db",
  },
});
