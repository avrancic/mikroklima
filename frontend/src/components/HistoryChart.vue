<template>
  <section class="card">
    <div class="card-header">
      <div class="card-title">Povijest mjerenja</div>
      <div class="card-meta">
        Prikaz podataka za dan, tjedan, mjesec ili prilagođeni raspon (dnevni prosjeci)
      </div>
    </div>

    <!-- Gumbi za odabir tipa prikaza -->
    <div class="range-switch">
      <button
        class="range-btn"
        :class="{ active: activeRange === 'day' }"
        @click="setRange('day')"
      >
        Danas
      </button>
      <button
        class="range-btn"
        :class="{ active: activeRange === 'week' }"
        @click="setRange('week')"
      >
        Tjedan dana
      </button>
      <button
        class="range-btn"
        :class="{ active: activeRange === 'month' }"
        @click="setRange('month')"
      >
        Mjesec dana
      </button>
      <button
        class="range-btn"
        :class="{ active: activeRange === 'custom' }"
        @click="setRange('custom')"
      >
        Prilagođeno
      </button>
    </div>

    <!-- Custom datepicker (prikazuje se samo kod 'Prilagođeno', ali je uvijek u DOM-u) -->
    <div v-show="activeRange === 'custom'" class="filters">
      <span>Raspon datuma (maks. 30 dana):</span>

      <label>
        Od
        <input
          ref="fromInput"
          type="text"
          placeholder="Odaberite datum"
        />
      </label>
      <label>
        Do
        <input
          ref="toInput"
          type="text"
          placeholder="Odaberite datum"
        />
      </label>

      <button @click="applyRange">Primijeni</button>
      <button @click="resetCustom">Resetiraj</button>
    </div>

    <div
      v-if="rangeError"
      class="muted"
      style="color: #b91c1c; margin-top: -0.3rem; margin-bottom: 0.4rem;"
    >
      {{ rangeError }}
    </div>

    <div v-if="loading" class="muted">Učitavanje povijesti…</div>
    <div v-else-if="error" class="muted">Greška: {{ error }}</div>
    <div v-else-if="!filteredMeasurements.length" class="muted">
      Nema mjerenja za odabrani prikaz.
    </div>

    <div v-else class="chart-grid">
      <div>
        <div class="card-meta" style="margin-bottom: 0.25rem;">
          Temperatura (°C)
        </div>
        <div class="chart-canvas-container">
          <canvas ref="tempCanvas"></canvas>
        </div>
      </div>
      <div>
        <div class="card-meta" style="margin-bottom: 0.25rem;">
          Relativna vlaga (%)
        </div>
        <div class="chart-canvas-container">
          <canvas ref="humCanvas"></canvas>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from "vue";
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  Tooltip,
  Legend,
  CategoryScale,
  Filler,
} from "chart.js";
import api from "../services/api";

import flatpickr from "flatpickr";
import "flatpickr/dist/flatpickr.css";
import { Croatian } from "flatpickr/dist/l10n/hr.js";

// registracija Chart.js komponenti
Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  Tooltip,
  Legend,
  CategoryScale,
  Filler
);

// canvas refovi
const tempCanvas = ref(null);
const humCanvas = ref(null);
const tempChart = ref(null);
const humChart = ref(null);

// svi podaci iz baze + filtrirani podaci za odabrani range
const allMeasurements = ref([]);
const filteredMeasurements = ref([]);

const loading = ref(false);
const error = ref("");
const rangeError = ref("");

// "day" | "week" | "month" | "custom"
const activeRange = ref("day");

// custom raspon (Date objekti)
const customFrom = ref(null);
const customTo = ref(null);

// flatpickr refovi i instance
const fromInput = ref(null);
const toInput = ref(null);
let fromPicker = null;
let toPicker = null;

// helperi za datume
const startOfDay = (d) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
const endOfDay = (d) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

const isSameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

const daysAgo = (base, days) =>
  new Date(base.getTime() - days * 24 * 60 * 60 * 1000);

