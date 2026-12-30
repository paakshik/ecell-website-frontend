// The access token lives in memory only. It is never written to localStorage
// or to a cookie, so a script injected into the page cannot read it from disk.
// A page reload gets a new token through the HttpOnly refresh cookie.
const AUTH_MARKER = "ecell_session";
const ROLE_MARKER = "ecell_role";

let accessToken: string | null = null;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function setAuthMarker(role?: string | null): void {
  if (!isBrowser()) return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${AUTH_MARKER}=1; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax${secure}`;
  // The role cookie lets the middleware route admin pages. It is only a hint:
  // the API still checks the real role on every request.
  if (typeof role === "string" && role !== "") {
    document.cookie = `${ROLE_MARKER}=${encodeURIComponent(role)}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax${secure}`;
  }
}

export function clearAuthMarker(): void {
  if (!isBrowser()) return;
  document.cookie = `${AUTH_MARKER}=; path=/; max-age=0; SameSite=Lax`;
  document.cookie = `${ROLE_MARKER}=; path=/; max-age=0; SameSite=Lax`;
  // Remove the old cookie set by earlier versions.
  document.cookie = "accessToken=; path=/; max-age=0; SameSite=Lax";
}

function clearLegacyStorage(): void {
  if (!isBrowser()) return;
  try {
    // Tokens were stored here by earlier versions. Remove any leftovers.
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");
  } catch {
    // Storage can be blocked by browser privacy settings.
  }
}

export const setAccessToken = (token: string) => {
  accessToken = token;
  clearLegacyStorage();
  if (isBrowser()) {
    // Remove the old cookie set by earlier versions.
    document.cookie = "accessToken=; path=/; max-age=0; SameSite=Lax";
  }
  if (token) setAuthMarker();
};

export const getAccessToken = () => accessToken;

export const removeAccessToken = () => {
  accessToken = null;
  clearLegacyStorage();
  clearAuthMarker();
};
