import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { DEFAULT_LIMITS } from '@digital/shared';
import { AppError } from '../middleware/errorHandler.js';

const EXTENSION_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/quicktime': '.mov',
  'audio/mpeg': '.mp3',
  'audio/mp4': '.m4a',
  'audio/m4a': '.m4a',
  'audio/ogg': '.ogg',
  'audio/wav': '.wav',
  'application/pdf': '.pdf',
  'application/zip': '.zip',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.ms-excel': '.xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx'
};

/**
 * Local disk media storage on the Node.js server — zero S3 / cloud bucket env vars required!
 * Stores files securely under `uploadsDir` with randomized names and path-traversal protection.
 */
export function createLocalStorageProvider(env) {
  const uploadsDir = path.resolve(env.uploadsDir);
  const publicBase = `${env.publicApiUrl.replace(/\/$/, '')}/api/media`;

  return {
    isConfigured: true,
    mode: 'local-disk',
    uploadsDir,

    async init() {
      await fs.mkdir(uploadsDir, { recursive: true });
    },

    async saveBase64({ userId, fileName = 'file', mimeType = 'application/octet-stream', base64Data, maxBytes }) {
      await this.init();
      const allowed = new Set([...DEFAULT_LIMITS.supportedMediaTypes, 'audio/m4a', 'text/plain']);
      if (!allowed.has(mimeType)) {
        throw new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', `Unsupported media type: ${mimeType}`);
      }

      const cleaned = String(base64Data || '').replace(/^data:[^;]+;base64,/, '');
      const buffer = Buffer.from(cleaned, 'base64');
      const limit = Number(maxBytes || DEFAULT_LIMITS.maxUploadBytes);
      if (buffer.length === 0) {
        throw new AppError(400, 'EMPTY_FILE', 'Uploaded file is empty.');
      }
      if (buffer.length > limit) {
        throw new AppError(413, 'FILE_TOO_LARGE', `File exceeds max upload size of ${limit} bytes.`);
      }

      const ext = EXTENSION_BY_MIME[mimeType] || path.extname(fileName).replace(/[^a-zA-Z0-9.]/g, '').slice(0, 8) || '.bin';
      const storedName = `${Date.now()}-${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}${ext}`;
      const targetPath = path.join(uploadsDir, storedName);
      const tmpPath = path.join(uploadsDir, `.${storedName}.tmp`);

      await fs.writeFile(tmpPath, buffer);
      await fs.rename(tmpPath, targetPath);

      return {
        id: storedName,
        ownerId: userId,
        fileName: path.basename(String(fileName)).slice(0, 120),
        storedName,
        mimeType,
        sizeBytes: buffer.length,
        url: `${publicBase}/${storedName}`
      };
    },

    resolveSafePath(storedName) {
      const safe = path.basename(String(storedName || ''));
      if (!safe || safe.startsWith('.') || safe !== storedName) {
        throw new AppError(400, 'INVALID_FILE_NAME', 'Invalid media file name.');
      }
      const full = path.resolve(uploadsDir, safe);
      if (!full.startsWith(uploadsDir + path.sep)) {
        throw new AppError(403, 'FORBIDDEN_PATH', 'Access denied.');
      }
      return full;
    },

    async remove(storedName) {
      const full = this.resolveSafePath(storedName);
      await fs.unlink(full).catch(() => {});
      return { deleted: true };
    },

    async getDiskUsageBytes() {
      await this.init();
      const entries = await fs.readdir(uploadsDir);
      let total = 0;
      for (const entry of entries) {
        if (entry.startsWith('.')) continue;
        const st = await fs.stat(path.join(uploadsDir, entry)).catch(() => null);
        if (st?.isFile()) total += st.size;
      }
      return total;
    }
  };
}
