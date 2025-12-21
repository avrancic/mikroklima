<template>
  <header class="sticky-top">
    <nav class="navbar navbar-expand-lg navbar-dark bg-dark border-bottom border-dark-subtle shadow-sm">
      <div class="container">
        <router-link class="navbar-brand d-flex align-items-center gap-2 fw-semibold" to="/" @click="closeAll">
          <span class="brand-dot" aria-hidden="true"></span>
          <span>Mikroklima</span>
        </router-link>

        <button
          class="navbar-toggler"
          type="button"
          :aria-expanded="navOpen ? 'true' : 'false'"
          aria-label="Toggle navigation"
          @click="navOpen = !navOpen"
        >
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="navbar-collapse collapse" :class="{ show: navOpen }">
          <ul class="navbar-nav me-auto">
            <li class="nav-item">
              <router-link class="nav-link" active-class="active" to="/" @click="closeAll">
                Javna nadzorna ploča
              </router-link>
            </li>

            <template v-if="loggedIn">
              <li class="nav-item">
                <router-link class="nav-link" active-class="active" to="/admin/devices" @click="closeAll">
                  Uređaji
                </router-link>
              </li>
              <li class="nav-item">
                <router-link class="nav-link" active-class="active" to="/admin/settings" @click="closeAll">
                  Postavke
                </router-link>
              </li>
            </template>
          </ul>

          <ul class="navbar-nav ms-auto align-items-lg-center">
            <template v-if="loggedIn">
              <li class="nav-item dropdown ms-lg-2" ref="dropdownRoot">
                <button
                  class="nav-link dropdown-toggle d-flex align-items-center"
                  type="button"
                  :aria-expanded="accountOpen ? 'true' : 'false'"
                  @click="accountOpen = !accountOpen"
                >
                  <span class="badge rounded-pill text-bg-success me-2">Admin</span>
                  Račun
                </button>

                <ul class="dropdown-menu dropdown-menu-end" :class="{ show: accountOpen }">
                  <li>
                    <router-link class="dropdown-item" to="/admin/settings" @click="closeAll">
                      Promjena lozinke
                    </router-link>
                  </li>
                  <li><hr class="dropdown-divider" /></li>
                  <li>
                    <button class="dropdown-item text-danger" type="button" @click="logout">
                      Odjava
                    </button>
                  </li>
                </ul>
              </li>
            </template>

            <template v-else>
              <li class="nav-item">
                <router-link class="btn btn-outline-light btn-sm ms-lg-2" to="/login" @click="closeAll">
                  Administracija
                </router-link>
              </li>
            </template>
          </ul>
        </div>
      </div>
    </nav>
  </header>
</template>

<script setup>
import { onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuth } from "../state/auth";

const route = useRoute();
const router = useRouter();

const { loggedIn, clearToken } = useAuth();

const navOpen = ref(false);
const accountOpen = ref(false);
const dropdownRoot = ref(null);

function closeAll() {
  navOpen.value = false;
  accountOpen.value = false;
}

function logout() {
  clearToken();
  closeAll();
  router.push("/");
}

watch(
  () => route.fullPath,
  () => closeAll()
);

function onDocClick(e) {
  if (!accountOpen.value) return;
  const root = dropdownRoot.value;
  if (root && root.contains(e.target)) return;
  accountOpen.value = false;
}

function onDocKeydown(e) {
  if (e.key === "Escape") closeAll();
}

onMounted(() => {
  document.addEventListener("click", onDocClick, true);
  document.addEventListener("keydown", onDocKeydown, true);
});

onUnmounted(() => {
  document.removeEventListener("click", onDocClick, true);
  document.removeEventListener("keydown", onDocKeydown, true);
});
</script>

<style scoped>
.brand-dot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: radial-gradient(circle at 30% 30%, #7dd3fc, #2563eb);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.25);
}

.nav-link.active {
  font-weight: 600;
}

.dropdown-menu {
  border-radius: 12px;
  box-shadow: 0 12px 30px rgba(16, 24, 40, 0.18);
}

@media (max-width: 991.98px) {
  .dropdown-menu {
    position: static;
    float: none;
  }
}
</style>
