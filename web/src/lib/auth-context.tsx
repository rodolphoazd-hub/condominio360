"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, clearSessionTokens, getAccessToken, setSessionTokens } from "./api";
import type { AuthUser } from "./types";

export interface ToastMessage {
  id: number;
  kind: "success" | "error";
  text: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isOffline: boolean;
  selectedCondominiumId: number | null;
  setSelectedCondominiumId: (id: number | null) => void;
  isAdministrador: boolean;
  canSwitchCondominium: boolean;
  canManageMatrix: boolean;
  isManagement: boolean;
  hasPermission: (permission: string) => boolean;
  toast: ToastMessage | null;
  notify: (kind: "success" | "error", text: string) => void;
  login: (email: string, password: string) => Promise<void>;
  loginWithCode: (email: string, code: string) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const USER_CACHE_KEY = "condo360_user_cache";

function readCachedUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(USER_CACHE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(user: AuthUser | null): void {
  if (typeof window === "undefined") return;
  try {
    if (user) {
      window.sessionStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    } else {
      window.sessionStorage.removeItem(USER_CACHE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function resolveInitialCondominiumId(u: AuthUser | null): number | null {
  if (!u) return null;
  const canSwitch =
    u.roles.includes("administrador") ||
    (u.roles.includes("administradora_condominio") && !u.condominium);
  return !canSwitch && u.condominium ? u.condominium.id : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCondominiumId, setSelectedCondominiumId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(false);

  const notify = useCallback((kind: "success" | "error", text: string) => {
    setToast({ id: Date.now(), kind, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const syncOnline = () => setIsOffline(!navigator.onLine);
    syncOnline();
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);
    return () => {
      window.removeEventListener("online", syncOnline);
      window.removeEventListener("offline", syncOnline);
    };
  }, []);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      queueMicrotask(() => setLoading(false));
      return;
    }

    const cached = readCachedUser();
    if (cached) {
      queueMicrotask(() => {
        setUser(cached);
        setSelectedCondominiumId(resolveInitialCondominiumId(cached));
        setLoading(false);
      });
    }

    api
      .get<AuthUser>("/auth/me")
      .then((res) => {
        setUser(res.data);
        writeCachedUser(res.data);
        const initialCondo = resolveInitialCondominiumId(res.data);
        if (initialCondo !== null) {
          setSelectedCondominiumId(initialCondo);
        }
      })
      .catch(() => {
        clearSessionTokens();
        writeCachedUser(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post<{
      access_token: string;
      notifications_token: string;
      user: AuthUser;
    }>("/auth/login", { email, password, device_name: "web" });

    setSessionTokens(res.data.access_token, res.data.notifications_token);
    writeCachedUser(res.data.user);
    setUser(res.data.user);
    setSelectedCondominiumId(resolveInitialCondominiumId(res.data.user));
  }, []);

  const loginWithCode = useCallback(async (email: string, code: string) => {
    const res = await api.post<{
      access_token: string;
      notifications_token: string;
      user: AuthUser;
    }>("/auth/resident-code/verify", { email, code, device_name: "web" });

    setSessionTokens(res.data.access_token, res.data.notifications_token);
    writeCachedUser(res.data.user);
    setUser(res.data.user);
    setSelectedCondominiumId(resolveInitialCondominiumId(res.data.user));
  }, []);

  const refreshUser = useCallback(async () => {
    const res = await api.get<AuthUser>("/auth/me");
    writeCachedUser(res.data);
    setUser(res.data);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Ignore network errors on logout
    } finally {
      clearSessionTokens();
      writeCachedUser(null);
      setUser(null);
      setSelectedCondominiumId(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const roles = user?.roles ?? [];
    const permissions = user?.permissions ?? [];
    const isAdministrador = roles.includes("administrador");
    const isAdministradoraCondominio = roles.includes("administradora_condominio");
    const hasPermission = (permission: string) =>
      isAdministrador || permissions.includes(permission);
    const canSwitchCondominium =
      isAdministrador ||
      (hasPermission("condominiums.switch") && !user?.condominium);
    const canManageMatrix = hasPermission("matrix.manage");
    const isManagement =
      isAdministrador ||
      isAdministradoraCondominio ||
      roles.includes("sindico");

    return {
      user,
      loading,
      isOffline,
      selectedCondominiumId,
      setSelectedCondominiumId,
      isAdministrador,
      canSwitchCondominium,
      canManageMatrix,
      isManagement,
      hasPermission,
      toast,
      notify,
      login,
      loginWithCode,
      refreshUser,
      logout,
    };
  }, [
    user,
    loading,
    isOffline,
    selectedCondominiumId,
    toast,
    notify,
    login,
    loginWithCode,
    refreshUser,
    logout,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider");
  }
  return ctx;
}
