import admin from 'firebase-admin';

/**
 * Verifies Firebase ID tokens strictly via Firebase Admin SDK.
 * Phone/SMS authentication providers are explicitly rejected by policy.
 */
export function createFirebaseVerifier(env, customVerifier = null) {
  let initialized = false;
  const hasCredentials =
    Boolean(env.firebase?.projectId) &&
    Boolean(env.firebase?.clientEmail) &&
    Boolean(env.firebase?.privateKey);

  if (!customVerifier && hasCredentials) {
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: env.firebase.projectId,
          clientEmail: env.firebase.clientEmail,
          privateKey: env.firebase.privateKey
        })
      });
    }
    initialized = true;
  }

  return {
    isConfigured: Boolean(customVerifier || initialized),
    async verifyIdToken(idToken) {
      if (!idToken || typeof idToken !== 'string') {
        const err = new Error('Missing Firebase ID token');
        err.status = 401;
        throw err;
      }

      if (customVerifier) {
        return assertNonPhoneProvider(await customVerifier(idToken));
      }

      if (!initialized) {
        const err = new Error(
          'Firebase Admin SDK is not configured on the server. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.'
        );
        err.status = 503;
        throw err;
      }

      try {
        const decoded = await admin.auth().verifyIdToken(idToken, true);
        return assertNonPhoneProvider(decoded);
      } catch (cause) {
        const err = new Error(`Invalid or expired Firebase ID token: ${cause.message}`);
        err.status = 401;
        throw err;
      }
    }
  };
}

function assertNonPhoneProvider(decoded) {
  const signInProvider = decoded?.firebase?.sign_in_provider;
  if (signInProvider === 'phone') {
    const err = new Error('Phone / SMS authentication is strictly prohibited on Digital.');
    err.status = 403;
    throw err;
  }
  if (!decoded?.uid || !decoded?.email) {
    const err = new Error('Firebase token must include a valid uid and email.');
    err.status = 401;
    throw err;
  }
  return decoded;
}
