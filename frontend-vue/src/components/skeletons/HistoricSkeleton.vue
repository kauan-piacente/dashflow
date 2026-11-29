<template>
  <div aria-busy="true" aria-label="Carregando histórico de planilhas">
    <span class="sr-only">Carregando histórico de planilhas...</span>

    <!-- Skeleton Desktop (Tabela) -->
    <div class="hidden overflow-hidden rounded-2xl border border-[#dfe7e1] bg-white shadow-[0_10px_35px_rgba(40,75,99,0.06)] md:block">
      <div class="grid grid-cols-12 gap-4 bg-[#f7f8f3] px-5 py-3.5">
        <div class="col-span-4 skeleton h-3.5 w-28"></div>
        <div class="col-span-2 skeleton h-3.5 w-20"></div>
        <div class="col-span-2 mx-auto skeleton h-3.5 w-16"></div>
        <div class="col-span-2 mx-auto skeleton h-3.5 w-24"></div>
        <div class="col-span-2 ml-auto skeleton h-3.5 w-16"></div>
      </div>
      <div class="divide-y divide-[#edf0ed]">
        <div v-for="i in 5" :key="i" class="grid grid-cols-12 items-center gap-4 px-5 py-4">
          <div class="col-span-4 space-y-2">
            <div class="skeleton h-4 w-48"></div>
            <div class="skeleton h-3 w-64 max-w-full"></div>
          </div>
          <div class="col-span-2">
            <div class="skeleton h-3.5 w-28"></div>
          </div>
          <div class="col-span-2 flex justify-center">
            <div class="skeleton h-5 w-24 rounded-full"></div>
          </div>
          <div class="col-span-2 flex justify-center">
            <div class="skeleton h-4 w-16"></div>
          </div>
          <div class="col-span-2 flex justify-end gap-2">
            <div class="skeleton h-7 w-20 rounded-full"></div>
            <div class="skeleton h-7 w-16 rounded-full"></div>
            <div class="skeleton h-7 w-16 rounded-full"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Skeleton Mobile (Cards) -->
    <div class="space-y-3 md:hidden">
      <div
        v-for="i in 3"
        :key="i"
        class="rounded-2xl border border-[#dfe7e1] bg-white p-4 shadow-sm"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="space-y-2 flex-1">
            <div class="skeleton h-4 w-44"></div>
            <div class="skeleton h-3 w-28"></div>
          </div>
          <div class="skeleton h-5 w-20 rounded-full"></div>
        </div>
        <div class="mt-3 skeleton h-3 w-full"></div>
        <div class="mt-4 flex gap-2">
          <div class="skeleton h-9 flex-1 rounded-full"></div>
          <div class="skeleton h-9 flex-1 rounded-full"></div>
          <div class="skeleton h-9 w-20 rounded-full"></div>
        </div>
      </div>
    </div>
  </div>
</template>
