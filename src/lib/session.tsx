import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";
import { authCall, bindSession, type SessionUser, type TokenPair } from "./api";
import { deleteSecret, getSecret, KEYS, setSecret } from "./storage";

type Status = "booting" | "signedOut" | "locked" | "signedIn";
type Session = {
  status: Status;
  user: SessionUser | null;
  biometricAvailable: boolean;
  biometricEnabled: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  unlock: () => Promise<boolean>;
  setBiometricEnabled: (on: boolean) => Promise<boolean>;
};

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("booting");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [biometricAvailable, setBioAvailable] = useState(false);
  const [biometricEnabled, setBioEnabled] = useState(false);
  const access = useRef<string | null>(null);
  const inflight = useRef<Promise<string | null> | null>(null);

  const adopt = useCallback(async (pair: TokenPair) => {
    access.current = pair.accessToken;
    await setSecret(KEYS.refresh, pair.refreshToken);
    await setSecret(KEYS.role, pair.user.role);
    setUser(pair.user);
  }, []);

  const clear = useCallback(async () => {
    access.current = null;
    await deleteSecret(KEYS.refresh);
    setUser(null);
    setStatus("signedOut");
  }, []);

  /** Single-flight rotation: the API revokes every session if a refresh token is presented twice. */
  const refresh = useCallback((): Promise<string | null> => {
    if (inflight.current) return inflight.current;
    inflight.current = (async () => {
      const token = await getSecret(KEYS.refresh);
      if (!token) return null;
      try {
        const pair = await authCall<TokenPair>("refresh", { refreshToken: token });
        await adopt(pair);
        return pair.accessToken;
      } catch {
        return null;
      }
    })().finally(() => { setTimeout(() => { inflight.current = null; }, 0); });
    return inflight.current;
  }, [adopt]);

  useEffect(() => {
    bindSession({ getAccess: () => access.current, refresh, onSignedOut: () => { void clear(); } });
  }, [refresh, clear]);

  useEffect(() => {
    (async () => {
      const bioHw = Platform.OS !== "web" && (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
      setBioAvailable(!!bioHw);
      const bioOn = bioHw && (await getSecret(KEYS.biometric)) === "1";
      setBioEnabled(!!bioOn);
      const stored = await getSecret(KEYS.refresh);
      if (!stored) { setStatus("signedOut"); return; }
      if (bioOn) { setStatus("locked"); return; }
      const ok = await refresh();
      setStatus(ok ? "signedIn" : "signedOut");
    })();
  }, [refresh]);

  const signIn = useCallback(async (email: string, password: string) => {
    const pair = await authCall<TokenPair>("login", { email: email.trim(), password });
    if (pair.user.role !== "DOCTOR" && pair.user.role !== "PATIENT") {
      throw new Error("L’application mobile est réservée aux médecins et aux patients. Utilisez le site web.");
    }
    await adopt(pair);
    setStatus("signedIn");
  }, [adopt]);

  const signOut = useCallback(async () => {
    const token = await getSecret(KEYS.refresh);
    if (token) { try { await authCall("logout", { refreshToken: token }); } catch { /* best effort */ } }
    await clear();
  }, [clear]);

  const unlock = useCallback(async () => {
    const res = await LocalAuthentication.authenticateAsync({ promptMessage: "Déverrouiller AERIS", cancelLabel: "Annuler" });
    if (!res.success) return false;
    const ok = await refresh();
    if (ok) setStatus("signedIn"); else await clear();
    return !!ok;
  }, [refresh, clear]);

  const setBiometricEnabled = useCallback(async (on: boolean) => {
    if (on) {
      const res = await LocalAuthentication.authenticateAsync({ promptMessage: "Activer le déverrouillage biométrique" });
      if (!res.success) return false;
    }
    await setSecret(KEYS.biometric, on ? "1" : "0");
    setBioEnabled(on);
    return true;
  }, []);

  const value = useMemo<Session>(() => ({ status, user, biometricAvailable, biometricEnabled, signIn, signOut, unlock, setBiometricEnabled }),
    [status, user, biometricAvailable, biometricEnabled, signIn, signOut, unlock, setBiometricEnabled]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSession outside SessionProvider");
  return v;
}
