import axios from "axios";
import Cookies from "js-cookie";

export const AUTH_TOKEN_COOKIE = "condo360_token";
export const PUSH_TOKEN_COOKIE = "condo360_push_token";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api/v1",
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = Cookies.get(AUTH_TOKEN_COOKIE);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  return config;
});

export function getAccessToken(): string | undefined {
  return Cookies.get(AUTH_TOKEN_COOKIE);
}

export function setSessionTokens(
  accessToken: string,
  notificationsToken?: string,
) {
  const options: Cookies.CookieAttributes = {
    sameSite: "lax",
    secure:
      typeof window !== "undefined" && window.location.protocol === "https:",
  };
  Cookies.set(AUTH_TOKEN_COOKIE, accessToken, options);
  if (notificationsToken) {
    Cookies.set(PUSH_TOKEN_COOKIE, notificationsToken, options);
  }
}

export function clearSessionTokens() {
  Cookies.remove(AUTH_TOKEN_COOKIE);
  Cookies.remove(PUSH_TOKEN_COOKIE);
}
