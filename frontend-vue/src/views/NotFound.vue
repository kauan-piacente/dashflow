<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const destinoPrincipal = computed(() => (authStore.autenticado ? '/dashboard' : '/'))

const linksRapidos = computed(() =>
  authStore.autenticado
    ? [
        { to: '/dashboard', label: 'Dashboard' },
        { to: '/upload', label: 'Upload' },
        { to: '/insights', label: 'Insights' },
        { to: '/historic', label: 'Histórico' },
      ]
    : [
        { to: '/', label: 'Início' },
        { to: '/login', label: 'Entrar' },
        { to: '/register', label: 'Criar conta' },
      ]
)

function voltar() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push(destinoPrincipal.value)
  }
}
</script>

<template>
  <main class="flex min-h-dvh flex-col bg-[#f7f8f3] text-[#233f47]">
    <header class="border-b border-[#dfe7e1] bg-[#f7f8f3]/95 px-5 py-4 sm:px-10">
      <div class="mx-auto flex max-w-5xl items-center justify-between">
        <RouterLink
          class="font-baloo text-2xl font-extrabold leading-none tracking-tight text-[#284b50] no-underline sm:text-3xl"
          :to="destinoPrincipal"
        >
          Dashflow
        </RouterLink>
      </div>
    </header>

    <section class="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
      <div
        class="w-full max-w-lg rounded-2xl border border-[#dfe7e1] bg-white p-6 text-center shadow-[0_18px_50px_rgba(40,75,80,0.08)] sm:p-10"
      >
        <div
          class="mx-auto inline-flex items-center gap-2 rounded-full border border-[#dfe7e1] bg-[#f7f8f3] px-3.5 py-1 text-xs font-bold tracking-[0.14em] text-[#6b8b8a]"
        >
          ERRO 404
        </div>

        <p class="font-baloo mt-4 text-6xl font-extrabold leading-none tracking-tight text-[#284b50] sm:text-7xl">
          404
        </p>

        <h1 class="mt-2 text-xl font-bold text-[#233f47] sm:text-2xl">
          Página não encontrada
        </h1>

        <p class="mt-2.5 text-sm leading-relaxed text-[#6c7e7d]">
          O endereço que você tentou acessar não existe, foi removido ou mudou de lugar.
        </p>

        <p
          class="mt-4 inline-block max-w-full truncate rounded-lg border border-[#edf0ed] bg-[#f7f8f3] px-3 py-1.5 font-mono text-xs text-[#557174]"
          :title="route.fullPath"
        >
          {{ route.fullPath }}
        </p>

        <div class="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            @click="voltar"
            class="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-[#d4dfda] bg-white px-5 py-2.5 text-sm font-semibold text-[#557174] transition hover:bg-[#f7f8f3]"
          >
            ← Voltar
          </button>

          <RouterLink
            :to="destinoPrincipal"
            class="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#284b50] px-6 py-2.5 text-sm font-bold text-white no-underline transition hover:bg-[#1f3d42]"
          >
            {{ authStore.autenticado ? 'Ir para o Dashboard →' : 'Voltar para a Home →' }}
          </RouterLink>
        </div>

        <div class="mt-7 border-t border-[#edf0ed] pt-5">
          <p class="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#8a9e9c]">
            Atalhos úteis
          </p>
          <div class="flex flex-wrap items-center justify-center gap-2">
            <RouterLink
              v-for="item in linksRapidos"
              :key="item.to"
              :to="item.to"
              class="rounded-full bg-[#f7f8f3] px-3.5 py-1.5 text-xs font-semibold text-[#284b50] no-underline transition hover:bg-[#e8efea]"
            >
              {{ item.label }}
            </RouterLink>
          </div>
        </div>
      </div>
    </section>
  </main>
</template>
