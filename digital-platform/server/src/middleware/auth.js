import { ACCOUNT_STATUS, USER_ROLES, SHARED_ERRORS } from '@digital/shared';

export function createAuthMiddleware({ store, firebaseVerifier, authService }) {
  async function requireAuth(req, res, next) {
    try {
      const header = req.headers.authorization || '';
      const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
      if (!token) {
        return res.status(401).json({ error: 'UNAUTHORIZED', message: SHARED_ERRORS.UNAUTHORIZED });
      }
      const decoded = await firebaseVerifier.verifyIdToken(token);
      const user = await authService.syncAuthenticatedUser(decoded);
      if (user.status === ACCOUNT_STATUS.BANNED || user.status === ACCOUNT_STATUS.SUSPENDED) {
        return res.status(403).json({ error: 'ACCOUNT_BANNED', message: SHARED_ERRORS.ACCOUNT_BANNED });
      }
      if (user.status === ACCOUNT_STATUS.DELETED) {
        return res.status(403).json({ error: 'ACCOUNT_DELETED', message: SHARED_ERRORS.ACCOUNT_BANNED });
      }
      req.user = user;
      req.firebaseToken = decoded;
      next();
    } catch (err) {
      next(err);
    }
  }

  function requireOwner(req, res, next) {
    if (!req.user || req.user.role !== USER_ROLES.OWNER) {
      return res.status(403).json({ error: 'FORBIDDEN', message: SHARED_ERRORS.FORBIDDEN });
    }
    next();
  }

  async function requireNotMaintenance(req, res, next) {
    try {
      const settings = await store.findById('application_settings', 'global');
      if (settings?.maintenanceMode && req.user?.role !== USER_ROLES.OWNER) {
        return res.status(503).json({ error: 'MAINTENANCE', message: SHARED_ERRORS.MAINTENANCE });
      }
      next();
    } catch (err) {
      next(err);
    }
  }

  return { requireAuth, requireOwner, requireNotMaintenance };
}
