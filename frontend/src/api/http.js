import axios from 'axios'
import { getToken, clearToken } from '../state/auth'

const baseURL = import.meta.env.VITE_API_BASE_URL || ''

export const api = axios.create({
  baseURL
})

// attach token for admin routes
api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401) {
      // If token expired, clear it so router guard redirects to login
      clearToken()
    }
    return Promise.reject(err)
  }
)
