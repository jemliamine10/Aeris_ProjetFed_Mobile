import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

/**
 * Secrets live in the iOS Keychain / Android Keystore through expo-secure-store.
 * expo-secure-store has no web implementation: the web build is only a developer
 * preview, so there the value is kept in sessionStorage (cleared with the tab).
 */
const web = Platform.OS === "web";

export async function getSecret(key: string): Promise<string | null> {
  if (web) { try { return globalThis.sessionStorage?.getItem(key) ?? null; } catch { return null; } }
  return SecureStore.getItemAsync(key);
}

export async function setSecret(key: string, value: string): Promise<void> {
  if (web) { try { globalThis.sessionStorage?.setItem(key, value); } catch { /* preview only */ } return; }
  await SecureStore.setItemAsync(key, value, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
}

export async function deleteSecret(key: string): Promise<void> {
  if (web) { try { globalThis.sessionStorage?.removeItem(key); } catch { /* preview only */ } return; }
  await SecureStore.deleteItemAsync(key);
}

export const KEYS = {
  refresh: "aeris.refresh",
  biometric: "aeris.biometric",
  role: "aeris.role",
} as const;
