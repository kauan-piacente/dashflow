<template>
  <div aria-busy="true" aria-label="Carregando indicadores do dashboard">
    <span class="sr-only">Carregando estatísticas do dashboard...</span>

    <!-- Grid Principal: KPIs + Gráfico Mensal + Serviços -->
    <div class="mb-6 grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12">
      <!-- 4 Cards de Métricas -->
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:col-span-4 lg:grid-cols-1">
        <div
          v-for="i in 4"
          :key="i"
          class="flex items-center justify-between rounded-2xl border border-[#dfe7e1] bg-white p-4 shadow-sm"
        >
          <div class="flex items-center gap-3">
            <div class="skeleton h-11 w-11 shrink-0 rounded-xl sm:h-12 sm:w-12"></div>
            <div class="skeleton h-4 w-32"></div>
          </div>
          <div class="skeleton h-7 w-14"></div>
        </div>
      </div>

      <!-- Card Central: Faturamento Médio + Evolução -->
      <div class="flex min-h-[280px] flex-col justify-between rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-sm sm:min-h-[300px] lg:col-span-4">
        <div class="flex flex-col items-center">
          <div class="skeleton h-5 w-36"></div>
          <div class="skeleton mt-3 h-9 w-40"></div>
          <div class="skeleton mt-2.5 h-3.5 w-48"></div>
        </div>
        <div class="mt-4 space-y-2.5">
          <div class="skeleton h-32 w-full rounded-xl"></div>
          <div class="mx-auto skeleton h-5 w-32 rounded-full"></div>
        </div>
      </div>

      <!-- Card Direita: Serviços mais contratados (gráfico de barras horizontais) -->
      <div class="flex flex-col justify-between rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-sm lg:col-span-4">
        <div class="mx-auto mb-4 skeleton h-5 w-44"></div>
        <div class="flex h-56 flex-col justify-around py-2">
          <div v-for="i in 5" :key="i" class="flex items-center gap-3">
            <div class="skeleton h-3.5 w-24 shrink-0"></div>
            <div class="skeleton h-3.5 rounded-full" :style="{ width: `${95 - i * 12}%` }"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Banner de Insight -->
    <div class="mb-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#dfe7e1] bg-white px-5 py-4 shadow-sm sm:flex-row sm:px-6">
      <div class="skeleton h-4 w-full max-w-xl"></div>
      <div class="skeleton h-7 w-36 shrink-0 rounded-full"></div>
    </div>

    <!-- Seção Inferior: Gráfico de Pizza + Tabela -->
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div class="flex flex-col justify-between rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-sm lg:col-span-5">
        <div class="mb-5 space-y-2">
          <div class="skeleton h-5 w-40"></div>
          <div class="skeleton h-5 w-24"></div>
        </div>
        <div class="flex flex-col-reverse items-center justify-between gap-5 sm:flex-row">
          <div class="w-full space-y-3 sm:w-auto">
            <div v-for="i in 3" :key="i" class="flex items-center gap-2">
              <div class="skeleton h-3 w-3 rounded-sm"></div>
              <div class="skeleton h-3.5 w-36"></div>
            </div>
          </div>
          <div class="skeleton h-36 w-36 shrink-0 rounded-full sm:h-40 sm:w-40"></div>
        </div>
      </div>

      <div class="rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-sm lg:col-span-7">
        <div class="mb-4 grid grid-cols-5 gap-3 border-b border-[#edf0ed] pb-3">
          <div class="skeleton h-3.5 w-20"></div>
          <div class="mx-auto skeleton h-3.5 w-12"></div>
          <div class="mx-auto skeleton h-3.5 w-12"></div>
          <div class="mx-auto skeleton h-3.5 w-12"></div>
          <div class="ml-auto skeleton h-3.5 w-20"></div>
        </div>
        <div class="space-y-4">
          <div v-for="i in 5" :key="i" class="grid grid-cols-5 items-center gap-3">
            <div class="skeleton h-4 w-24"></div>
            <div class="mx-auto skeleton h-4 w-8"></div>
            <div class="mx-auto skeleton h-4 w-8"></div>
            <div class="mx-auto skeleton h-4 w-8"></div>
            <div class="ml-auto skeleton h-4 w-20"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
