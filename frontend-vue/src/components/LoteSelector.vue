<script setup>
defineProps({
  lotes: { type: Array, default: () => [] },
  loteAtualId: { type: [Number, String, null], default: null },
})

const emit = defineEmits(['trocar'])

function aoAlterar(event) {
  const id = Number(event.target.value)
  if (id) emit('trocar', id)
}
</script>

<template>
  <div
    v-if="lotes.length"
    class="inline-flex min-h-11 w-full items-center gap-2 rounded-full border border-[#dfe7e1] bg-white px-4 py-2 text-xs font-semibold text-[#557174] shadow-sm transition focus-within:border-[#284b50] focus-within:ring-2 focus-within:ring-[#284b50]/25 sm:w-auto sm:text-sm"
  >
    <svg class="h-4 w-4 shrink-0 text-[#557174]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" stroke-width="2" />
      <line x1="16" y1="2" x2="16" y2="6" stroke-width="2" />
      <line x1="8" y1="2" x2="8" y2="6" stroke-width="2" />
      <line x1="3" y1="10" x2="21" y2="10" stroke-width="2" />
    </svg>
    <select
      aria-label="Selecionar planilha analisada"
      :value="loteAtualId"
      @change="aoAlterar"
      class="min-w-0 flex-1 cursor-pointer border-0 bg-transparent text-xs font-semibold text-[#284b50] outline-none sm:max-w-56 sm:text-sm"
    >
      <option v-for="lote in lotes" :key="lote.id" :value="lote.id">
        #{{ lote.id }} — {{ lote.arquivoNome }}
      </option>
    </select>
  </div>
</template>
