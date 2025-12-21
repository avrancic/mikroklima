<template>
  <div class="row justify-content-center">
    <div class="col-md-6 col-lg-4">
      <div class="card shadow-sm">
        <div class="card-body">
          <h1 class="h4 mb-3">Prijava (admin)</h1>

          <div v-if="error" class="alert alert-danger">{{ error }}</div>

          <form @submit.prevent="submit">
            <div class="mb-3">
              <label class="form-label">Lozinka</label>
              <input
                v-model="password"
                type="password"
                class="form-control"
                autocomplete="current-password"
              />
            </div>

            <button class="btn btn-primary w-100" :disabled="loading">
              {{ loading ? "Prijava u tijeku..." : "Prijavi se" }}
            </button>
          </form>

          <div class="small text-muted mt-3">
            Administracija je zaštićena jednom lozinkom (bez korisničkih imena).
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { api } from "../api/http";
import { setToken } from "../state/auth";

const router = useRouter();
const route = useRoute();

const password = ref("");
const loading = ref(false);
const error = ref("");

async function submit() {
  error.value = "";
  loading.value = true;

  try {
    const { data } = await api.post("/api/auth/login", { password: password.value });
    // očekuje se data.token
    setToken(data.token);

    router.push(route.query.next || "/admin/devices");
  } catch (e) {
    error.value = e?.response?.data?.error || "Neuspješna prijava";
  } finally {
    loading.value = false;
  }
}
</script>
