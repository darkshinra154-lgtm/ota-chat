import 'dotenv/config';
import { loadEnv } from './config/env.js';
import { createDigitalServer } from './app.js';

const env = loadEnv();
const instance = await createDigitalServer({ env });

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
  console.log(`Digital (ديجيتال) Server listening on ${env.publicApiUrl} (port ${env.port})`);
  console.log(`  Database: Local Atomic JSON Store -> ${env.jsonDbDir}`);
  console.log(`  Media:    Local Disk Uploads      -> ${env.uploadsDir}`);
  console.log(`  Calls:    Direct WebRTC P2P       -> Socket.IO Signaling + STUN`);
  console.log(`  Auth:     Supabase Auth           -> ${env.supabase.url ? 'configured' : 'NOT configured (set SUPABASE_URL & SUPABASE_ANON_KEY)'}`);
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
