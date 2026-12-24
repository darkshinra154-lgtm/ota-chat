import * as Localization from 'expo-localization';
import { I18nManager } from 'react-native';

export type LocaleCode = 'ar' | 'en';

export function detectDeviceLocale(): LocaleCode {
  const locales = Localization.getLocales();
  const code = locales?.[0]?.languageCode?.toLowerCase() || 'en';
  return code === 'ar' ? 'ar' : 'en';
}

export function applyDirectionForLocale(locale: LocaleCode) {
  const shouldRtl = locale === 'ar';
  if (I18nManager.isRTL !== shouldRtl) {
    I18nManager.allowRTL(shouldRtl);
    I18nManager.forceRTL(shouldRtl);
  }
}

export const STRINGS = {
  ar: {
    appName: 'ديجيتال',
    tagline: 'مراسلة ذكية وسريعة وآمنة بدون رقم هاتف',
    tabs: { chats: 'المحادثات', updates: 'التحديثات', communities: 'المجتمعات', calls: 'المكالمات' },
    filters: { all: 'الكل', unread: 'غير مقروءة', favorites: 'المفضلة', groups: 'المجموعات' },
    auth: {
      login: 'تسجيل الدخول',
      register: 'إنشاء حساب جديد',
      google: 'المتابعة باستخدام Google',
      email: 'البريد الإلكتروني',
      password: 'كلمة المرور',
      confirmPassword: 'تأكيد كلمة المرور',
      forgot: 'نسيت كلمة المرور؟',
      verifyEmail: 'تحقق من بريدك الإلكتروني',
      resendVerify: 'إعادة إرسال رابط التحقق',
      emailLink: 'الدخول عبر رابط البريد',
      noSmsNote: 'لا يتطلب رقم هاتف أو رسائل SMS — تسجيل آمن عبر Google أو البريد فقط.',
      setupProfile: 'إعداد الملف الشخصي',
      displayName: 'الاسم الكامل',
      username: 'اسم المستخدم الفريد',
      about: 'النبذة التعريفية',
      saveContinue: 'حفظ والمتابعة',
      logout: 'تسجيل الخروج'
    },
    chat: {
      placeholder: 'اكتب رسالة أو @ لذكر AI...',
      archived: 'المؤرشفة',
      newChat: 'محادثة جديدة',
      newGroup: 'مجموعة جديدة',
      aiAssistant: 'مساعد ديجيتال الذكي',
      aiTyping: 'المساعد الذكي يكتب...',
      pinned: 'مثبتة',
      empty: 'لا توجد محادثات بعد. ابدأ محادثة جديدة أو تواصل مع @AI.',
      maintenance: 'منصة ديجيتال في وضع الصيانة حالياً.',
      offlineQueue: 'بانتظار الإنترنت — سيتم الإرسال تلقائياً دون تكرار'
    },
    ota: {
      title: 'تحديث جديد متوافق جاهز',
      body: 'تم تنزيل تحسينات للواجهة والمزايا دون الحاجة لتنزيل APK جديد.',
      restartNow: 'إعادة التشغيل الآن',
      later: 'لاحقاً'
    },
    settings: {
      title: 'الإعدادات',
      account: 'الحساب',
      privacy: 'الخصوصية',
      security: 'الأمان والتشفير',
      notifications: 'الإشعارات',
      chats: 'المحادثات والنسخ الاحتياطي',
      appearance: 'المظهر واللغة',
      storage: 'إدارة التخزين',
      linkedDevices: 'الأجهزة المرتبطة',
      help: 'المساعدة والدعم'
    },
    common: {
      save: 'حفظ',
      cancel: 'إلغاء',
      delete: 'حذف',
      retry: 'إعادة المحاولة',
      search: 'بحث...',
      loading: 'جارٍ التحميل...',
      create: 'إنشاء',
      send: 'إرسال'
    }
  },
  en: {
    appName: 'Digital',
    tagline: 'Fast, smart messaging — no phone number required',
    tabs: { chats: 'Chats', updates: 'Updates', communities: 'Communities', calls: 'Calls' },
    filters: { all: 'All', unread: 'Unread', favorites: 'Favorites', groups: 'Groups' },
    auth: {
      login: 'Sign In',
      register: 'Create Account',
      google: 'Continue with Google',
      email: 'Email address',
      password: 'Password',
      confirmPassword: 'Confirm password',
      forgot: 'Forgot password?',
      verifyEmail: 'Verify your email',
      resendVerify: 'Resend verification link',
      emailLink: 'Sign in with email link',
      noSmsNote: 'No phone number or SMS OTP — secure sign-in via Google or Email only.',
      setupProfile: 'Profile Setup',
      displayName: 'Display name',
      username: 'Unique username',
      about: 'About',
      saveContinue: 'Save & Continue',
      logout: 'Sign Out'
    },
    chat: {
      placeholder: 'Message or type @ for AI...',
      archived: 'Archived',
      newChat: 'New Chat',
      newGroup: 'New Group',
      aiAssistant: 'Digital AI',
      aiTyping: 'Digital AI is thinking...',
      pinned: 'Pinned',
      empty: 'No conversations yet. Start a chat or talk to @AI.',
      maintenance: 'Digital is currently in maintenance mode.',
      offlineQueue: 'Offline queue — will auto-send without duplicates'
    },
    ota: {
      title: 'Compatible update ready',
      body: 'UI & feature improvements downloaded — no new APK needed.',
      restartNow: 'Restart now',
      later: 'Later'
    },
    settings: {
      title: 'Settings',
      account: 'Account',
      privacy: 'Privacy',
      security: 'Security & Encryption',
      notifications: 'Notifications',
      chats: 'Chats & Backup',
      appearance: 'Appearance & Language',
      storage: 'Storage Management',
      linkedDevices: 'Linked Devices',
      help: 'Help Center'
    },
    common: {
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      retry: 'Retry',
      search: 'Search...',
      loading: 'Loading...',
      create: 'Create',
      send: 'Send'
    }
  }
} as const;
