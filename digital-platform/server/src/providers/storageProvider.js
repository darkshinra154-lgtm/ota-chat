import crypto from 'node:crypto';

/**
 * S3-compatible media descriptor & HMAC signature helper.
 * Actual binary uploads should go directly to object storage (R2 / S3 / MinIO) via signed URLs.
 */
export function createStorageProvider(env) {
  const isConfigured = Boolean(env.s3?.endpoint && env.s3?.bucket && env.s3?.accessKey && env.s3?.secretKey);
  return {
    isConfigured,
    createUploadTicket({ userId, fileName, mimeType, sizeBytes }) {
      if (!isConfigured) {
        const err = new Error(
          'Object storage is not configured. Set S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, and S3_SECRET_KEY.'
        );
        err.status = 503;
        throw err;
      }
      const safeName = String(fileName || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
      const key = `media/${userId}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeName}`;
      const base = (env.s3.publicBaseUrl || `${env.s3.endpoint.replace(/\/$/, '')}/${env.s3.bucket}`).replace(/\/$/, '');
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      const signature = crypto
        .createHmac('sha256', env.s3.secretKey)
        .update(`${key}|${mimeType}|${sizeBytes}|${expiresAt}`)
        .digest('hex');

      return {
        key,
        bucket: env.s3.bucket,
        mimeType,
        sizeBytes,
        publicUrl: `${base}/${key}`,
        expiresAt,
        signature,
        note: 'Configure your S3/R2 bucket policy with AWS SDK v3 @aws-sdk/s3-request-presigner for direct PUT uploads.'
      };
    }
  };
}
