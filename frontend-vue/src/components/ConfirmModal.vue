<script setup>
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { useUiStore } from '../stores/uiStore'

const uiStore = useUiStore()
const botaoCancelar = ref(null)
const botaoConfirmar = ref(null)
let elementoAnterior = null

const estilosVariante = computed(() => {
  const v = uiStore.modal.variante
  if (v === 'danger') {
    return {
      iconeBg: 'bg-red-50 text-red-600 border-red-200',
      botao: 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500',
    }
  }
  if (v === 'warning') {
    return {
      iconeBg: 'bg-amber-50 text-amber-700 border-amber-200',
      botao: 'bg-[#284b50] text-white hover:bg-[#1f3d42] focus-visible:ring-[#284b50]',
    }
  }
  return {
    iconeBg: 'bg-[#e8efea] text-[#284b50] border-[#cfe0d7]',
    botao: 'bg-[#284b50] text-white hover:bg-[#1f3d42] focus-visible:ring-[#284b50]',
  }
})

function aoPressionarTecla(event) {
  if (!uiStore.modal.aberto) return
  if (event.key === 'Escape') {
    event.preventDefault()
    uiStore.responderModal(false)
    return
  }
  if (event.key === 'Tab') {
    const focaveis = [botaoCancelar.value, botaoConfirmar.value].filter(Boolean)
    if (focaveis.length < 2) return
    const idx = focaveis.indexOf(document.activeElement)
    event.preventDefault()
    if (event.shiftKey) {
      focaveis[idx <= 0 ? focaveis.length - 1 : idx - 1].focus()
    } else {
      focaveis[idx === -1 || idx >= focaveis.length - 1 ? 0 : idx + 1].focus()
    }
  }
}

watch(
  () => uiStore.modal.aberto,
  async (aberto) => {
    if (aberto) {
      elementoAnterior = document.activeElement
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', aoPressionarTecla)
      await nextTick()
      if (uiStore.modal.variante === 'danger') {
        botaoCancelar.value?.focus()
      } else {
        botaoConfirmar.value?.focus()
      }
    } else {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', aoPressionarTecla)
      if (elementoAnterior && typeof elementoAnterior.focus === 'function') {
        elementoAnterior.focus()
      }
      elementoAnterior = null
    }
  }
)

onUnmounted(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', aoPressionarTecla)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="uiStore.modal.aberto"
        class="fixed inset-0 z-50 flex items-end justify-center bg-[#182e32]/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        @click.self="uiStore.responderModal(false)"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="df-modal-titulo"
          aria-describedby="df-modal-mensagem"
          class="modal-panel w-full max-w-md rounded-t-2xl border border-[#dfe7e1] bg-white p-6 shadow-[0_24px_60px_rgba(24,46,50,0.22)] sm:rounded-2xl sm:p-7"
        >
          <div class="flex items-start gap-4">
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
              :class="estilosVariante.iconeBg"
              aria-hidden="true"
            >
              <svg v-if="uiStore.modal.variante === 'danger'" class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M5.07 19h13.86c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.34 16c-.77 1.33.19 3 1.73 3z" />
              </svg>
              <svg v-else-if="uiStore.modal.variante === 'warning'" class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <svg v-else class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>

            <div class="min-w-0 flex-1">
              <h2 id="df-modal-titulo" class="text-lg font-bold text-[#233f47]">
                {{ uiStore.modal.titulo }}
              </h2>
              <p id="df-modal-mensagem" class="mt-1.5 text-sm leading-relaxed text-[#557174]">
                {{ uiStore.modal.mensagem }}
              </p>
              <p
                v-if="uiStore.modal.detalhe"
                class="mt-3 rounded-lg border border-[#edf0ed] bg-[#f7f8f3] px-3 py-2 text-xs text-[#557174]"
              >
                {{ uiStore.modal.detalhe }}
              </p>
            </div>
          </div>

          <div class="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              ref="botaoCancelar"
              type="button"
              @click="uiStore.responderModal(false)"
              class="min-h-11 w-full cursor-pointer rounded-xl border border-[#d4dfda] bg-white px-5 py-2.5 text-sm font-semibold text-[#557174] transition hover:bg-[#f7f8f3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#638b89] sm:w-auto"
            >
              {{ uiStore.modal.textoCancelar }}
            </button>
            <button
              ref="botaoConfirmar"
              type="button"
              @click="uiStore.responderModal(true)"
              class="min-h-11 w-full cursor-pointer rounded-xl px-5 py-2.5 text-sm font-bold shadow-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 sm:w-auto"
              :class="estilosVariante.botao"
            >
              {{ uiStore.modal.textoConfirmar }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
