<template>
  <div class="shell">
    <header>
      <div>
        <h1>Nadzorna ploča mikroklime</h1>
      </div>
    </header>

    <main>
      <CurrentValues />

      <HistoryChart />
    </main>
  </div>
</template>

<script setup>
import CurrentValues from "./components/CurrentValues.vue";
import HistoryChart from "./components/HistoryChart.vue";
</script>
