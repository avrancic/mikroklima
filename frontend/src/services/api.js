import axios from "axios";

// Base URL intentionally relative so that
// - in dev: proxied by Vite to http://localhost:3000
// - in production: same origin as backend on Raspberry Pi
const api = axios.create({
  baseURL: "/api",
});

export default api;
