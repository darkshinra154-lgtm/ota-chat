import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ''
};

export const isAdminFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

export function getAdminAuth() {
  if (!isAdminFirebaseConfigured) return null;
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  return getAuth(app);
}

export async function loginAdminWithGoogle() {
  const auth = getAdminAuth();
  if (!auth) throw new Error('أضف متغيرات VITE_FIREBASE_* في ملف .env');
  const provider = new GoogleAuthProvider();
  return signInWithPopup(auth, provider);
}

export async function loginAdminWithEmail(email: string, password: string) {
  const auth = getAdminAuth();
  if (!auth) throw new Error('أضف متغيرات VITE_FIREBASE_* في ملف .env');
  return signInWithEmailAndPassword(auth, email, password);
}

export async function logoutAdmin() {
  const auth = getAdminAuth();
  if (auth) await signOut(auth);
}

export async function getAdminIdToken(): Promise<string | null> {
  const auth = getAdminAuth();
  if (!auth?.currentUser) return null;
  return auth.currentUser.getIdToken();
}
