import http from 'http';
import app from './app.js';
import { env } from './core/config/env.config.js';
import prisma, { pool } from './core/database/prisma.singleton.js';
import queueService from './shared/services/queue.service.js';
import socketService from './shared/services/socket.service.js';
import { initChatsListeners } from './modules/chats/chats.listeners.js';

const PORT = env.PORT || 3000;
const server = http.createServer(app);

// Register background job handlers on pg-boss
queueService.registerHandler('purge_status', async (payload) => {
  const { statusId } = payload;
  try {
    await prisma.status.delete({
      where: { id: statusId },
    });
    console.log(`[pg-boss] Expired status ${statusId} deleted from database.`);
  } catch (err) {
    // Ignore record not found (already deleted by user)
    if (err.code !== 'P2025') {
      console.error(`Failed to purge status ${statusId}:`, err);
      throw err;
    }
  }
});

// Nightly cleanup for expired refresh tokens and cache rows
queueService.registerHandler('purge_expired_data', async () => {
  const now = new Date();
  const [tokensResult, cacheResult] = await Promise.all([
    prisma.refreshToken.deleteMany({
      where: { expiresAt: { lt: now } },
    }),
    prisma.cache.deleteMany({
      where: { expiresAt: { lt: now } },
    }),
  ]);
  console.log(
    `[pg-boss] Maintenance complete: removed ${tokensResult.count} expired tokens, ${cacheResult.count} expired cache entries.`
  );
});

const bootstrap = async () => {
  // Initialize Socket.io service cleanly (decoupled presence and message registration)
  socketService.init(server);

  // Initialize internal listeners
  initChatsListeners();

  // Start pg-boss queue worker & register recurring maintenance schedule
  await queueService.start();
  await queueService.schedule('purge_expired_data', '0 3 * * *');

  // Launch HTTP Server
  server.listen(PORT, () => {
    console.log(`heyChat server listening on port ${PORT} in ${env.NODE_ENV} mode`);
  });
};

// Graceful Shutdown logic
let isShuttingDown = false;
const shutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\nReceived ${signal}. Starting graceful shutdown...`);

  // Stop accepting new HTTP requests
  await new Promise((resolve) => {
    server.close(() => {
      console.log('HTTP server closed.');
      resolve();
    });
  });

  // Close active Socket.io connections cleanly via SocketService
  await new Promise((resolve) => {
    socketService.close(() => {
      console.log('Socket.io server closed.');
      resolve();
    });
  });

  // Drain and stop pg-boss worker gracefully
  await queueService.stop();

  // Close Prisma client and underlying pg.Pool safely
  try {
    await prisma.$disconnect();
    await pool.end();
    console.log('Prisma and PostgreSQL pool disconnected successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Error during database disconnection:', err);
    process.exit(1);
  }
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

bootstrap().catch(async (err) => {
  console.error('Fatal error during server startup:', err);
  await queueService.stop();
  await prisma.$disconnect().catch(() => {});
  await pool.end().catch(() => {});
  process.exit(1);
});
