<template>
  <div>
    <Navbar />
    <main class="container py-4">
      <router-view />
    </main>
    <footer class="border-top py-3 mt-5">
      <div class="container small text-muted d-flex justify-content-between">
        <span>IoT nadzorna ploča</span>
        <span>{{ new Date().getFullYear() }}</span>
      </div>
    </footer>
  </div>
</template>

<script setup>
import Navbar from './components/Navbar.vue'
</script>
