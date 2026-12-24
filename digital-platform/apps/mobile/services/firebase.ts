import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  GoogleAuthProvider,
  signInWithCredential,
  signOut as firebaseSignOut,
  updateEmail,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  type Auth,
  type User
} from 'firebase/auth';
import { MOBILE_ENV, isFirebaseClientConfigured } from '@/config/env';

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseClientConfigured) return null;
  if (!appInstance) {
    appInstance = getApps().length ? getApps()[0] : initializeApp(MOBILE_ENV.firebase);
  }
  if (!authInstance) {
    authInstance = getAuth(appInstance);
  }
  return authInstance;
}

export async function getFreshIdToken(forceRefresh = false): Promise<string | null> {
  const auth = getFirebaseAuth();
  if (!auth?.currentUser) return null;
  return auth.currentUser.getIdToken(forceRefresh);
}

// NO Phone / SMS Authentication anywhere in Digital!
export const FirebaseAuthService = {
  isConfigured: isFirebaseClientConfigured,

  async registerWithEmail(email: string, password: string): Promise<User> {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error('Firebase غير مُعد — أضف إعدادات EXPO_PUBLIC_FIREBASE_* في ملف .env');
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await sendEmailVerification(cred.user);
    return cred.user;
  },

  async loginWithEmail(email: string, password: string): Promise<User> {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error('Firebase غير مُعد — أضف إعدادات EXPO_PUBLIC_FIREBASE_* في ملف .env');
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return cred.user;
  },

  async loginWithGoogleIdToken(googleIdToken: string): Promise<User> {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error('Firebase غير مُعد — أضف إعدادات EXPO_PUBLIC_FIREBASE_* في ملف .env');
    const credential = GoogleAuthProvider.credential(googleIdToken);
    const result = await signInWithCredential(auth, credential);
    return result.user;
  },

  async resendVerificationEmail(): Promise<void> {
    const auth = getFirebaseAuth();
    if (!auth?.currentUser) throw new Error('لا يوجد مستخدم مسجل حالياً.');
    await sendEmailVerification(auth.currentUser);
  },

  async resetPassword(email: string): Promise<void> {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error('Firebase غير مُعد.');
    await sendPasswordResetEmail(auth, email.trim());
  },

  async sendEmailLoginLink(email: string): Promise<void> {
    const auth = getFirebaseAuth();
    if (!auth) throw new Error('Firebase غير مُعد.');
    await sendSignInLinkToEmail(auth, email.trim(), {
      url: `${MOBILE_ENV.webUrl}/auth/email-link`,
      handleCodeInApp: true,
      android: { packageName: 'com.digital.messaging', installApp: true }
    });
  },

  async completeEmailLinkSignIn(email: string, linkUrl: string): Promise<User | null> {
    const auth = getFirebaseAuth();
    if (!auth || !isSignInWithEmailLink(auth, linkUrl)) return null;
    const cred = await signInWithEmailLink(auth, email.trim(), linkUrl);
    return cred.user;
  },

  async changeEmail(currentPassword: string, newEmail: string): Promise<void> {
    const auth = getFirebaseAuth();
    const user = auth?.currentUser;
    if (!user || !user.email) throw new Error('يلزم تسجيل الدخول أولاً.');
    const cred = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, cred);
    await updateEmail(user, newEmail.trim());
    await sendEmailVerification(user);
  },

  async deleteCurrentUser(currentPassword?: string): Promise<void> {
    const auth = getFirebaseAuth();
    const user = auth?.currentUser;
    if (!user) return;
    if (currentPassword && user.email) {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
    }
    await deleteUser(user);
  },

  async signOut(): Promise<void> {
    const auth = getFirebaseAuth();
    if (auth) await firebaseSignOut(auth);
  }
};
