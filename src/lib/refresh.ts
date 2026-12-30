import axios from "axios";
import toast from "react-hot-toast";
import { removeAccessToken, setAccessToken } from "./token";

const backendUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface RefreshResponse {
  data?: { accessToken?: unknown };
}

// One shared refresh promise for every API client. A burst of 401 responses
// triggers a single /api/auth/refresh call instead of one per request.
let refreshPromise: Promise<string | null> | null = null;

export function refreshAccessToken(): Promise<string | null> {
  refreshPromise ??= axios
    .post<RefreshResponse>(
      `${backendUrl}/api/auth/refresh`,
      {},
      { withCredentials: true },
    )
    .then((res) => {
      const token = res.data?.data?.accessToken;
      if (typeof token === "string" && token.length > 0) {
        setAccessToken(token);
        return token;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

export function clearSession(): void {
  removeAccessToken();
  if (typeof window === "undefined") return;
  localStorage.removeItem("user");
}

/** Called when a protected request fails even after a refresh attempt. */
export function handleAuthFailure(): void {
  clearSession();
  if (typeof window === "undefined") return;

  const path = window.location.pathname;
  const isProtected =
    path.startsWith("/admin") ||
    path.startsWith("/dashboard") ||
    path.startsWith("/change-password");

  if (isProtected) {
    sessionStorage.setItem(
      "postLoginRedirect",
      `${path}${window.location.search}`,
    );
    toast.error("Your session expired. Please sign in again.");
    window.location.assign("/login");
  }
}

/** Show one global message for plain RBAC "Forbidden" responses. */
export function handleForbidden(error: unknown): void {
  const response = (
    error as { response?: { status?: number; data?: { error?: string } } }
  )?.response;
  if (response?.status === 403 && response.data?.error === "Forbidden") {
    toast.error("You do not have permission to perform this action.");
  }
}
