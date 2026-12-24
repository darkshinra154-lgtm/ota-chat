import * as Updates from 'expo-updates';

export interface OtaCheckResult {
  available: boolean;
  downloaded: boolean;
  runtimeVersion: string;
  channel: string;
  error?: string;
}

/**
 * Official Expo Updates (EAS Update) OTA lifecycle.
 * Never downloads arbitrary JS outside the signed Expo Updates channel.
 */
export async function checkAndFetchOtaUpdate(): Promise<OtaCheckResult> {
  const runtimeVersion = String(Updates.runtimeVersion || '1.0.0');
  const channel = String(Updates.channel || 'development');

  if (__DEV__ || !Updates.isEnabled) {
    return { available: false, downloaded: false, runtimeVersion, channel };
  }

  try {
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) {
      return { available: false, downloaded: false, runtimeVersion, channel };
    }
    const fetched = await Updates.fetchUpdateAsync();
    return {
      available: true,
      downloaded: fetched.isNew,
      runtimeVersion,
      channel
    };
  } catch (err: any) {
    return {
      available: false,
      downloaded: false,
      runtimeVersion,
      channel,
      error: err?.message || 'OTA check failed'
    };
  }
}

export async function applyOtaUpdateNow(): Promise<void> {
  if (!__DEV__ && Updates.isEnabled) {
    await Updates.reloadAsync();
  }
}
