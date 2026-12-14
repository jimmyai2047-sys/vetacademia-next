// Bump the home page "Last updated" date for content changes that touch no DB
// row (static images, labels, TS data files). DB-backed uploads (course,
// subject, blog, mock, book, material) move the date automatically through
// getHomeLastUpdated() in src/app/page.tsx — this script is only needed when
// the update ships in code. Run: node scripts/bump-last-updated.mjs
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const now = new Date();
const row = await prisma.setting.upsert({
  where: { key: "site_last_updated" },
  update: { value: now.toISOString() },
  create: { key: "site_last_updated", value: now.toISOString() },
});

console.log(`site_last_updated bumped -> ${new Date(row.updatedAt).toISOString()}`);
await prisma.$disconnect();