const initDatePickers = () => {
  if (!fromPicker && fromInput.value) {
    fromPicker = flatpickr(fromInput.value, {
      locale: Croatian,
      dateFormat: "d.m.Y",
      onChange: (selectedDates) => {
        customFrom.value = selectedDates[0] || null;
      },
    });
  }

  if (!toPicker && toInput.value) {
    toPicker = flatpickr(toInput.value, {
      locale: Croatian,
      dateFormat: "d.m.Y",
      onChange: (selectedDates) => {
        customTo.value = selectedDates[0] || null;
      },
    });
  }
};

const destroyCharts = () => {
  if (tempChart.value) {
    tempChart.value.destroy();
    tempChart.value = null;
  }
  if (humChart.value) {
    humChart.value.destroy();
    humChart.value = null;
  }
};

// filtriranje mjerenja po rangeu (ali još bez prosjeka)
const filterByRange = () => {
  const now = new Date();
  let result = [];

  if (activeRange.value === "day") {
    result = allMeasurements.value.filter((m) => {
      const d = new Date(m.createdAt);
      return isSameDay(d, now);
    });
  } else if (activeRange.value === "week") {
    const fromDate = daysAgo(now, 7);
    result = allMeasurements.value.filter((m) => {
      const d = new Date(m.createdAt);
      return d >= fromDate && d <= now;
    });
  } else if (activeRange.value === "month") {
    const fromDate = daysAgo(now, 30);
    result = allMeasurements.value.filter((m) => {
      const d = new Date(m.createdAt);
      return d >= fromDate && d <= now;
    });
  } else if (activeRange.value === "custom") {
    const fromDate = customFrom.value ? startOfDay(customFrom.value) : null;
    const toDate = customTo.value ? endOfDay(customTo.value) : null;

    if (fromDate && toDate) {
      const diffMs = toDate.getTime() - fromDate.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      if (diffDays > 30) {
        rangeError.value =
          "Maksimalni raspon za prilagođeni odabir je 30 dana.";
        return [];
      }
    }

    result = allMeasurements.value.filter((m) => {
      const d = new Date(m.createdAt);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    });
  }

  return result;
};

