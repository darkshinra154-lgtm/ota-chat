import 'dotenv/config';
import { loadEnv } from './config/env.js';
import { createDigitalServer } from './app.js';

const env = loadEnv();
const instance = await createDigitalServer({ env });

// Periodic JSON database backup snapshot
let backupTimer = null;
if (env.backupIntervalMinutes > 0) {
  backupTimer = setInterval(() => {
    instance.store.createBackup('scheduled').catch((err) => {
      console.error('[Backup] Failed:', err.message);
    });
  }, env.backupIntervalMinutes * 60_000);
  backupTimer.unref?.();
}

instance.httpServer.listen(env.port, () => {
  console.log(`🚀 Digital (ديجيتال) Server listening on ${env.publicApiUrl} (port ${env.port})`);
  console.log(`   Database: Atomic JSON Store at ${env.jsonDbDir}`);
  console.log(`   Firebase Auth: ${env.firebase.projectId ? 'configured' : 'NOT configured (see server/.env.example)'}`);
});

async function shutdown(signal) {
  console.log(`\n[Server] Received ${signal}, shutting down gracefully...`);
  if (backupTimer) clearInterval(backupTimer);
  await instance.store.createBackup('shutdown').catch(() => {});
  await instance.close();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
