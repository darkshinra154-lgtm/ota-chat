export const MOBILE_ENV = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000',
  webUrl: process.env.EXPO_PUBLIC_WEB_URL || 'http://localhost:5173',
  firebase: {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || ''
  },
  googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '',
  googleAndroidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || ''
};

export const isFirebaseClientConfigured = Boolean(
  MOBILE_ENV.firebase.apiKey && MOBILE_ENV.firebase.projectId && MOBILE_ENV.firebase.appId
);
