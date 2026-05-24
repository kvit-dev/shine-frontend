import axios from "axios";
import { Platform } from "react-native";

const getBaseUrl = () => {
  if (Platform.OS === "web") {
    return "https://web-production-d147cf.up.railway.app";
  }

  return "https://web-production-d147cf.up.railway.app";
};

export const API_URL = getBaseUrl();

export const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
    "ngrok-skip-browser-warning": "true",
  },
});

export const authAPI = {
  register: (name: string, email: string, password: string) =>
    api.post("/auth/register", { name, email, password }),
  login: (email: string, password: string) =>
    api.post("/auth/login", { email, password }),
  me: () => api.get("/auth/me"),
  updateSkin: (skin_type: string) =>
    api.patch("/auth/skin", { skin_type }),
};

export const scanAPI = {
  barcode: (barcode: string) =>
    api.post("/scan/barcode", { barcode }),
  analyze: (data: {
    ingredients_raw: string;
    product_name?: string;
    product_brand?: string;
    barcode?: string;
    scan_type?: string; 
  }) => api.post("/scan/analyze", data),
  alternatives: (category: string, avoid_ingredients: string[]) =>
    api.post("/scan/alternatives", { category, avoid_ingredients }),
};

export const skinAPI = {
  quiz: (answers: Record<string, boolean>) =>
    api.post("/skin/quiz", answers),
  history: () =>
    api.get("/skin/history"),
};