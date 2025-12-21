<template>
  <nav class="navbar navbar-expand-lg navbar-dark bg-dark">
    <div class="container">
      <router-link class="navbar-brand fw-semibold" to="/">IoT Dashboard</router-link>

      <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#nav">
        <span class="navbar-toggler-icon"></span>
      </button>

      <div id="nav" class="collapse navbar-collapse">
        <ul class="navbar-nav me-auto">
          <li class="nav-item">
            <router-link class="nav-link" to="/">Javna nadzorna ploča</router-link>
          </li>
        </ul>

        <ul class="navbar-nav ms-auto">
          <template v-if="loggedIn">
            <li class="nav-item">
              <router-link class="nav-link" to="/admin/devices">Uređaji</router-link>
            </li>
            <li class="nav-item">
              <router-link class="nav-link" to="/admin/settings">Postavke</router-link>
            </li>
            <li class="nav-item">
              <button class="btn btn-outline-light btn-sm ms-2" @click="logout">Odjava</button>
            </li>
          </template>
          <template v-else>
            <li class="nav-item">
              <router-link class="nav-link" to="/login">Administracija login</router-link>
            </li>
          </template>
        </ul>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { isLoggedIn, clearToken } from '../state/auth'

const router = useRouter()
const loggedIn = computed(() => isLoggedIn())

function logout() {
  clearToken()
  
  router.push({ name: 'public' })
}
</script>
