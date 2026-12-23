import pkgClient from '@prisma/client';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { env } from '../config/env.config.js';

const { PrismaClient } = pkgClient;
const { Pool } = pg;

const createPool = () => {
  const instance = new Pool({
    connectionString: env.DATABASE_URL,
    max: env.PG_POOL_MAX,
    min: env.PG_POOL_MIN,
    idleTimeoutMillis: env.PG_IDLE_TIMEOUT_MS,
    connectionTimeoutMillis: env.PG_CONNECTION_TIMEOUT_MS,
    maxLifetimeSeconds: env.PG_MAX_LIFETIME_SECONDS,
    application_name: 'heychat-backend',
  });

  // Prevent unhandled pool errors from crashing the Node process
  instance.on('error', (err) => {
    console.error('[PostgreSQL Pool] Unexpected idle client error:', err.message);
  });

  return instance;
};

const createPrismaClient = (pgPool) => {
  const adapter = new PrismaPg(pgPool);
  return new PrismaClient({ adapter });
};

let pool;
let prisma;

if (env.NODE_ENV === 'production') {
  pool = createPool();
  prisma = createPrismaClient(pool);
} else {
  // Reuse the same pool and PrismaClient across nodemon/HMR reloads
  if (!global.__pgPool) {
    global.__pgPool = createPool();
  }
  if (!global.prisma) {
    global.prisma = createPrismaClient(global.__pgPool);
  }
  pool = global.__pgPool;
  prisma = global.prisma;
}

export { pool };
export default prisma;
