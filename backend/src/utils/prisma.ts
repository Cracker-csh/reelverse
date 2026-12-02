import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function resolveDatabaseUrl(): string | undefined {
  const configured = process.env.DATABASE_URL;
  // On Vercel serverless, the deployment bundle is read-only; copy SQLite DB to /tmp for read+write access.
  if (process.env.VERCEL && (!configured || configured.startsWith('file:'))) {
    const tmpDb = '/tmp/reelverse.db';
    if (!fs.existsSync(tmpDb)) {
      const candidates = [
        path.resolve(process.cwd(), 'prisma', 'dev.db'),
        path.resolve(__dirname, '..', '..', 'prisma', 'dev.db'),
      ];
      const sourceDb = candidates.find((p) => fs.existsSync(p));
      if (sourceDb) {
        fs.copyFileSync(sourceDb, tmpDb);
      }
    }
    return `file:${tmpDb}`;
  }
  return configured;
}

const resolvedUrl = resolveDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(resolvedUrl ? { datasources: { db: { url: resolvedUrl } } } : {}),
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
