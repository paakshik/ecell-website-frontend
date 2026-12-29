/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/prefer-promise-reject-errors */
import axios from "axios";
import { getAccessToken, setAccessToken } from "./token";

const backendBase = `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/api`;

const api = axios.create({
  baseURL: backendBase,
  withCredentials: true,
});

/** True only for URLs that point to our own backend. */
function isBackendUrl(url?: string): boolean {
  if (!url) return false;
  if (url.startsWith("/")) return true;
  try {
    return new URL(url, backendBase).origin === new URL(backendBase).origin;
  } catch {
    return false;
  }
}

// Add token to backend requests only
api.interceptors.request.use((config) => {
  if (!isBackendUrl(config.url)) return config;
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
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

      try {
        const res = await api.post("/auth/refresh");
        const newAccessToken = res.data.data.accessToken;

        setAccessToken(newAccessToken);

        originalRequest.headers = originalRequest.headers ?? {};
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        return api(originalRequest);
      } catch {
        console.log("Refresh failed");
      }
    }

    return Promise.reject(error);
  },
);

export default api;
