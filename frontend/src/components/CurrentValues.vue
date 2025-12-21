<template>
  <section class="card">
    <div class="card-header">
      <div class="card-title">Trenutna očitanja</div>
      <div class="card-meta">
        <span v-if="lastUpdated">Ažurirano {{ relativeTime }}</span>
        <span v-else>Čekam prvo mjerenje…</span>
      </div>
    </div>

    <div v-if="loading" class="muted">Učitavanje podataka…</div>
    <div v-else-if="error" class="muted">Greška: {{ error }}</div>
    <div
      v-else-if="data"
      class="stat-row"
      style="margin-top: 0.25rem; align-items: flex-end;"
    >
      <div>
        <div class="value-large">
          {{ data.temperature.toFixed(1) }}°C
        </div>
        <div class="muted">Temperatura zraka</div>
      </div>
      <div>
        <div class="value-large">
          {{ data.humidity.toFixed(1) }}%
        </div>
        <div class="muted">Relativna vlaga</div>
      </div>
    </div>
    <div v-else class="muted">Još nema spremljenih mjerenja.</div>

    <div class="status" style="margin-top: 0.75rem; display: flex; justify-content: space-between;">
      <span>
        <span class="badge">
          <span class="badge-dot" />
          Automatsko osvježavanje svakih 30 s
        </span>
      </span>
      <span v-if="data">
        Zadnje mjerenje: {{ new Date(data.createdAt).toLocaleString("hr-HR") }}
      </span>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import api from "../services/api";

const data = ref(null);
const loading = ref(false);
const error = ref("");
const lastUpdated = ref(null);
let intervalId = null;

const fetchLatest = async () => {
  try {
    loading.value = !data.value;
    error.value = "";
    const res = await api.get("/measurements/latest");
    data.value = res.data;
    lastUpdated.value = Date.now();
  } catch (err) {
    console.error(err);
    error.value = "Neuspješno dohvaćanje zadnjeg mjerenja.";
  } finally {
    loading.value = false;
  }
};

const relativeTime = computed(() => {
  if (!lastUpdated.value) return "";
  const diff = Math.floor((Date.now() - lastUpdated.value) / 1000);
  if (diff < 5) return "upravo sada";
  if (diff < 60) return diff + " s ranije";
  const minutes = Math.floor(diff / 60);
  if (minutes < 60) return minutes + " min ranije";
  const hours = Math.floor(minutes / 60);
  return hours + " h ranije";
});

onMounted(() => {
  fetchLatest();
  intervalId = setInterval(fetchLatest, 30000);
});

onUnmounted(() => {
  if (intervalId) clearInterval(intervalId);
});
</script>
