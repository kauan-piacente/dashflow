<template>
  <div aria-busy="true" aria-label="Carregando insights estatísticos">
    <span class="sr-only">Carregando insights estatísticos...</span>

    <!-- Cabeçalho -->
    <div class="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div class="space-y-2">
        <div class="skeleton h-3 w-44"></div>
        <div class="skeleton h-8 w-64"></div>
      </div>
      <div class="skeleton h-9 w-full rounded-full sm:w-64"></div>
    </div>

    <!-- 4 Cards KPI -->
    <div class="mb-10 grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
      <div
        v-for="i in 4"
        :key="i"
        class="rounded-2xl border border-[#d9d9d9] bg-white p-6 shadow-[0_4px_20px_rgba(40,75,80,0.05)]"
      >
        <div class="skeleton h-4 w-28"></div>
        <div class="skeleton mt-4 h-8 w-32"></div>
        <div class="skeleton mt-3 h-3.5 w-36"></div>
      </div>
    </div>

    <!-- Diagnóstico Automático -->
    <div class="mb-10 rounded-2xl border border-[#dfe7e1] bg-[#f7f8f3] p-6 sm:p-8">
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
    <div class="grid gap-8 lg:grid-cols-2">
      <div class="rounded-2xl border border-[#d9d9d9] bg-white p-6 sm:p-8">
        <div class="mb-6 space-y-2">
          <div class="skeleton h-6 w-56"></div>
          <div class="skeleton h-4 w-64 max-w-full"></div>
        </div>
        <div class="space-y-7">
          <div v-for="i in 3" :key="i" class="flex gap-4">
            <div class="skeleton h-12 w-12 shrink-0 rounded-xl sm:h-14 sm:w-14"></div>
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

      <div class="flex flex-col gap-8">
        <div class="rounded-2xl border border-[#d9d9d9] bg-white p-6 sm:p-8">
          <div class="mb-6 space-y-2">
            <div class="skeleton h-6 w-56"></div>
            <div class="skeleton h-4 w-48"></div>
          </div>
          <div class="space-y-5">
            <div v-for="i in 5" :key="i" class="space-y-2">
              <div class="flex justify-between">
                <div class="skeleton h-4 w-36"></div>
                <div class="skeleton h-4 w-12"></div>
              </div>
              <div class="skeleton h-2.5 w-full rounded-full"></div>
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-[#dfe7e1] bg-white p-6 sm:p-8">
          <div class="skeleton h-6 w-52"></div>
          <div class="skeleton mt-2 h-4 w-64 max-w-full"></div>
          <div class="mt-6 flex h-36 items-end gap-3">
            <div v-for="i in 6" :key="i" class="skeleton flex-1" :style="{ height: `${35 + (i * 10)}%` }"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
