import { createRouter, createWebHistory } from 'vue-router'
import PublicDashboard from '../views/PublicDashboard.vue'
import Login from '../views/Login.vue'
import AdminDevices from '../views/AdminDevices.vue'
import AdminSettings from '../views/AdminSettings.vue'
import { isLoggedIn } from '../state/auth'

const routes = [
  { path: '/', name: 'public', component: PublicDashboard },
  { path: '/login', name: 'login', component: Login },

  { path: '/admin/devices', name: 'admin-devices', component: AdminDevices, meta: { requiresAuth: true } },
  { path: '/admin/settings', name: 'admin-settings', component: AdminSettings, meta: { requiresAuth: true } }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to) => {
  // Ako si već prijavljen, login stranica nema smisla
  if (to.name === 'login' && isLoggedIn()) {
    return { name: 'admin-devices' }
  }

  if (to.meta.requiresAuth && !isLoggedIn()) {
    return { name: 'login', query: { next: to.fullPath } }
  }
})

export default router
