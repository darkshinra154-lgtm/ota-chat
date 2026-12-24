export function resolveLocale(rawLocale) {
  if (!rawLocale || typeof rawLocale !== 'string') return 'en';
  const normalized = rawLocale.toLowerCase();
  if (normalized.startsWith('ar')) return 'ar';
  return 'en';
}

export function isRtlLocale(locale) {
  return resolveLocale(locale) === 'ar';
}

export const SHARED_ERRORS = Object.freeze({
  UNAUTHORIZED: {
    en: 'Authentication is required.',
    ar: 'يلزم تسجيل الدخول للوصول إلى هذه الخدمة.'
  },
  FORBIDDEN: {
    en: 'You do not have permission to perform this action.',
    ar: 'لا تملك الصلاحية لتنفيذ هذا الإجراء.'
  },
  ACCOUNT_BANNED: {
    en: 'This account has been suspended or banned.',
    ar: 'تم تجميد هذا الحساب أو حظره.'
  },
  MAINTENANCE: {
    en: 'Digital is currently under maintenance. Please try again soon.',
    ar: 'منصة ديجيتال قيد الصيانة حالياً، يرجى المحاولة لاحقاً.'
  },
  AI_DISABLED: {
    en: 'Digital AI is temporarily disabled by the administrator.',
    ar: 'مساعد ديجيتال الذكي معطّل مؤقتاً من قبل الإدارة.'
  },
  AI_RATE_LIMITED: {
    en: 'AI usage limit reached. Please try again later.',
    ar: 'تم الوصول إلى حد استخدام الذكاء الاصطناعي، يرجى المحاولة لاحقاً.'
  },
  AI_PROVIDER_ERROR: {
    en: 'The AI assistant could not respond right now. Please retry.',
    ar: 'تعذّر على المساعد الذكي الرد الآن، يرجى إعادة المحاولة.'
  }
});
