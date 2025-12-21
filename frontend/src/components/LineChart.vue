<template>
  <div class="position-relative" style="min-height: 260px">
    <Line :data="chartData" :options="options" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  TimeScale
} from 'chart.js'

ChartJS.register(Title, Tooltip, Legend, LineElement, PointElement, CategoryScale, LinearScale, TimeScale)

const props = defineProps({
  labels: { type: Array, required: true },
  datasets: { type: Array, required: true }, // [{label, data}]
  yLabel: { type: String, default: '' }
})

const chartData = computed(() => ({
  labels: props.labels,
  datasets: props.datasets
}))

const options = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { position: 'top' },
    title: { display: false }
  },
  scales: {
    y: { title: { display: !!props.yLabel, text: props.yLabel } }
  }
}))
</script>
