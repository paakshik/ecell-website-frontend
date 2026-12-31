/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/prefer-promise-reject-errors */
"use client";

import axios from "axios";
import { getAccessToken } from "./token";
import {
  handleAuthFailure,
  handleForbidden,
  refreshAccessToken,
} from "./refresh";
import { notifyNetworkError } from "./notifyNetworkError";

// Backend root URL (requests include their own /api prefix).
const backendUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

const adminApi = axios.create({
  baseURL: backendUrl,
  withCredentials: true,
});

/** True only for URLs that point to our own backend. */
function isBackendUrl(url?: string): boolean {
  if (!url) return false;
  if (url.startsWith("/")) return true;
  try {
    return new URL(url, backendUrl).origin === new URL(backendUrl).origin;
  } catch {
    return false;
  }
}

// Add token to backend requests only
adminApi.interceptors.request.use((config) => {
  if (!isBackendUrl(config.url)) return config;
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 - try to refresh once (shared with axios.ts) and 403 globally.
adminApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;

    if (
      error?.response?.status === 401 &&
      originalRequest &&
      typeof originalRequest.url === "string" &&
      isBackendUrl(originalRequest.url) &&
      !originalRequest._retry &&
      !originalRequest.url.includes("/auth/login") &&
      !originalRequest.url.includes("/auth/refresh")
    ) {
      originalRequest._retry = true;

      const newAccessToken = await refreshAccessToken();
      if (newAccessToken) {
        originalRequest.headers = originalRequest.headers ?? {};
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return adminApi(originalRequest);
      }

      handleAuthFailure();
    }

    handleForbidden(error);
    notifyNetworkError(error);
    return Promise.reject(error);
  },
);

export default adminApi;
