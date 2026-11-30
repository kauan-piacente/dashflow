<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import { useUiStore } from '../stores/uiStore'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const uiStore = useUiStore()

const menuAberto = ref(false)
const headerRef = ref(null)

const links = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/upload', label: 'Upload' },
  { to: '/insights', label: 'Insights' },
  { to: '/historic', label: 'Histórico' },
  { to: '/profile', label: 'Perfil' },
]

watch(
  () => route.fullPath,
  () => {
    menuAberto.value = false
  }
)

function aoTeclar(event) {
  if (event.key === 'Escape' && menuAberto.value) {
    menuAberto.value = false
  }
}

function aoClicarFora(event) {
  if (menuAberto.value && headerRef.value && !headerRef.value.contains(event.target)) {
    menuAberto.value = false
  }
}

onMounted(() => {
  window.addEventListener('keydown', aoTeclar)
  document.addEventListener('click', aoClicarFora)
})

onUnmounted(() => {
  window.removeEventListener('keydown', aoTeclar)
  document.removeEventListener('click', aoClicarFora)
})

async function handleLogout() {
  menuAberto.value = false
  const confirmado = await uiStore.confirmar({
    titulo: 'Sair da conta',
    mensagem: 'Deseja realmente encerrar sua sessão neste dispositivo?',
    textoConfirmar: 'Sair',
    textoCancelar: 'Continuar conectado',
    variante: 'warning',
  })
  if (!confirmado) return

  authStore.logout()
  uiStore.mostrarToast({
    tipo: 'info',
    mensagem: 'Sua sessão foi encerrada com segurança.',
  })
  router.push('/login')
}
</script>

<template>
  <header
    ref="headerRef"
    class="sticky top-0 z-30 w-full border-b border-[#dfe7e1]/80 bg-white/90 px-4 py-3.5 backdrop-blur-md sm:px-8 sm:py-4"
  >
    <div class="mx-auto flex max-w-6xl items-center justify-between gap-4">
      <!-- Logo -->
      <RouterLink
        class="font-baloo text-3xl font-extrabold leading-none tracking-tight text-[#284b50] no-underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] sm:text-4xl"
        to="/dashboard"
      >
        Dashflow
      </RouterLink>

      <!-- Navegação Desktop -->
      <nav
        aria-label="Navegação do aplicativo"
        class="hidden items-center gap-1 rounded-full border border-[#dfe7e1] bg-white px-1.5 py-1.5 shadow-[0_4px_20px_rgba(40,75,80,0.06)] md:flex"
      >
        <RouterLink
          v-for="item in links"
          :key="item.to"
          :to="item.to"
          active-class="!bg-[#284b50] !text-white"
          class="rounded-full px-4 py-2 text-sm font-medium text-[#233f47] no-underline transition-all hover:bg-[#f7f8f3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] lg:px-5"
        >
          {{ item.label }}
        </RouterLink>

        <button
          type="button"
          @click="handleLogout"
          class="cursor-pointer rounded-full px-4 py-2 text-sm font-medium text-[#233f47] transition-all hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 lg:px-5"
        >
          Sair
        </button>
      </nav>

      <!-- Ações Mobile (Topo) -->
      <div class="flex items-center gap-2 md:hidden">
        <span class="hidden max-w-28 truncate text-xs font-semibold text-[#557174] sm:inline">
          {{ authStore.nomeUsuario }}
        </span>
        <button
          type="button"
          @click="menuAberto = !menuAberto"
          class="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#dfe7e1] bg-white text-[#284b50] transition hover:bg-[#f7f8f3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50]"
          :aria-expanded="menuAberto"
          aria-label="Alternar menu"
        >
          <svg v-if="!menuAberto" class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          <svg v-else class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>

    <!-- Gaveta Mobile (Dropdown) -->
    <nav
      v-if="menuAberto"
      aria-label="Menu da conta mobile"
      class="mx-auto mt-3 flex max-w-6xl flex-col gap-2 rounded-2xl border border-[#dfe7e1] bg-white p-3 shadow-lg md:hidden"
    >
      <div class="border-b border-[#edf0ed] px-2 pb-2 text-xs text-[#557174]">
        Conectado como <strong class="text-[#284b50]">{{ authStore.nomeUsuario }}</strong>
      </div>
      <button
        type="button"
        @click="handleLogout"
        class="cursor-pointer rounded-xl px-4 py-2.5 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
      >
        Sair da conta
      </button>
    </nav>
  </header>

  <!-- Barra de Navegação Inferior Fixa (Mobile) -->
  <nav
    aria-label="Navegação mobile inferior"
    class="fixed inset-x-0 bottom-0 z-30 border-t border-[#dfe7e1] bg-white/95 px-2 pb-[calc(env(safe-area-inset-bottom)+0.35rem)] pt-1.5 backdrop-blur-md md:hidden"
  >
    <div class="mx-auto flex max-w-md items-center justify-around gap-1">
      <RouterLink to="/dashboard" v-slot="{ isActive }" custom>
        <a
          href="/dashboard"
          :aria-current="isActive ? 'page' : undefined"
          @click.prevent="router.push('/dashboard')"
          class="flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold no-underline transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50]"
          :class="isActive ? 'bg-[#e8efea] text-[#284b50]' : 'text-[#557174] hover:text-[#284b50]'"
        >
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
          <span>Dashboard</span>
        </a>
      </RouterLink>

      <RouterLink to="/upload" v-slot="{ isActive }" custom>
        <a
          href="/upload"
          :aria-current="isActive ? 'page' : undefined"
          @click.prevent="router.push('/upload')"
          class="flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold no-underline transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50]"
          :class="isActive ? 'bg-[#e8efea] text-[#284b50]' : 'text-[#557174] hover:text-[#284b50]'"
        >
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <span>Upload</span>
        </a>
      </RouterLink>

      <RouterLink to="/insights" v-slot="{ isActive }" custom>
        <a
          href="/insights"
          :aria-current="isActive ? 'page' : undefined"
          @click.prevent="router.push('/insights')"
          class="flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold no-underline transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50]"
          :class="isActive ? 'bg-[#e8efea] text-[#284b50]' : 'text-[#557174] hover:text-[#284b50]'"
        >
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <span>Insights</span>
        </a>
      </RouterLink>

      <RouterLink to="/historic" v-slot="{ isActive }" custom>
        <a
          href="/historic"
          :aria-current="isActive ? 'page' : undefined"
          @click.prevent="router.push('/historic')"
          class="flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold no-underline transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50]"
          :class="isActive ? 'bg-[#e8efea] text-[#284b50]' : 'text-[#557174] hover:text-[#284b50]'"
        >
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Histórico</span>
        </a>
      </RouterLink>

      <RouterLink to="/profile" v-slot="{ isActive }" custom>
        <a
          href="/profile"
          :aria-current="isActive ? 'page' : undefined"
          @click.prevent="router.push('/profile')"
          class="flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold no-underline transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50]"
          :class="isActive ? 'bg-[#e8efea] text-[#284b50]' : 'text-[#557174] hover:text-[#284b50]'"
        >
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <span>Perfil</span>
        </a>
      </RouterLink>
    </div>
  </nav>
</template>
