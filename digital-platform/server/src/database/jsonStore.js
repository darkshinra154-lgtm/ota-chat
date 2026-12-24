import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { COLLECTIONS } from './collections.js';

/**
 * Atomic, per-collection JSON file database store.
 * - Uses per-collection write mutex to avoid lost updates under concurrency.
 * - Writes to a temporary file then atomically renames onto target file.
 * - Keeps in-memory collection cache for fast reads on Termux/single-node hosts.
 * - Designed behind a Repository-style API so PostgreSQL can replace it later.
 */
export class JsonStore {
  constructor(baseDir, options = {}) {
    this.baseDir = baseDir;
    this.tmpDir = path.join(baseDir, 'tmp');
    this.backupDir = path.join(baseDir, 'backups');
    this.maxBackups = options.maxBackups ?? 10;
    this.cache = new Map();
    this.locks = new Map();
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;
    await fs.mkdir(this.baseDir, { recursive: true });
    await fs.mkdir(this.tmpDir, { recursive: true });
    await fs.mkdir(this.backupDir, { recursive: true });

    for (const collection of COLLECTIONS) {
      const filePath = this._filePath(collection);
      try {
        const raw = await fs.readFile(filePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
          throw new Error(`Collection ${collection} JSON root must be an array`);
        }
        this.cache.set(collection, parsed);
      } catch (err) {
        if (err.code === 'ENOENT') {
          this.cache.set(collection, []);
          await this._atomicWrite(collection, []);
        } else {
          throw new Error(
            `Failed to load JSON collection "${collection}": ${err.message}. Refusing to overwrite corrupt file.`
          );
        }
      }
    }
    this.initialized = true;
  }

  _filePath(collection) {
    if (!COLLECTIONS.includes(collection)) {
      throw new Error(`Unknown collection: ${collection}`);
    }
    return path.join(this.baseDir, `${collection}.json`);
  }

  async _withLock(collection, fn) {
    const prev = this.locks.get(collection) || Promise.resolve();
    let release;
    const next = new Promise((resolve) => {
      release = resolve;
    });
    this.locks.set(collection, prev.then(() => next));
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  }

  async _atomicWrite(collection, records) {
    const target = this._filePath(collection);
    const tmp = path.join(
      this.tmpDir,
      `${collection}.${process.pid}.${Date.now()}.${crypto.randomUUID()}.tmp`
    );
    const payload = JSON.stringify(records, null, 2);
    await fs.writeFile(tmp, payload, 'utf8');
    await fs.rename(tmp, target);
  }

  _ensureInit() {
    if (!this.initialized) {
      throw new Error('JsonStore not initialized. Call init() first.');
    }
  }

  _clone(value) {
    return value === undefined ? undefined : structuredClone(value);
  }

