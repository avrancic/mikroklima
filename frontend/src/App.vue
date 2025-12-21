<template>
  <div class="app-shell d-flex flex-column min-vh-100 bg-body-tertiary">
    <Navbar />

    <!-- flex-grow-1 drži footer na dnu i na kratkim stranicama -->
    <main class="flex-grow-1">
      <div class="container py-4">
        <router-view />
      </div>
    </main>

    <footer class="border-top py-3 mt-auto bg-white">
      <div class="container small text-muted d-flex flex-column flex-sm-row gap-1 justify-content-between">
        <span>IoT nadzorna ploča</span>
        <span>{{ new Date().getFullYear() }}</span>
      </div>
    </footer>
  </div>
</template>

<script setup>
import Navbar from './components/Navbar.vue'
</script>

<style>
/* Vite + Bootstrap: osiguraj da #app može rasti po visini */
html,
body,
#app {
  height: 100%;
}

body {
  margin: 0;
}
</style>
