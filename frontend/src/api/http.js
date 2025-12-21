import axios from "axios";
import { getToken, clearToken } from "../state/auth";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || "", // u devu Vite proxy rješava /api
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Ako backend vrati 401 -> odjavi i očisti token
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      clearToken();
    }
    return Promise.reject(err);
  }
);
