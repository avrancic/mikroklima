<template>
  <div>
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
      <div>
        <h1 class="h3 mb-1">Javna nadzorna ploča</h1>
        <div class="text-muted">Prikaz temperature i vlage u stvarnom vremenu s vaših Raspberry Pi uređaja.</div>
      </div>

      <div class="d-flex flex-wrap gap-2 align-items-end">
        <div>
          <label class="form-label mb-1 small">Uređaj</label>
          <select class="form-select" v-model="deviceId" @change="reloadAll">
            <option v-for="d in devices" :key="d._id" :value="d._id">{{ d.name }} <span v-if="d.location">— {{ d.location }}</span></option>
          </select>
        </div>

        <div>
          <label class="form-label mb-1 small">Report</label>
          <select class="form-select" v-model="preset" @change="applyPreset">
            <option value="1">Zadnja 24 h</option>
            <option value="7">Zadnjih 7 dana</option>
            <option value="30">Zadnjih 30 dana</option>
          </select>
        </div>

        <div>
          <label class="form-label mb-1 small">Agregacija</label>
          <select class="form-select" v-model="bucket" @change="reloadAll">
            <option value="raw">Raw</option>
            <option value="hour">Satni prosjek</option>
            <option value="day">Dnevni prosjek</option>
          </select>
        </div>

        <button class="btn btn-outline-secondary" @click="reloadAll" :disabled="loading">Refresh</button>
      </div>
    </div>

    <div v-if="error" class="alert alert-danger">{{ error }}</div>

    <div class="row g-3 mb-3">
      <div class="col-md-4">
        <div class="card shadow-sm">
          <div class="card-body">
            <div class="text-muted small">Zadnje mjerenje temperature</div>
            <div class="display-6">{{ latest?.temperature?.toFixed(1) ?? '—' }}°C</div>
            <div class="small text-muted">at {{ latest ? fmtDateVrijeme(latest.at) : '—' }}</div>
          </div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="card shadow-sm">
          <div class="card-body">
            <div class="text-muted small">Zadnje mjerenje humidity</div>
            <div class="display-6">{{ latest?.humidity?.toFixed(1) ?? '—' }}%</div>
            <div class="small text-muted">at {{ latest ? fmtDateVrijeme(latest.at) : '—' }}</div>
          </div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="card shadow-sm">
          <div class="card-body">
            <div class="text-muted small">Razdoblje stats</div>
            <div class="d-flex justify-content-between">
              <div>
                <div class="small text-muted">Temp avg</div>
                <div class="h4 mb-0">{{ stats ? stats.tProsjek.toFixed(1) : '—' }}°C</div>
              </div>
              <div>
                <div class="small text-muted">Vlaga avg</div>
                <div class="h4 mb-0">{{ stats ? stats.hProsjek.toFixed(1) : '—' }}%</div>
              </div>
            </div>
            <div class="small text-muted mt-2">
              {{ stats ? stats.count : '—' }} samples
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="row g-3">
      <div class="col-lg-6">
        <div class="card shadow-sm">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <h2 class="h6 mb-0">Temperatura</h2>
              <span class="badge text-bg-light">{{ bucketLabel }}</span>
            </div>
            <LineChart :labels="labels" :datasets="tempDatasets" y-label="°C" />
          </div>
        </div>
      </div>

      <div class="col-lg-6">
        <div class="card shadow-sm">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <h2 class="h6 mb-0">Vlaga</h2>
              <span class="badge text-bg-light">{{ bucketLabel }}</span>
            </div>
            <LineChart :labels="labels" :datasets="humDatasets" y-label="%" />
          </div>
        </div>
      </div>
    </div>

    <div class="card shadow-sm mt-3">
      <div class="card-body">
        <div class="d-flex justify-content-between align-items-center">
          <h2 class="h6 mb-0">Nedavna mjerenja</h2>
          <div class="small text-muted">{{ readings.length }} points</div>
        </div>

        <div class="table-responsive mt-2">
          <table class="table table-sm align-middle">
            <thead>
              <tr>
                <th>Vrijeme</th>
                <th class="text-end">Temperatura (°C)</th>
                <th class="text-end">Vlaga (%)</th>
                <th v-if="bucket !== 'raw'" class="text-end">Samples</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in readings.slice(-15).reverse()" :key="r.at">
                <td>{{ fmtDateVrijeme(r.at) }}</td>
                <td class="text-end">{{ r.temperature.toFixed(2) }}</td>
                <td class="text-end">{{ r.humidity.toFixed(2) }}</td>
                <td v-if="bucket !== 'raw'" class="text-end">{{ r.count }}</td>
              </tr>
              <tr v-if="readings.length === 0">
                <td colspan="4" class="text-muted">No data in selected range.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="small text-muted mt-3">
      Tip: use “Satni prosjek” for 7 days, and “Dnevni prosjek” for 30 days to keep charts readable.
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, computed } from 'vue'
import dayjs from 'dayjs'
import { api } from '../api/http'
import LineChart from '../components/LineChart.vue'
import { fmtDateTime } from '../utils/format'

