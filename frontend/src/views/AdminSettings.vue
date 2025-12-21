<template>
  <div class="row justify-content-center">
    <div class="col-lg-7">
      <div class="d-flex justify-content-between align-items-end mb-3">
        <div>
          <h1 class="h3 mb-1">Postavke</h1>
          <div class="text-muted">Promijenite administratorsku lozinku.</div>
        </div>
      </div>

      <div class="card shadow-sm">
        <div class="card-body">
          <div v-if="error" class="alert alert-danger">{{ error }}</div>
          <div v-if="info" class="alert alert-success">{{ info }}</div>

          <form @submit.prevent="changePassword">
            <div class="mb-3">
              <label class="form-label">Stara lozinka</label>
              <input v-model="oldPassword" type="password" class="form-control" autocomplete="current-password" />
            </div>
            <div class="mb-3">
              <label class="form-label">Nova lozinka</label>
              <input v-model="newPassword" type="password" class="form-control" autocomplete="new-password" />
              <div class="form-text">Minimum 8 characters.</div>
            </div>
            <button class="btn btn-primary" :disabled="loading">
              {{ loading ? 'Saving...' : 'Promijeni lozinku' }}
            </button>
          </form>

          <hr class="my-4" />

          <div class="small text-muted">
            After changing the password, existing admin sessions become invalid and you need to log in again.
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { api } from '../api/http'

const oldPassword = ref('')
const newPassword = ref('')
const loading = ref(false)
const error = ref('')
const info = ref('')

async function changePassword() {
  error.value = ''
  info.value = ''
  loading.value = true
  try {
    await api.put('/api/auth/password', { oldPassword: oldPassword.value, newPassword: newPassword.value })
    info.value = 'Lozinka je promijenjena. Please login again in a new tab if needed.'
    oldPassword.value = ''
    newPassword.value = ''
  } catch (e) {
    error.value = e?.response?.data?.error || 'Neuspjela promjena lozinke'
  } finally {
    loading.value = false
  }
}
</script>
