import { computed, readonly, ref } from "vue";

/**
 * Kompatibilno s postojećim projektom:
 * - Ako već imaš token u localStorage pod "token", koristi njega.
 * - Inače koristi default "iot_admin_token".
 */
const KNOWN_KEYS = ["iot_admin_token", "token", "authToken", "jwt", "admin_token"];

function resolveTokenKey() {
  if (typeof window === "undefined") return "iot_admin_token";
  for (const k of KNOWN_KEYS) {
    if (localStorage.getItem(k)) return k;
  }
  return "iot_admin_token";
}

const TOKEN_KEY = resolveTokenKey();

// reaktivno stanje
const tokenRef = ref(typeof window !== "undefined" ? (localStorage.getItem(TOKEN_KEY) || "") : "");
const loggedInRef = computed(() => !!tokenRef.value);

function syncFromStorage() {
  if (typeof window === "undefined") return;
  tokenRef.value = localStorage.getItem(TOKEN_KEY) || "";
}

export function useAuth() {
  return {
    token: readonly(tokenRef),
    loggedIn: loggedInRef,
    setToken,
    clearToken,
    syncFromStorage,
    TOKEN_KEY,
  };
}

export function getToken() {
  return tokenRef.value || null;
}

export function isLoggedIn() {
  return loggedInRef.value;
}

export function setToken(token) {
  if (typeof window === "undefined") return;

  const t = String(token || "");
  tokenRef.value = t;

  // spremi token u odabrani key
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);

  // počisti ostale moguće key-eve (da ne bude duplikata)
  for (const k of KNOWN_KEYS) {
    if (k !== TOKEN_KEY) localStorage.removeItem(k);
  }

  // custom event da ostale komponente mogu reagirati (ako treba)
  window.dispatchEvent(new Event("auth-changed"));
}

export function clearToken() {
  setToken("");
}

// reakcija na promjene u drugom tabu + ručni "auth-changed"
if (typeof window !== "undefined") {
  window.addEventListener("storage", syncFromStorage);
  window.addEventListener("auth-changed", syncFromStorage);
}