const devices = ref([])
const deviceId = ref('')
const preset = ref('7')
const bucket = ref('hour')
const from = ref(dayjs().subtract(7, 'day').toISOString())
const to = ref(dayjs().toISOString())

const readings = ref([])
const latest = ref(null)
const stats = ref(null)
const loading = ref(false)
const error = ref('')

const bucketLabel = computed(() => bucket.value === 'raw' ? 'Raw' : bucket.value === 'hour' ? 'Satno' : 'Dnevno')

const labels = computed(() => readings.value.map(r => fmtDateTime(r.at)))
const tempDatasets = computed(() => [{ label: 'Temperatura', data: readings.value.map(r => r.temperature) }])
const humDatasets = computed(() => [{ label: 'Vlaga', data: readings.value.map(r => r.humidity) }])

function applyPreset() {
  const days = parseInt(preset.value, 10)
  from.value = dayjs().subtract(days, 'day').toISOString()
  to.value = dayjs().toISOString()
  // sensible default buckets
  if (days <= 1) bucket.value = 'raw'
  if (days === 7) bucket.value = 'hour'
  if (days >= 30) bucket.value = 'day'
  reloadAll()
}

async function loadUređajs() {
  const { data } = await api.get('/api/public/devices')
  devices.value = data.devices
  if (!deviceId.value && devices.value.length) deviceId.value = devices.value[0]._id
}

async function loadZadnjeMjerenje() {
  if (!deviceId.value) return
  const { data } = await api.get('/api/public/latest', { params: { deviceId: deviceId.value } })
  latest.value = data.latest
}

async function loadReadings() {
  if (!deviceId.value) return
  const { data } = await api.get('/api/public/readings', {
    params: { deviceId: deviceId.value, from: from.value, to: to.value, bucket: bucket.value, limit: 4000 }
  })
  readings.value = (data.readings || []).map(r => ({ ...r, at: r.at || r._id }))
}

async function loadSummary() {
  if (!deviceId.value) return
  const { data } = await api.get('/api/public/summary', { params: { deviceId: deviceId.value, from: from.value, to: to.value } })
  stats.value = data.stats
}

async function reloadAll() {
  error.value = ''
  loading.value = true
  try {
    await Promise.all([loadZadnjeMjerenje(), loadReadings(), loadSummary()])
  } catch (e) {
    error.value = e?.response?.data?.error || e.message || 'Neuspjelo učitavanje podataka'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  loading.value = true
  try {
    await loadUređajs()
    applyPreset()
  } catch (e) {
    error.value = e?.response?.data?.error || e.message || 'Neuspjelo učitavanje popisa uređaja'
  } finally {
    loading.value = false
  }
})
</script>