// izračun točaka za graf (dnevni prosjeci za sve osim 'day')
const buildChartPoints = (measurements) => {
  const isDailyAggregate =
    activeRange.value === "week" ||
    activeRange.value === "month" ||
    activeRange.value === "custom";

  if (!isDailyAggregate) {
    // Danas: svako mjerenje
    return measurements.map((m) => ({
      createdAt: m.createdAt,
      temperature: m.temperature,
      humidity: m.humidity,
    }));
  }

  // ostalo: agregacija po danu (prosjek)
  const buckets = {};

  measurements.forEach((m) => {
    const d = new Date(m.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(d.getDate()).padStart(2, "0")}`;

    if (!buckets[key]) {
      buckets[key] = {
        sumT: 0,
        sumH: 0,
        count: 0,
        date: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0),
      };
    }

    buckets[key].sumT += m.temperature;
    buckets[key].sumH += m.humidity;
    buckets[key].count += 1;
  });

  const keys = Object.keys(buckets).sort();
  return keys.map((k) => {
    const b = buckets[k];
    return {
      createdAt: b.date.toISOString(),
      temperature: b.sumT / b.count,
      humidity: b.sumH / b.count,
      count: b.count,
    };
  });
};

// glavni apply
const applyRange = async () => {
  destroyCharts();
  rangeError.value = "";

  if (!allMeasurements.value.length) {
    filteredMeasurements.value = [];
    return;
  }

  const base = filterByRange();
  filteredMeasurements.value = base;

  if (!filteredMeasurements.value.length) return;

  await nextTick();
  renderCharts();
};

const setRange = async (range) => {
  activeRange.value = range;
  rangeError.value = "";

  if (range === "custom") {
    await nextTick();
    initDatePickers();
  }

  await applyRange();
};

const resetCustom = async () => {
  customFrom.value = null;
  customTo.value = null;
  rangeError.value = "";
  if (fromPicker) fromPicker.clear();
  if (toPicker) toPicker.clear();
  await applyRange();
};

const loadAllData = async () => {
  try {
    loading.value = true;
    error.value = "";
    const res = await api.get("/measurements"); // backend već limitira na 30 dana
    allMeasurements.value = res.data || [];
  } catch (err) {
    console.error(err);
    error.value = "Neuspješno dohvaćanje povijesnih podataka.";
  } finally {
    loading.value = false;
    await applyRange();
  }
};

const renderCharts = () => {
  if (!tempCanvas.value || !humCanvas.value) {
    console.warn("Canvas refs nisu spremni", {
      tempCanvas: tempCanvas.value,
      humCanvas: humCanvas.value,
    });
    return;
  }

  const isDailyAggregate =
    activeRange.value === "week" ||
    activeRange.value === "month" ||
    activeRange.value === "custom";

  const chartPoints = buildChartPoints(filteredMeasurements.value);
  if (!chartPoints.length) return;

  const labels = chartPoints.map((m) =>
    new Date(m.createdAt).toLocaleString(
      "hr-HR",
      isDailyAggregate
        ? {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          }
        : {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }
    )
  );
  const temps = chartPoints.map((m) => m.temperature);
  const hums = chartPoints.map((m) => m.humidity);

  const tempCtx = tempCanvas.value.getContext("2d");
  const humCtx = humCanvas.value.getContext("2d");

  // zajednički tooltip title (datum/dan)
  const tooltipTitle = (items) => {
    const i = items[0].dataIndex;
    const m = chartPoints[i];
    return new Date(m.createdAt).toLocaleString(
      "hr-HR",
      isDailyAggregate
        ? {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          }
        : {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }
    );
  };

  tempChart.value = new Chart(tempCtx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: isDailyAggregate
            ? "Prosječna dnevna temperatura (°C)"
            : "Temperatura (°C)",
          data: temps,
          tension: 0.35,
          borderWidth: 2.2,
          borderColor: "rgba(239, 68, 68, 1)",
          backgroundColor: "rgba(239, 68, 68, 0.18)",
          fill: true,
          pointRadius: isDailyAggregate ? 3 : 2,
          pointHoverRadius: 5,
          pointHitRadius: 10,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          enabled: true,
          callbacks: {
            title: tooltipTitle,
            label: (ctx) =>
              isDailyAggregate
                ? `${ctx.parsed.y.toFixed(1)} °C (dnevni prosjek)`
                : `${ctx.parsed.y.toFixed(1)} °C`,
          },
        },
      },
      scales: {
        x: {
          ticks: {
            maxRotation: 40,
            minRotation: 0,
            maxTicksLimit: 8,
            color: "#6b7280",
            font: { size: 10 },
          },
          grid: { display: false },
        },
        y: {
          ticks: { color: "#6b7280" },
          grid: { color: "#e5e7eb" },
          title: { display: true, text: "°C" },
        },
      },
    },
  });

  humChart.value = new Chart(humCtx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: isDailyAggregate
            ? "Prosječna dnevna vlaga (%)"
            : "Relativna vlaga (%)",
          data: hums,
          tension: 0.35,
          borderWidth: 2.2,
          borderColor: "rgba(59, 130, 246, 1)",
          backgroundColor: "rgba(59, 130, 246, 0.18)",
          fill: true,
          pointRadius: isDailyAggregate ? 3 : 2,
          pointHoverRadius: 5,
          pointHitRadius: 10,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          enabled: true,
          callbacks: {
            title: tooltipTitle,
            label: (ctx) =>
              isDailyAggregate
                ? `${ctx.parsed.y.toFixed(1)} % (dnevni prosjek)`
                : `${ctx.parsed.y.toFixed(1)} %`,
          },
        },
      },
      scales: {
        x: {
          ticks: {
            maxRotation: 40,
            minRotation: 0,
            maxTicksLimit: 8,
            color: "#6b7280",
            font: { size: 10 },
          },
          grid: { display: false },
        },
        y: {
          ticks: { color: "#6b7280" },
          grid: { color: "#e5e7eb" },
          title: { display: true, text: "%" },
        },
      },
    },
  });
};

onMounted(async () => {
  await nextTick();
  initDatePickers();
  await loadAllData();
});

onUnmounted(() => {
  destroyCharts();
  if (fromPicker) fromPicker.destroy();
  if (toPicker) toPicker.destroy();
});
</script>
