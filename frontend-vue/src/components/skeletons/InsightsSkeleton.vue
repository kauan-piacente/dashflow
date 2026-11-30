<template>
  <div aria-busy="true" aria-label="Carregando insights estatísticos">
    <span class="sr-only">Carregando insights estatísticos...</span>

    <!-- Cabeçalho -->
    <div class="mb-7 flex flex-col justify-between gap-4 sm:mb-8 sm:flex-row sm:items-end">
      <div class="space-y-2">
        <div class="skeleton h-3 w-44"></div>
        <div class="skeleton h-8 w-64"></div>
      </div>
      <div class="skeleton h-11 w-full rounded-full sm:w-64"></div>
    </div>

    <!-- 4 Cards KPI -->
    <div class="mb-8 grid grid-cols-1 gap-4 sm:mb-10 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
      <div
        v-for="i in 4"
        :key="i"
        class="rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-[0_4px_20px_rgba(40,75,80,0.05)] sm:p-6"
      >
        <div class="skeleton h-4 w-28"></div>
        <div class="skeleton mt-4 h-8 w-32"></div>
        <div class="skeleton mt-3 h-3.5 w-36"></div>
      </div>
    </div>

    <!-- Diagnóstico Automático -->
    <div class="mb-8 rounded-2xl border border-[#dfe7e1] bg-[#f7f8f3] p-5 sm:mb-10 sm:p-8">
      <div class="mb-5 flex items-center justify-between gap-4">
        <div class="space-y-2">
          <div class="skeleton h-6 w-52"></div>
          <div class="skeleton h-3.5 w-72 max-w-full"></div>
        </div>
        <div class="skeleton h-6 w-24 rounded-full"></div>
      </div>
      <div class="grid gap-3 md:grid-cols-2">
        <div
          v-for="i in 4"
          :key="i"
          class="flex items-start gap-3 rounded-xl border border-[#dfe7e1] bg-white p-4"
        >
          <div class="skeleton h-6 w-6 shrink-0 rounded-full"></div>
          <div class="flex-1 space-y-2">
            <div class="skeleton h-3.5 w-full"></div>
            <div class="skeleton h-3.5 w-4/5"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Grid Principal -->
    <div class="grid gap-6 sm:gap-8 lg:grid-cols-2">
      <div class="rounded-2xl border border-[#dfe7e1] bg-white p-5 sm:p-8">
        <div class="mb-6 space-y-2">
          <div class="skeleton h-6 w-56"></div>
          <div class="skeleton h-4 w-64 max-w-full"></div>
        </div>
        <div class="space-y-7">
          <div v-for="i in 3" :key="i" class="flex gap-4">
            <div class="skeleton h-11 w-11 shrink-0 rounded-xl sm:h-14 sm:w-14"></div>
            <div class="flex-1 space-y-2.5">
              <div class="flex justify-between gap-2">
                <div class="skeleton h-5 w-32"></div>
                <div class="skeleton h-6 w-24 rounded-full"></div>
              </div>
              <div class="skeleton h-3.5 w-full"></div>
              <div class="skeleton h-3.5 w-5/6"></div>
              <div class="flex gap-2 pt-1">
                <div class="skeleton h-8 w-36 rounded-lg"></div>
                <div class="skeleton h-8 w-28 rounded-lg"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="flex flex-col gap-6 sm:gap-8">
        <!-- Padrões de Contratação (barras horizontais) -->
        <div class="rounded-2xl border border-[#dfe7e1] bg-white p-5 sm:p-8">
          <div class="mb-6 space-y-2">
            <div class="skeleton h-6 w-56"></div>
            <div class="skeleton h-4 w-48"></div>
          </div>
          <div class="flex h-48 flex-col justify-around">
            <div v-for="i in 5" :key="i" class="flex items-center gap-3">
              <div class="skeleton h-3.5 w-28 shrink-0"></div>
              <div class="skeleton h-3 rounded-full" :style="{ width: `${92 - i * 11}%` }"></div>
            </div>
          </div>
        </div>

        <!-- Evolução Mensal (card escuro) -->
        <div class="rounded-2xl bg-[#284b50]/90 p-5 sm:p-8">
          <div class="h-6 w-52 rounded-lg bg-white/20"></div>
          <div class="mt-2 h-4 w-64 max-w-full rounded-lg bg-white/15"></div>
          <div class="mt-6 flex h-44 items-end gap-3">
            <div
              v-for="i in 6"
              :key="i"
              class="flex-1 rounded-t-md bg-white/20"
              :style="{ height: `${35 + i * 10}%` }"
            ></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Top Clientes + Consultores -->
    <div class="mt-6 grid gap-6 sm:mt-8 sm:gap-8 lg:grid-cols-2">
      <div class="rounded-2xl border border-[#dfe7e1] bg-white p-5 sm:p-6">
        <div class="skeleton h-5 w-48"></div>
        <div class="skeleton mt-2 h-3.5 w-60"></div>
        <div class="mt-4 space-y-3">
          <div v-for="i in 5" :key="i" class="skeleton h-10 w-full"></div>
        </div>
      </div>
      <div class="rounded-2xl border border-[#dfe7e1] bg-white p-5 sm:p-6">
        <div class="skeleton h-5 w-44"></div>
        <div class="mt-4 space-y-3">
          <div v-for="i in 3" :key="i" class="skeleton h-14 w-full rounded-xl"></div>
        </div>
      </div>
    </div>
  </div>
</template>