  newId(prefix = 'id') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '')}`;
  }

  async findAll(collection) {
    this._ensureInit();
    const list = this.cache.get(collection) || [];
    return this._clone(list);
  }

  async filter(collection, predicate) {
    this._ensureInit();
    const list = this.cache.get(collection) || [];
    return this._clone(list.filter(predicate));
  }

  async findOne(collection, predicate) {
    this._ensureInit();
    const list = this.cache.get(collection) || [];
    const found = list.find(predicate);
    return found ? this._clone(found) : null;
  }

  async findById(collection, id) {
    return this.findOne(collection, (item) => item.id === id);
  }

  async count(collection, predicate = null) {
    this._ensureInit();
    const list = this.cache.get(collection) || [];
    return predicate ? list.filter(predicate).length : list.length;
  }

  async insert(collection, record) {
    this._ensureInit();
    return this._withLock(collection, async () => {
      const list = this.cache.get(collection) || [];
      const now = new Date().toISOString();
      const item = {
        ...this._clone(record),
        id: record.id || this.newId(collection.slice(0, 4)),
        createdAt: record.createdAt || now,
        updatedAt: record.updatedAt || now
      };
      if (list.some((r) => r.id === item.id)) {
        const dupErr = new Error(`Duplicate id "${item.id}" in ${collection}`);
        dupErr.code = 'DUPLICATE_ID';
        throw dupErr;
      }
      const next = [...list, item];
      await this._atomicWrite(collection, next);
      this.cache.set(collection, next);
      return this._clone(item);
    });
  }

  async update(collection, id, updater) {
    this._ensureInit();
    return this._withLock(collection, async () => {
      const list = this.cache.get(collection) || [];
      const idx = list.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      const current = this._clone(list[idx]);
      const patch = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
      const updated = {
        ...current,
        ...patch,
        id: current.id,
        updatedAt: new Date().toISOString()
      };
      const next = list.slice();
      next[idx] = updated;
      await this._atomicWrite(collection, next);
      this.cache.set(collection, next);
      return this._clone(updated);
    });
  }

  async upsert(collection, id, record) {
    this._ensureInit();
    return this._withLock(collection, async () => {
      const list = this.cache.get(collection) || [];
      const idx = list.findIndex((r) => r.id === id);
      const now = new Date().toISOString();
      let saved;
      const next = list.slice();
      if (idx === -1) {
        saved = {
          ...this._clone(record),
          id,
          createdAt: record.createdAt || now,
          updatedAt: now
        };
        next.push(saved);
      } else {
        saved = {
          ...this._clone(list[idx]),
          ...this._clone(record),
          id,
          updatedAt: now
        };
        next[idx] = saved;
      }
      await this._atomicWrite(collection, next);
      this.cache.set(collection, next);
      return this._clone(saved);
    });
  }

  async remove(collection, id) {
    this._ensureInit();
    return this._withLock(collection, async () => {
      const list = this.cache.get(collection) || [];
      const idx = list.findIndex((r) => r.id === id);
      if (idx === -1) return false;
      const next = list.filter((r) => r.id !== id);
      await this._atomicWrite(collection, next);
      this.cache.set(collection, next);
      return true;
    });
  }

  async removeWhere(collection, predicate) {
    this._ensureInit();
    return this._withLock(collection, async () => {
      const list = this.cache.get(collection) || [];
      const next = list.filter((r) => !predicate(r));
      const removed = list.length - next.length;
      if (removed > 0) {
        await this._atomicWrite(collection, next);
        this.cache.set(collection, next);
      }
      return removed;
    });
  }

  async createBackup(label = 'auto') {
    this._ensureInit();
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safeLabel = String(label).replace(/[^a-zA-Z0-9_-]/g, '');
    const backupFile = path.join(this.backupDir, `backup-${stamp}-${safeLabel}.json`);
    const snapshot = {
      createdAt: new Date().toISOString(),
      label: safeLabel,
      collections: {}
    };
    for (const collection of COLLECTIONS) {
      snapshot.collections[collection] = this.cache.get(collection) || [];
    }
    await fs.writeFile(backupFile, JSON.stringify(snapshot), 'utf8');
    await this._rotateBackups();
    return backupFile;
  }

  async _rotateBackups() {
    const entries = await fs.readdir(this.backupDir);
    const backups = entries.filter((f) => f.startsWith('backup-') && f.endsWith('.json')).sort();
    while (backups.length > this.maxBackups) {
      const oldest = backups.shift();
      await fs.unlink(path.join(this.backupDir, oldest)).catch(() => {});
    }
  }

  async getStats() {
    this._ensureInit();
    const counts = {};
    let totalBytes = 0;
    for (const collection of COLLECTIONS) {
      counts[collection] = (this.cache.get(collection) || []).length;
      try {
        const st = await fs.stat(this._filePath(collection));
        totalBytes += st.size;
      } catch {
        // ignore missing stat
      }
    }
    return {
      engine: 'json-atomic-store',
      baseDir: this.baseDir,
      totalBytes,
      collectionCount: COLLECTIONS.length,
      counts
    };
  }
}
