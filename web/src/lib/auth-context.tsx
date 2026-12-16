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
import type { AuthUser, RoleName } from "./types";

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
  isManagement: boolean;
  toast: ToastMessage | null;
  notify: (kind: "success" | "error", text: string) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: RoleName;
    condominium_id?: number | null;
    condominium_name?: string;
    condominium_city?: string;
  }) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(() => Boolean(getAccessToken()));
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
      return;
    }

    api
      .get<AuthUser>("/auth/me")
      .then((res) => {
        setUser(res.data);
        const multi =
          res.data.roles.includes("administrador") ||
          res.data.roles.includes("administradora_condominio");
        if (!multi && res.data.condominium) {
          setSelectedCondominiumId(res.data.condominium.id);
        }
      })
      .catch(() => {
        clearSessionTokens();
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
    setUser(res.data.user);
    const multi =
      res.data.user.roles.includes("administrador") ||
      res.data.user.roles.includes("administradora_condominio");
    if (!multi && res.data.user.condominium) {
      setSelectedCondominiumId(res.data.user.condominium.id);
    } else {
      setSelectedCondominiumId(null);
    }
  }, []);

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      role: RoleName;
      condominium_id?: number | null;
      condominium_name?: string;
      condominium_city?: string;
    }) => {
      const res = await api.post<{
        access_token: string;
        notifications_token: string;
        user: AuthUser;
      }>("/auth/register", { ...payload, device_name: "web" });

      setSessionTokens(res.data.access_token, res.data.notifications_token);
      setUser(res.data.user);
      const multi =
        res.data.user.roles.includes("administrador") ||
        res.data.user.roles.includes("administradora_condominio");
      if (!multi && res.data.user.condominium) {
        setSelectedCondominiumId(res.data.user.condominium.id);
      } else {
        setSelectedCondominiumId(null);
      }
    },
    [],
  );

  const refreshUser = useCallback(async () => {
    const res = await api.get<AuthUser>("/auth/me");
    setUser(res.data);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Ignore network errors on logout
    } finally {
      clearSessionTokens();
      setUser(null);
      setSelectedCondominiumId(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const roles = user?.roles ?? [];
    const isAdministrador = roles.includes("administrador");
    const canSwitchCondominium =
      isAdministrador || roles.includes("administradora_condominio");
    const isManagement = canSwitchCondominium || roles.includes("sindico");

    return {
      user,
      loading,
      isOffline,
      selectedCondominiumId,
      setSelectedCondominiumId,
      isAdministrador,
      canSwitchCondominium,
      isManagement,
      toast,
      notify,
      login,
      register,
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
    register,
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
