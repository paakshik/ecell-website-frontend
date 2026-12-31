/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument, @typescript-eslint/prefer-promise-reject-errors */
import axios from "axios";
import { getAccessToken } from "./token";
import {
  handleAuthFailure,
  handleForbidden,
  refreshAccessToken,
} from "./refresh";
import { notifyNetworkError } from "./notifyNetworkError";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // send httpOnly cookies (refreshToken)
  headers: {
    "Content-Type": "application/json",
  },
});

/** True only for URLs that point to our own backend. */
function isBackendUrl(url?: string): boolean {
  if (!url) return false;
  if (url.startsWith("/")) return true;
  try {
    return new URL(url, API_URL).origin === new URL(API_URL).origin;
  } catch {
    return false;
  }
}

// Request interceptor — attach access token to our backend only
api.interceptors.request.use(
  (config) => {
    if (!isBackendUrl(config.url)) return config;
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor — handle 401 with the shared token refresh and 403 globally
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const url: unknown = originalRequest?.url;

    if (
      error?.response?.status === 401 &&
      originalRequest &&
      typeof url === "string" &&
      isBackendUrl(url) &&
      !originalRequest._retry &&
      !url.includes("/auth/refresh") &&
      !url.includes("/auth/login")
    ) {
      originalRequest._retry = true;

      const newToken = await refreshAccessToken();
      if (newToken) {
        originalRequest.headers = originalRequest.headers ?? {};
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      }

      handleAuthFailure();
    } else if (error?.response?.status === 401) {
      handleAuthFailure();
    }

    handleForbidden(error);
    notifyNetworkError(error);
    return Promise.reject(error);
  },
);

export default api;
