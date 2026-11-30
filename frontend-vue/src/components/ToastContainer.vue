<script setup>
import { useUiStore } from '../stores/uiStore'

const uiStore = useUiStore()

function estiloPorTipo(tipo) {
  if (tipo === 'success') {
    return {
      card: 'border-green-200 bg-white text-[#233f47]',
      badge: 'bg-green-100 text-green-700',
    }
  }
  if (tipo === 'error') {
    return {
      card: 'border-red-200 bg-white text-[#233f47]',
      badge: 'bg-red-100 text-red-700',
    }
  }
  if (tipo === 'warning') {
    return {
      card: 'border-amber-200 bg-white text-[#233f47]',
      badge: 'bg-amber-100 text-amber-800',
    }
  }
  return {
    card: 'border-[#cfe0d7] bg-white text-[#233f47]',
    badge: 'bg-[#e8efea] text-[#284b50]',
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      class="pointer-events-none fixed inset-x-3 top-3 z-50 flex flex-col gap-2.5 sm:inset-x-auto sm:right-5 sm:top-5 sm:w-96"
      aria-live="polite"
      aria-atomic="true"
    >
      <TransitionGroup name="toast">
        <div
          v-for="toast in uiStore.toasts"
          :key="toast.id"
          :role="toast.tipo === 'error' ? 'alert' : 'status'"
          class="pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 shadow-[0_12px_32px_rgba(40,75,80,0.14)]"
          :class="estiloPorTipo(toast.tipo).card"
        >
          <span
            class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
            :class="estiloPorTipo(toast.tipo).badge"
            aria-hidden="true"
          >
            <svg v-if="toast.tipo === 'success'" class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M5 13l4 4L19 7" />
            </svg>
            <svg v-else-if="toast.tipo === 'error'" class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M6 18L18 6M6 6l12 12" />
            </svg>
            <svg v-else-if="toast.tipo === 'warning'" class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M12 9v2m0 4h.01" />
            </svg>
            <svg v-else class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M13 16h-1v-4h-1m1-4h.01" />
            </svg>
          </span>

          <div class="min-w-0 flex-1">
            <p v-if="toast.titulo" class="text-xs font-bold text-[#284b50]">{{ toast.titulo }}</p>
            <p class="text-xs leading-relaxed text-[#557174]" :class="toast.titulo ? 'mt-0.5' : 'font-medium text-[#233f47]'">
              {{ toast.mensagem }}
            </p>
          </div>

          <button
            type="button"
            @click="uiStore.removerToast(toast.id)"
            aria-label="Fechar notificação"
            class="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#8a9e9c] transition hover:bg-[#f7f8f3] hover:text-[#284b50]"
          >
            <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>
