import React from 'react';
import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShadowVisible: false }}>
      <Stack.Screen name="login" options={{ title: 'تسجيل الدخول' }} />
      <Stack.Screen name="register" options={{ title: 'إنشاء حساب' }} />
      <Stack.Screen name="google-auth" options={{ title: 'تسجيل الدخول بـ Google' }} />
      <Stack.Screen name="verify-email" options={{ title: 'التحقق من البريد' }} />
      <Stack.Screen name="forgot-password" options={{ title: 'استعادة كلمة المرور' }} />
      <Stack.Screen name="profile-setup" options={{ title: 'إعداد الملف الشخصي' }} />
    </Stack>
  );
}
