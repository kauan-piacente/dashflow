<script setup>
import { useAuthStore } from '../stores/authStore'

const authStore = useAuthStore()
</script>

<template>
  <header class="sticky top-0 z-30 border-b border-[#dfe7e1] bg-[#f7f8f3]/95 px-4 py-4 backdrop-blur sm:px-10 sm:py-5">
    <nav class="mx-auto flex max-w-6xl items-center justify-between gap-3" aria-label="Navegação principal">
      <RouterLink class="font-baloo text-2xl font-bold leading-none tracking-tight text-[#284b50] no-underline sm:text-3xl" to="/">
        Dashflow
      </RouterLink>
      <div class="flex items-center gap-2 sm:gap-5">
        <RouterLink
          class="hidden text-sm font-medium text-[#557174] no-underline transition-colors hover:text-[#284b50] sm:block"
          to="/#servicos"
        >
          Serviços
        </RouterLink>
        <template v-if="authStore.autenticado">
          <RouterLink
            class="inline-flex min-h-10 items-center rounded-lg bg-[#284b50] px-3.5 py-2 text-xs font-semibold text-white no-underline transition-colors hover:bg-[#1f3d42] sm:px-4 sm:text-sm"
            to="/dashboard"
          >
            Ir ao Dashboard →
          </RouterLink>
        </template>
        <template v-else>
          <RouterLink
            class="inline-flex min-h-10 items-center rounded-lg px-3 py-2 text-xs font-semibold text-[#557174] no-underline transition-colors hover:bg-[#e8efea] hover:text-[#284b50] sm:px-4 sm:text-sm"
            to="/login"
          >
            Entrar
          </RouterLink>
          <RouterLink
            class="inline-flex min-h-10 items-center rounded-lg bg-[#284b50] px-3 py-2 text-xs font-semibold text-white no-underline transition-colors hover:bg-[#1f3d42] sm:px-4 sm:text-sm"
            to="/register"
          >
            Criar conta
          </RouterLink>
        </template>
      </div>
    </nav>
  </header>
</template>
