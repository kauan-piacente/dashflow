<template>
  <div class="flex flex-col gap-6" aria-busy="true" aria-label="Carregando dados do perfil">
    <span class="sr-only">Carregando dados do perfil...</span>

    <div class="w-full rounded-2xl border border-[#dfe7e1] bg-white p-6 shadow-[0_18px_50px_rgba(40,75,80,0.08)] sm:p-8">
      <div class="mb-6 flex items-start justify-between gap-4">
        <div class="space-y-2">
          <div class="skeleton h-3 w-28"></div>
          <div class="skeleton h-7 w-44"></div>
          <div class="skeleton h-3.5 w-60 max-w-full"></div>
        </div>
        <div class="skeleton h-6 w-16 rounded-full"></div>
      </div>

      <div class="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
        <div class="space-y-2 sm:col-span-2">
          <div class="skeleton h-3 w-16"></div>
          <div class="skeleton h-11 w-full rounded-lg"></div>
        </div>
        <div class="space-y-2">
          <div class="skeleton h-3 w-20"></div>
          <div class="skeleton h-11 w-full rounded-lg"></div>
        </div>
        <div class="space-y-2">
          <div class="skeleton h-3 w-16"></div>
          <div class="skeleton h-11 w-full rounded-lg"></div>
        </div>
      </div>

      <div class="skeleton mt-6 h-11 w-full rounded-lg"></div>
    </div>

    <div class="w-full rounded-2xl border border-[#dfe7e1] bg-white p-6 shadow-[0_18px_50px_rgba(40,75,80,0.08)] sm:p-8">
      <div class="mb-6 space-y-2">
        <div class="skeleton h-3 w-24"></div>
        <div class="skeleton h-7 w-36"></div>
        <div class="skeleton h-3.5 w-56 max-w-full"></div>
      </div>
      <div class="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
        <div class="space-y-2 sm:col-span-2">
          <div class="skeleton h-3 w-24"></div>
          <div class="skeleton h-11 w-full rounded-lg"></div>
        </div>
        <div class="space-y-2">
          <div class="skeleton h-3 w-24"></div>
          <div class="skeleton h-11 w-full rounded-lg"></div>
        </div>
        <div class="space-y-2">
          <div class="skeleton h-3 w-32"></div>
          <div class="skeleton h-11 w-full rounded-lg"></div>
        </div>
      </div>
      <div class="skeleton mt-6 h-11 w-full rounded-lg"></div>
    </div>
  </div>
</template>
