<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAnalyticsStore } from '../stores/analyticsStore'

const router = useRouter()
const analyticsStore = useAnalyticsStore()

const excluindoId = ref(null)
const abrindoId = ref(null)
const erroAcao = ref('')

onMounted(() => {
  analyticsStore.carregarLotes()
})

async function abrirLote(id, destino) {
  erroAcao.value = ''
  abrindoId.value = id
  try {
    await analyticsStore.carregarLotePorId(id)
    router.push(destino)
  } catch (e) {
    erroAcao.value = e.message || 'Não foi possível carregar este lote.'
  } finally {
    abrindoId.value = null
  }
}

async function excluirLote(lote) {
  if (!window.confirm(`Deseja realmente excluir o lote #${lote.id} (${lote.arquivoNome})?`)) {
    return
  }
  erroAcao.value = ''
  excluindoId.value = lote.id
  try {
    await analyticsStore.excluirLote(lote.id)
  } catch (e) {
    erroAcao.value = e.message || 'Não foi possível excluir o lote.'
  } finally {
    excluindoId.value = null
  }
}

function formatarData(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function badgeStatus(status) {
  if (status === 'PROCESSADO') return 'border-green-200 bg-green-50 text-green-700'
  if (status === 'ERRO') return 'border-red-200 bg-red-50 text-red-700'
  return 'border-amber-200 bg-amber-50 text-amber-700'
}
</script>

<template>
  <section class="mx-auto w-full max-w-6xl px-6 pb-14 pt-4 sm:px-10">
    <div class="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p class="text-[0.65rem] font-bold tracking-[0.16em] text-[#6b8b8a]">AUDITORIA E LOTES ETL</p>
        <h1 class="mt-1 text-3xl font-extrabold text-[#284b50]">Histórico de Planilhas</h1>
        <p class="mt-1 text-sm text-[#6c7e7d]">
          Acompanhe os envios processados pelo backend Java e analisados pelo Python.
        </p>
      </div>

      <div class="flex items-center gap-3">
        <button
          type="button"
          @click="analyticsStore.carregarLotes()"
          class="cursor-pointer rounded-full border border-[#dfe7e1] bg-white px-4 py-2 text-xs font-semibold text-[#557174] transition hover:bg-[#f7f8f3]"
        >
          Atualizar
        </button>
        <RouterLink
          to="/upload"
          class="rounded-full bg-[#284b50] px-5 py-2 text-xs font-bold text-white no-underline transition hover:bg-[#1f3d42]"
        >
          + Novo Upload
        </RouterLink>
      </div>
    </div>

    <p
      v-if="erroAcao || analyticsStore.erro"
      class="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
    >
      {{ erroAcao || analyticsStore.erro }}
    </p>

    <div
      v-if="analyticsStore.carregandoLotes"
      class="flex flex-col items-center justify-center rounded-2xl border border-[#dfe7e1] bg-white py-16"
    >
      <div class="h-8 w-8 animate-spin rounded-full border-4 border-[#dfe7e1] border-t-[#284b50]"></div>
      <p class="mt-3 text-xs text-[#6c7e7d]">Carregando histórico...</p>
    </div>

    <div
      v-else-if="!analyticsStore.lotes.length"
      class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#c7d6d0] bg-[#f7f8f3] px-6 py-16 text-center"
    >
      <h2 class="text-lg font-bold text-[#284b50]">Nenhum lote registrado</h2>
      <p class="mt-2 max-w-md text-sm text-[#6c7e7d]">
        Assim que você enviar uma planilha, o histórico completo de processamento e análise ficará salvo aqui.
      </p>
      <RouterLink
        to="/upload"
        class="mt-6 rounded-full bg-[#284b50] px-6 py-2.5 text-xs font-bold text-white no-underline transition hover:bg-[#1f3d42]"
      >
        Enviar planilha →
      </RouterLink>
    </div>

    <div
      v-else
      class="overflow-hidden rounded-2xl border border-[#dfe7e1] bg-white shadow-[0_10px_35px_rgba(40,75,99,0.06)]"
    >
      <div class="overflow-x-auto">
        <table class="min-w-full text-left text-xs sm:text-sm">
          <thead class="bg-[#f7f8f3] text-[11px] font-bold uppercase tracking-wide text-[#557174]">
            <tr>
              <th class="px-5 py-3.5">Lote / Arquivo</th>
              <th class="px-5 py-3.5">Enviado em</th>
              <th class="px-5 py-3.5 text-center">Status</th>
              <th class="px-5 py-3.5 text-center">Linhas (Válidas / Total)</th>
              <th class="px-5 py-3.5 text-right">Ações</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#edf0ed]">
            <tr
              v-for="lote in analyticsStore.lotes"
              :key="lote.id"
              class="transition-colors hover:bg-[#fbfcfa]"
            >
              <td class="px-5 py-4">
                <p class="font-bold text-[#284b50]">
                  #{{ lote.id }} — {{ lote.arquivoNome }}
                </p>
                <p v-if="lote.mensagem" class="mt-0.5 text-xs text-[#718281]">{{ lote.mensagem }}</p>
              </td>
              <td class="whitespace-nowrap px-5 py-4 text-xs text-[#557174]">
                {{ formatarData(lote.enviadoEm) }}
              </td>
              <td class="whitespace-nowrap px-5 py-4 text-center">
                <span
                  class="inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                  :class="badgeStatus(lote.status)"
                >
                  {{ lote.status }}
                </span>
              </td>
              <td class="whitespace-nowrap px-5 py-4 text-center text-xs text-[#284b50]">
                <strong class="text-green-700">{{ lote.linhasValidas }}</strong> / {{ lote.totalLinhas }}
                <span v-if="lote.linhasInvalidas > 0" class="block text-[11px] text-amber-700">
                  {{ lote.linhasInvalidas }} inválida(s)
                </span>
              </td>
              <td class="whitespace-nowrap px-5 py-4 text-right">
                <div class="inline-flex items-center gap-2">
                  <button
                    v-if="lote.status === 'PROCESSADO'"
                    type="button"
                    :disabled="abrindoId === lote.id"
                    @click="abrirLote(lote.id, '/dashboard')"
                    class="cursor-pointer rounded-full bg-[#284b50] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1f3d42] disabled:opacity-60"
                  >
                    Dashboard
                  </button>
                  <button
                    v-if="lote.status === 'PROCESSADO'"
                    type="button"
                    :disabled="abrindoId === lote.id"
                    @click="abrirLote(lote.id, '/insights')"
                    class="cursor-pointer rounded-full border border-[#284b50] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#284b50] transition hover:bg-[#f7f8f3] disabled:opacity-60"
                  >
                    Insights
                  </button>
                  <button
                    type="button"
                    :disabled="excluindoId === lote.id"
                    @click="excluirLote(lote)"
                    class="cursor-pointer rounded-full border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                  >
                    Excluir
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>
