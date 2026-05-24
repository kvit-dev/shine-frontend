import React, { createContext, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { api, authAPI } from "../services/api";

const tokenGet = () =>
  Platform.OS === "web"
    ? Promise.resolve(localStorage.getItem("token"))
    : SecureStore.getItemAsync("token");

const tokenSet = (v: string) =>
  Platform.OS === "web"
    ? Promise.resolve(localStorage.setItem("token", v))
    : SecureStore.setItemAsync("token", v);

const tokenDel = () =>
  Platform.OS === "web"
    ? Promise.resolve(localStorage.removeItem("token"))
    : SecureStore.deleteItemAsync("token");

export interface User {
  user_id:       number;
  name:          string;
  email:         string;
  skin_type:     string | null;
  skin_features?: any;
  avatar_url?:   string | null;
}

interface AuthCtx {
  user:        User | null;
  loading:     boolean;
  login:       (email: string, pass: string) => Promise<void>;
  register:    (name: string, email: string, pass: string) => Promise<void>;
  logout:      () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>({} as AuthCtx);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser]    = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const t = await tokenGet();
        if (t) {
          api.defaults.headers.common["Authorization"] = `Bearer ${t}`;
          //Короткий timeout тільки для перевірки токена
          const { data } = await api.get("/auth/me", { timeout: 5000 });
          setUser(data);
        }
      } catch {
        //Токен недійсний або сервер недоступний - очищаємо
        await tokenDel();
        delete api.defaults.headers.common["Authorization"];
      } finally {
        //Завжди знімаємо loading - не чекаємо вічно
        setLoading(false);
      }
    })();
  }, []);

  const _save = async (token: string, u: User) => {
    await tokenSet(token);
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    setUser(u);
  };

  const login = async (email: string, pass: string) => {
    const { data } = await authAPI.login(email, pass);
    await _save(data.token, data.user);
  };

  const register = async (name: string, email: string, pass: string) => {
    const { data } = await authAPI.register(name, email, pass);
    await _save(data.token, data.user);
  };

  const logout = async () => {
    await tokenDel();
    delete api.defaults.headers.common["Authorization"];
    setUser(null);
  };

  const refreshUser = async () => {
    const { data } = await api.get("/auth/me");
    setUser(data);
  };

  return (
    <Ctx.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </Ctx.Provider>
  );
}