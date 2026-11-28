<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import { useAnalyticsStore } from '../stores/analyticsStore'
import { useUploadStore } from '../stores/uploadStore'

const router = useRouter()
const authStore = useAuthStore()
const analyticsStore = useAnalyticsStore()
const uploadStore = useUploadStore()

const menuAberto = ref(false)

const handleLogout = () => {
  authStore.logout()
  analyticsStore.limpar()
  uploadStore.limparArquivo()
  router.push('/login')
}
</script>

<template>
  <header class="w-full bg-transparent px-6 py-6 sm:px-10 sm:py-8">
    <div class="mx-auto flex max-w-6xl items-center justify-between gap-4">
      <!-- Logo (Left) -->
      <RouterLink
        class="font-baloo text-4xl font-extrabold tracking-tight text-[#284b63] no-underline"
        to="/dashboard"
      >
        Dashflow
      </RouterLink>

      <!-- Navigation Pill (Desktop) -->
      <nav
        class="hidden items-center gap-1 rounded-full border border-[#d9d9d9]/60 bg-[#FFFFFF] px-1.5 py-1.5 shadow-[0_4px_20px_rgba(40,75,80,0.06)] md:flex"
      >
        <RouterLink
          to="/dashboard"
          active-class="!bg-[#284b50] !text-white"
          class="nav-link rounded-full px-5 py-2 text-sm font-medium text-[#353535] transition-all hover:bg-[#F7F8F3]"
        >
          Dashboard
        </RouterLink>
        <RouterLink
          to="/upload"
          active-class="!bg-[#284b50] !text-white"
          class="nav-link rounded-full px-5 py-2 text-sm font-medium text-[#353535] transition-all hover:bg-[#F7F8F3]"
        >
          Upload
        </RouterLink>
        <RouterLink
          to="/insights"
          active-class="!bg-[#284b50] !text-white"
          class="nav-link rounded-full px-5 py-2 text-sm font-medium text-[#353535] transition-all hover:bg-[#F7F8F3]"
        >
          Insights
        </RouterLink>
        <RouterLink
          to="/historic"
          active-class="!bg-[#284b50] !text-white"
          class="nav-link rounded-full px-5 py-2 text-sm font-medium text-[#353535] transition-all hover:bg-[#F7F8F3]"
        >
          Histórico
        </RouterLink>
        <RouterLink
          to="/profile"
          active-class="!bg-[#284b50] !text-white"
          class="nav-link rounded-full px-5 py-2 text-sm font-medium text-[#353535] transition-all hover:bg-[#F7F8F3]"
        >
          Perfil
        </RouterLink>

        <button
          @click="handleLogout"
          class="cursor-pointer rounded-full px-5 py-2 text-sm font-medium text-[#353535] transition-all hover:bg-red-50 hover:text-red-600"
        >
          Sair
        </button>
      </nav>

      <!-- Mobile menu button -->
      <button
        type="button"
        @click="menuAberto = !menuAberto"
        class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#dfe7e1] bg-white text-[#284b50] md:hidden"
        aria-label="Abrir menu"
      >
        <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
    </div>

    <!-- Mobile nav dropdown -->
    <nav
      v-if="menuAberto"
      class="mx-auto mt-4 flex max-w-6xl flex-col gap-1 rounded-2xl border border-[#dfe7e1] bg-white p-3 shadow-sm md:hidden"
    >
      <RouterLink
        to="/dashboard"
        @click="menuAberto = false"
        active-class="bg-[#284b50] text-white"
        class="rounded-xl px-4 py-2 text-sm font-medium text-[#353535]"
      >
        Dashboard
      </RouterLink>
      <RouterLink
        to="/upload"
        @click="menuAberto = false"
        active-class="bg-[#284b50] text-white"
        class="rounded-xl px-4 py-2 text-sm font-medium text-[#353535]"
      >
        Upload
      </RouterLink>
      <RouterLink
        to="/insights"
        @click="menuAberto = false"
        active-class="bg-[#284b50] text-white"
        class="rounded-xl px-4 py-2 text-sm font-medium text-[#353535]"
      >
        Insights
      </RouterLink>
      <RouterLink
        to="/historic"
        @click="menuAberto = false"
        active-class="bg-[#284b50] text-white"
        class="rounded-xl px-4 py-2 text-sm font-medium text-[#353535]"
      >
        Histórico
      </RouterLink>
      <RouterLink
        to="/profile"
        @click="menuAberto = false"
        active-class="bg-[#284b50] text-white"
        class="rounded-xl px-4 py-2 text-sm font-medium text-[#353535]"
      >
        Perfil
      </RouterLink>
      <button
        type="button"
        @click="handleLogout"
        class="rounded-xl px-4 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
      >
        Sair
      </button>
    </nav>
  </header>
</template>
