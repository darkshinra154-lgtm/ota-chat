import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { JsonStore } from '../src/database/jsonStore.js';
import { runMigrations } from '../src/database/migrations.js';
import { loadEnv } from '../src/config/env.js';

test('JsonStore atomic writes handle concurrent inserts without data loss', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'digital-json-test-'));
  try {
    const store = new JsonStore(tmpDir, { maxBackups: 3 });
    await store.init();

    await Promise.all(
      Array.from({ length: 25 }, (_, i) =>
        store.insert('messages', { id: `m_${i}`, body: `msg ${i}`, conversationId: 'c1' })
      )
    );

    const saved = await store.findAll('messages');
    assert.equal(saved.length, 25);

    // Reload fresh store from disk to verify persistence & valid JSON
    const reloaded = new JsonStore(tmpDir);
    await reloaded.init();
    assert.equal(await reloaded.count('messages'), 25);

    // Backup snapshot creation
    const backupFile = await reloaded.createBackup('test');
    const backupJson = JSON.parse(await fs.readFile(backupFile, 'utf8'));
    assert.equal(backupJson.collections.messages.length, 25);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('Migrations seed AI entity and system flags with zero fake user chats', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'digital-mig-test-'));
  try {
    const store = new JsonStore(tmpDir);
    await store.init();
    await runMigrations(store, loadEnv({ JSON_DB_DIR: tmpDir }));

    const users = await store.findAll('users');
    assert.equal(users.length, 1);
    assert.equal(users[0].isSystemBot, true);

    const messages = await store.findAll('messages');
    assert.equal(messages.length, 0);

    const settings = await store.findById('application_settings', 'global');
    assert.equal(settings.runtimeVersion, '1.0.0');
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
