import { Platform } from "react-native";

/**
 * Direct client for the AERIS Spring API (`/api/v1/...`).
 *
 * The web app goes through a Next.js BFF with HttpOnly cookies; a mobile app has no
 * browser cookie jar, so it uses the same JWTs the BFF holds, as a Bearer header
 * (Spring's SecurityConfig is "Bearer token only"). Access tokens stay in memory;
 * the refresh token is kept in the secure store by the session layer.
 *
 * The API treats a re-used refresh token as theft and ends every session, so all
 * concurrent 401s share ONE refresh rotation.
 */

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://127.0.0.1:8088").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); this.name = "ApiError"; }
  get isConflict() { return this.status === 409; }
  get isUnavailable() { return this.status === 0 || this.status === 503; }
}

const FRIENDLY: Record<number, string> = {
  0: "Service AERIS injoignable. Vérifiez la connexion.",
  400: "Certaines informations sont à corriger.",
  401: "Votre session a expiré. Reconnectez-vous.",
  403: "Votre rôle ne permet pas cette action.",
  404: "Cet élément n’est pas disponible.",
  409: "Cet élément a changé depuis son ouverture. Actualisez.",
  413: "Ce fichier est trop volumineux.",
  429: "Trop de requêtes. Patientez un instant.",
  503: "Le service est momentanément indisponible.",
};

export type TokenPair = { accessToken: string; refreshToken: string; expiresIn: number; user: SessionUser };
export type Role = "DOCTOR" | "PATIENT" | "NURSE" | "ADMIN";
export type SessionUser = { id: number; email: string; displayName: string; role: Role };

type Hooks = {
  getAccess: () => string | null;
  /** Rotates the refresh token once; resolves to the new access token or null (signed out). */
  refresh: () => Promise<string | null>;
  onSignedOut: () => void;
};
let hooks: Hooks = { getAccess: () => null, refresh: async () => null, onSignedOut: () => {} };
export function bindSession(h: Hooks) { hooks = h; }

function messageFrom(status: number, payload: unknown): string {
  const p = (payload ?? {}) as Record<string, unknown>;
  const raw = (p.error ?? p.detail ?? p.message) as unknown;
  const text = typeof raw === "string" ? raw : (raw && typeof raw === "object" && "message" in raw ? String((raw as { message: unknown }).message) : "");
  return text || FRIENDLY[status] || `Erreur ${status}`;
}

async function raw(path: string, init: RequestInit, auth: boolean): Promise<Response> {
  const headers = new Headers(init.headers);
  if (auth) { const t = hooks.getAccess(); if (t) headers.set("Authorization", `Bearer ${t}`); }
  try {
    return await fetch(`${API_URL}/api/v1/${path.replace(/^\/+/, "")}`, { ...init, headers });
  } catch {
    throw new ApiError(FRIENDLY[0], 0);
  }
}

/** Authenticated request with one transparent refresh on 401. */
export async function request(path: string, init: RequestInit = {}): Promise<Response> {
  let res = await raw(path, init, true);
  if (res.status === 401) {
    const renewed = await hooks.refresh();
    if (!renewed) { hooks.onSignedOut(); throw new ApiError(FRIENDLY[401], 401); }
    res = await raw(path, init, true);
    if (res.status === 401) { hooks.onSignedOut(); throw new ApiError(FRIENDLY[401], 401); }
  }
  if (!res.ok) {
    const payload = await res.json().catch(() => null);
    throw new ApiError(messageFrom(res.status, payload), res.status);
  }
  return res;
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const res = await request(path, {
    method,
    headers: body === undefined || isForm ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
  });
  if (res.status === 204) return null as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

/** Unauthenticated auth endpoints (login / refresh / logout). */
export async function authCall<T>(action: "login" | "refresh" | "logout" | "register", body: unknown): Promise<T> {
  const res = await raw(`auth/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, false);
  if (!res.ok) {
    const payload = await res.json().catch(() => null);
    throw new ApiError(res.status === 401 ? "Adresse e-mail ou mot de passe incorrect." : messageFrom(res.status, payload), res.status);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export function errorMessage(error: unknown, fallback = "Une erreur est survenue."): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Appends a local file (camera / gallery uri) to a multipart form on every platform. */
export async function appendFile(form: FormData, field: string, file: { uri: string; name: string; type: string }) {
  if (Platform.OS === "web") {
    const blob = await (await fetch(file.uri)).blob();
    form.append(field, blob, file.name);
  } else {
    // React Native's FormData accepts this descriptor for local files.
    form.append(field, file as unknown as Blob);
  }
}
