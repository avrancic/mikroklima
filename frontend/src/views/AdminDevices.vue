<template>
  <div>
    <div class="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-3">
      <div>
        <h1 class="h3 mb-1">Uređaji</h1>
        <div class="text-muted">Add Raspberry Pi devices and manage their ingest tokens.</div>
      </div>

      <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#addModal">
        + Dodaj uređaj
      </button>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>
    <div v-if="info" class="alert alert-success">{{ info }}</div>

    <div class="card shadow-sm">
      <div class="table-responsive">
        <table class="table align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th>Naziv</th>
              <th>Lokacija</th>
              <th>Token</th>
              <th>Zadnje viđeno</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in devices" :key="d._id">
              <td class="fw-semibold">{{ d.name }}</td>
              <td class="text-muted">{{ d.location || '—' }}</td>
              <td><code>{{ d.tokenPrefix }}…{{ d.tokenLast4 }}</code></td>
              <td class="text-muted">{{ d.lastSeenAt ? fmtDateTime(d.lastSeenAt) : '—' }}</td>
              <td class="text-end">
                <button class="btn btn-outline-secondary btn-sm me-2" @click="rotateToken(d)">Promijeni token</button>
                <button class="btn btn-outline-danger btn-sm" @click="remove(d)">Obriši</button>
              </td>
            </tr>
            <tr v-if="devices.length === 0">
              <td colspan="5" class="text-muted">Još nema uređaja.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Add modal -->
    <div class="modal fade" id="addModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog">
        <form class="modal-content" @submit.prevent="createDevice">
          <div class="modal-header">
            <h5 class="modal-title">Dodaj uređaj</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <label class="form-label">Naziv</label>
              <input v-model="form.name" class="form-control" placeholder="Living room Pi" />
            </div>
            <div class="mb-3">
              <label class="form-label">Lokacija (optional)</label>
              <input v-model="form.location" class="form-control" placeholder="Apartment A / Office 2" />
            </div>

            <div v-if="createdToken" class="alert alert-warning">
              <div class="fw-semibold">Device token (shown only once)</div>
              <div class="d-flex gap-2 align-items-center mt-2">
                <input class="form-control font-monospace" :value="createdToken" readonly />
                <button class="btn btn-outline-dark" type="button" @click="copyToken">Copy</button>
              </div>
              <div class="small text-muted mt-2">
                Save this token securely. Your Raspberry Pi script will send it as <code>X-Device-Token</code>.
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" type="button" data-bs-dismiss="modal">Zatvori</button>
            <button class="btn btn-primary" type="submit" :disabled="loading">
              {{ loading ? 'Creating...' : 'Kreiraj device' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Rotate modal -->
    <div class="modal fade" id="rotateModal" tabindex="-1" aria-hidden="true">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">New token</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <div class="alert alert-warning">
              <div class="fw-semibold">Rotated token (shown only once)</div>
              <div class="d-flex gap-2 align-items-center mt-2">
                <input class="form-control font-monospace" :value="rotatedToken" readonly />
                <button class="btn btn-outline-dark" type="button" @click="copyRotated">Copy</button>
              </div>
            </div>
            <div class="small text-muted">Update the token on the Raspberry Pi script immediately.</div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" type="button" data-bs-dismiss="modal">Zatvori</button>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { Modal } from 'bootstrap'
import { api } from '../api/http'
import { fmtDateTime } from '../utils/format'

const devices = ref([])
const loading = ref(false)
const error = ref('')
const info = ref('')

const form = ref({ name: '', location: '' })
const createdToken = ref('')
const rotatedToken = ref('')

async function load() {
  error.value = ''
  const { data } = await api.get('/api/admin/devices')
  devices.value = data.devices
}

async function createDevice() {
  loading.value = true
  error.value = ''
  info.value = ''
  createdToken.value = ''
  try {
    const { data } = await api.post('/api/admin/devices', form.value)
    createdToken.value = data.token
    await load()
  } catch (e) {
    error.value = e?.response?.data?.error || 'Neuspjelo kreiranje uređaja'
  } finally {
    loading.value = false
  }
}

async function remove(d) {
  if (!confirm(`Obriši device "${d.name}"? This does NOT delete historical readings.`)) return
  try {
    await api.delete(`/api/admin/devices/${d._id}`)
    info.value = 'Device deleted'
    await load()
  } catch (e) {
    error.value = e?.response?.data?.error || 'Neuspjelo brisanje uređaja'
  }
}

async function rotateToken(d) {
  if (!confirm(`Promijeni token for "${d.name}"? The old token will stop working.`)) return
  try {
    const { data } = await api.post(`/api/admin/devices/${d._id}/rotate-token`)
    rotatedToken.value = data.token
    await load()
    const modal = new Modal(document.getElementById('rotateModal'))
    modal.show()
  } catch (e) {
    error.value = e?.response?.data?.error || 'Neuspjela promjena tokena'
  }
}

async function copyToken() {
  await navigator.clipboard.writeText(createdToken.value)
  info.value = 'Token copied to clipboard'
}

async function copyRotated() {
  await navigator.clipboard.writeText(rotatedToken.value)
  info.value = 'Token copied to clipboard'
}

onMounted(load)
</script>
