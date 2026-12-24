import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { loadEnv } from '../src/config/env.js';
import { createDigitalServer } from '../src/app.js';

test('HTTP API exposes health/version/remote config and blocks unauthorized/non-owner admin access', async () => {
  process.env.NODE_ENV = 'test';
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'digital-http-'));
  const env = loadEnv({ JSON_DB_DIR: tmpDir, PORT: '0', OWNER_EMAILS: 'boss@digital.test' });
  const srv = await createDigitalServer({
    env,
    startBackgroundWorkers: false,
    firebaseVerifier: async (tok) => {
      if (tok === 'owner_tok') return { uid: 'u_owner', email: 'boss@digital.test', email_verified: true, name: 'Boss' };
      if (tok === 'user_tok') return { uid: 'u_reg', email: 'member@digital.test', email_verified: true, name: 'Member' };
      const err = new Error('Invalid token');
      err.status = 401;
      throw err;
    }
  });

  await new Promise((resolve) => srv.httpServer.listen(0, resolve));
  const { port } = srv.httpServer.address();
  const base = `http://127.0.0.1:${port}/api`;

  try {
    const health = await (await fetch(`${base}/health`)).json();
    assert.equal(health.status, 'ok');
    assert.equal(health.database.engine, 'json-atomic-store');

    const version = await (await fetch(`${base}/version`)).json();
    assert.equal(version.apiVersion, 'v1');
    assert.equal(version.runtimeVersion, '1.0.0');

    const remote = await (await fetch(`${base}/config/remote`)).json();
    assert.equal(remote.ai.assistantHandle, '@ai');

    const noAuth = await fetch(`${base}/v1/admin/dashboard`);
    assert.equal(noAuth.status, 401);

    const badAuth = await fetch(`${base}/v1/admin/dashboard`, { headers: { Authorization: 'Bearer bad' } });
    assert.equal(badAuth.status, 401);

    const nonOwner = await fetch(`${base}/v1/admin/dashboard`, { headers: { Authorization: 'Bearer user_tok' } });
    assert.equal(nonOwner.status, 403);

    const ownerDash = await fetch(`${base}/v1/admin/dashboard`, { headers: { Authorization: 'Bearer owner_tok' } });
    assert.equal(ownerDash.status, 200);
    const stats = await ownerDash.json();
    assert.equal(stats.usersTotal, 2);
  } finally {
    await srv.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
