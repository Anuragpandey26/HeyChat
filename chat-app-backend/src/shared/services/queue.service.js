import { PgBoss } from 'pg-boss';
import { env } from '../../core/config/env.config.js';

class QueueService {
  constructor() {
    this.boss = null;
    this.isStarted = false;
    this.handlers = new Map();
    this.ensuredQueues = new Set();
    this.pendingSchedules = [];
  }

  _createBoss() {
    // Prefer DIRECT_URL (session/direct connection) for pg-boss advisory locks & migrations
    const connectionString = env.DIRECT_URL || env.DATABASE_URL;

    const boss = new PgBoss({
      connectionString,
      schema: env.PG_BOSS_SCHEMA,
      max: env.PG_BOSS_POOL_MAX,
      application_name: 'heychat-pg-boss',
      deleteAfterSeconds: 60 * 60 * 24 * 7, // Retain completed jobs for 7 days
      maintenanceIntervalSeconds: 60,
      monitorIntervalSeconds: 60,
    });

    boss.on('error', (err) => {
      console.error('[pg-boss] Worker error:', err);
    });

    boss.on('warning', (warning) => {
      console.warn('[pg-boss] Warning:', warning);
    });

    return boss;
  }

  async _ensureQueue(queueName, options = {}) {
    if (!this.boss || this.ensuredQueues.has(queueName)) return;
    await this.boss.createQueue(queueName, {
      retryLimit: 3,
      retryDelay: 30,
      retryBackoff: true,
      expireInSeconds: 60 * 5,
      ...options,
    });
    this.ensuredQueues.add(queueName);
  }

  /**
   * Register a job handler. Can be called before or after start().
   */
  registerHandler(queueName, handler, options = {}) {
    this.handlers.set(queueName, { handler, options });

    if (this.isStarted && this.boss) {
      this._attachWorker(queueName, handler, options).catch((err) => {
        console.error(`[pg-boss] Failed to attach worker for "${queueName}":`, err);
      });
    }
  }

  async _attachWorker(queueName, handler, options = {}) {
    await this._ensureQueue(queueName, options.queueOptions);

    await this.boss.work(
      queueName,
      {
        batchSize: options.batchSize ?? 1,
        pollingIntervalSeconds: options.pollingIntervalSeconds ?? 5,
      },
      async (jobs) => {
        for (const job of jobs) {
          console.log(`[pg-boss] Processing job ${job.id} (${queueName})`);
          await handler(job.data, job);
          console.log(`[pg-boss] Completed job ${job.id} (${queueName})`);
        }
      }
    );
  }

  /**
   * Enqueue a job with optional delayed execution and retry limit.
   * Keeps backward compatibility with the existing addJob(queueName, payload, runAt, maxAttempts) signature.
   */
  async addJob(queueName, payload = {}, runAt = null, maxAttempts = 3) {
    if (!this.isStarted || !this.boss) {
      console.error(`[pg-boss] Queue service not started; cannot enqueue "${queueName}"`);
      return null;
    }

    try {
      await this._ensureQueue(queueName);

      const sendOptions = {
        retryLimit: maxAttempts,
        retryBackoff: true,
        retryDelay: 30,
      };

      // Schedule for future execution if runAt is in the future
      if (runAt instanceof Date && runAt.getTime() > Date.now()) {
        sendOptions.startAfter = runAt;
      }

      const jobId = await this.boss.send(queueName, payload, sendOptions);
      return jobId;
    } catch (err) {
      console.error(`[pg-boss] Failed to enqueue job on "${queueName}":`, err);
      return null;
    }
  }

  /**
   * Register a recurring cron schedule (e.g. '0 3 * * *' for daily at 3 AM).
   */
  async schedule(queueName, cron, payload = {}, options = {}) {
    if (!this.isStarted || !this.boss) {
      this.pendingSchedules.push({ queueName, cron, payload, options });
      return;
    }

    await this._ensureQueue(queueName);
    await this.boss.schedule(queueName, cron, payload, options);
  }

  async start() {
    if (this.isStarted) return;

    this.boss = this._createBoss();
    await this.boss.start();
    this.isStarted = true;
    console.log(`[pg-boss] Queue worker started (schema: "${env.PG_BOSS_SCHEMA}", pool max: ${env.PG_BOSS_POOL_MAX})`);

    // Attach all registered handlers
    for (const [queueName, { handler, options }] of this.handlers.entries()) {
      await this._attachWorker(queueName, handler, options);
    }

    // Apply any schedules registered before start()
    for (const { queueName, cron, payload, options } of this.pendingSchedules) {
      await this.schedule(queueName, cron, payload, options);
    }
    this.pendingSchedules = [];
  }

  async stop() {
    if (!this.boss || !this.isStarted) return;

    try {
      await this.boss.stop({ graceful: true, timeout: 15000 });
      console.log('[pg-boss] Queue worker stopped gracefully.');
    } catch (err) {
      console.error('[pg-boss] Error during graceful stop:', err);
    } finally {
      this.isStarted = false;
      this.ensuredQueues.clear();
      this.boss = null;
    }
  }
}

const queueService = new QueueService();
export default queueService;
