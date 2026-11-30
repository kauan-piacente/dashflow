<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import HistoricSkeleton from '../components/skeletons/HistoricSkeleton.vue'
import { useAnalyticsStore } from '../stores/analyticsStore'
import { useUiStore } from '../stores/uiStore'
import { labelStatusLote } from '../utils/formatters'

const router = useRouter()
const analyticsStore = useAnalyticsStore()
const uiStore = useUiStore()

const excluindoId = ref(null)
const abrindoId = ref(null)
const erroAcao = ref('')

onMounted(() => {
  analyticsStore.carregarLotes()
})

async function atualizarLista() {
  erroAcao.value = ''
  await analyticsStore.carregarLotes(true)
  if (analyticsStore.erroLotes) {
    uiStore.mostrarToast({
      tipo: 'error',
      titulo: 'Erro ao atualizar',
      mensagem: analyticsStore.erroLotes,
    })
    return
  }
  uiStore.mostrarToast({
    tipo: 'info',
    mensagem: 'Histórico atualizado.',
    duracao: 2400,
  })
}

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
  const confirmado = await uiStore.confirmar({
    titulo: 'Excluir planilha analisada',
    mensagem: 'Esta ação removerá o lote e todas as métricas calculadas para ele. Não é possível desfazer.',
    detalhe: `Lote #${lote.id} — ${lote.arquivoNome}`,
    textoConfirmar: 'Excluir lote',
    textoCancelar: 'Manter lote',
    variante: 'danger',
  })
  if (!confirmado) return

  erroAcao.value = ''
  excluindoId.value = lote.id
  try {
    await analyticsStore.excluirLote(lote.id)
    uiStore.mostrarToast({
      tipo: 'success',
      titulo: 'Lote removido',
      mensagem: `#${lote.id} (${lote.arquivoNome}) foi excluído.`,
    })
  } catch (e) {
    erroAcao.value = e.message || 'Não foi possível excluir o lote.'
    uiStore.mostrarToast({
      tipo: 'error',
      titulo: 'Falha ao excluir',
      mensagem: erroAcao.value,
    })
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
  return 'border-amber-200 bg-amber-50 text-amber-800'
}
</script>

<template>
  <section class="mx-auto w-full max-w-6xl px-4 pb-10 pt-5 sm:px-8 sm:pt-6">
    <div class="mb-6 flex flex-col justify-between gap-4 sm:mb-8 sm:flex-row sm:items-end">
      <div>
        <p class="text-xs font-bold tracking-[0.16em] text-[#3c6e71]">AUDITORIA E LOTES ETL</p>
        <h1 class="mt-1 text-2xl font-extrabold text-[#284b50] sm:text-3xl">Histórico de Planilhas</h1>
        <p class="mt-1 text-sm text-[#557174]">
          Acompanhe os envios processados pelo backend Java e analisados pelo Python.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          :disabled="analyticsStore.carregandoLotes"
          @click="atualizarLista"
          class="min-h-10 cursor-pointer rounded-full border border-[#dfe7e1] bg-white px-4 py-2 text-xs font-semibold text-[#557174] transition hover:bg-[#f7f8f3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] disabled:opacity-60"
        >
          {{ analyticsStore.carregandoLotes ? 'Atualizando...' : 'Atualizar' }}
        </button>
        <RouterLink
          to="/upload"
          class="inline-flex min-h-10 items-center rounded-full bg-[#284b50] px-5 py-2 text-xs font-bold text-white no-underline transition hover:bg-[#1f3d42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] focus-visible:ring-offset-2"
        >
          + Novo Upload
        </RouterLink>
      </div>
    </div>

    <p
      v-if="erroAcao || analyticsStore.erroLotes"
      class="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
      role="alert"
    >
      {{ erroAcao || analyticsStore.erroLotes }}
    </p>

    <!-- Skeleton Loading -->
    <HistoricSkeleton v-if="analyticsStore.carregandoLotes" />

    <!-- Estado Vazio -->
    <div
      v-else-if="!analyticsStore.lotes.length"
      class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#c7d6d0] bg-[#f7f8f3] px-6 py-14 text-center sm:py-16"
    >
      <h2 class="text-lg font-bold text-[#284b50]">Nenhum lote registrado</h2>
      <p class="mt-2 max-w-md text-sm text-[#557174]">
        Assim que você enviar uma planilha, o histórico completo de processamento e análise ficará salvo aqui.
      </p>
      <RouterLink
        to="/upload"
        class="mt-6 inline-flex min-h-11 items-center rounded-full bg-[#284b50] px-6 py-2.5 text-xs font-bold text-white no-underline transition hover:bg-[#1f3d42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] focus-visible:ring-offset-2"
      >
        Enviar planilha →
      </RouterLink>
    </div>

    <template v-else>
      <!-- Tabela Desktop -->
      <div
        class="hidden overflow-hidden rounded-2xl border border-[#dfe7e1] bg-white shadow-[0_10px_35px_rgba(40,75,80,0.06)] md:block"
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
                <td class="max-w-xs px-5 py-4">
                  <div class="flex flex-wrap items-center gap-2">
                    <p class="break-all font-bold text-[#284b50]">
                      #{{ lote.id }} — {{ lote.arquivoNome }}
                    </p>
                    <span
                      v-if="analyticsStore.loteAtual?.loteId === lote.id"
                      class="rounded-full bg-[#e8efea] px-2 py-0.5 text-[10px] font-bold text-[#284b50]"
                    >
                      Ativo
                    </span>
                  </div>
                  <p v-if="lote.mensagem" class="mt-0.5 text-xs text-[#557174]">{{ lote.mensagem }}</p>
                </td>
                <td class="whitespace-nowrap px-5 py-4 text-xs text-[#557174]">
                  {{ formatarData(lote.enviadoEm) }}
                </td>
                <td class="whitespace-nowrap px-5 py-4 text-center">
                  <span
                    class="inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                    :class="badgeStatus(lote.status)"
                  >
                    {{ labelStatusLote(lote.status) }}
                  </span>
                </td>
                <td class="whitespace-nowrap px-5 py-4 text-center text-xs text-[#284b50]">
                  <strong class="text-green-700">{{ lote.linhasValidas }}</strong> / {{ lote.totalLinhas }}
                  <span v-if="lote.linhasInvalidas > 0" class="block text-[11px] text-amber-800">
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
                      class="cursor-pointer rounded-full bg-[#284b50] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1f3d42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] disabled:opacity-60"
                    >
                      {{ abrindoId === lote.id ? 'Abrindo...' : 'Dashboard' }}
                    </button>
                    <button
                      v-if="lote.status === 'PROCESSADO'"
                      type="button"
                      :disabled="abrindoId === lote.id"
                      @click="abrirLote(lote.id, '/insights')"
                      class="cursor-pointer rounded-full border border-[#284b50] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#284b50] transition hover:bg-[#f7f8f3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] disabled:opacity-60"
                    >
                      Insights
                    </button>
                    <button
                      type="button"
                      :disabled="excluindoId === lote.id"
                      @click="excluirLote(lote)"
                      class="cursor-pointer rounded-full border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-60"
                    >
                      {{ excluindoId === lote.id ? 'Excluindo...' : 'Excluir' }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Cards Mobile -->
      <div class="space-y-3 md:hidden">
        <article
          v-for="lote in analyticsStore.lotes"
          :key="lote.id"
          class="rounded-2xl border border-[#dfe7e1] bg-white p-4 shadow-sm"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <p class="truncate text-sm font-bold text-[#284b50]">
                  #{{ lote.id }} — {{ lote.arquivoNome }}
                </p>
                <span
                  v-if="analyticsStore.loteAtual?.loteId === lote.id"
                  class="rounded-full bg-[#e8efea] px-2 py-0.5 text-[10px] font-bold text-[#284b50]"
                >
                  Ativo
                </span>
              </div>
              <p class="mt-0.5 text-[11px] text-[#557174]">{{ formatarData(lote.enviadoEm) }}</p>
            </div>
            <span
              class="shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold"
              :class="badgeStatus(lote.status)"
            >
              {{ labelStatusLote(lote.status) }}
            </span>
          </div>

          <p v-if="lote.mensagem" class="mt-2 text-xs leading-relaxed text-[#557174]">{{ lote.mensagem }}</p>

          <div class="mt-3 flex items-center justify-between rounded-xl bg-[#f7f8f3] px-3 py-2 text-xs text-[#284b50]">
            <span>
              Válidas: <strong class="text-green-700">{{ lote.linhasValidas }}</strong> / {{ lote.totalLinhas }}
            </span>
            <span v-if="lote.linhasInvalidas > 0" class="font-medium text-amber-800">
              {{ lote.linhasInvalidas }} inválida(s)
            </span>
          </div>

          <div class="mt-3 flex flex-wrap gap-2">
            <button
              v-if="lote.status === 'PROCESSADO'"
              type="button"
              :disabled="abrindoId === lote.id"
              @click="abrirLote(lote.id, '/dashboard')"
              class="min-h-10 flex-1 cursor-pointer rounded-full bg-[#284b50] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1f3d42] disabled:opacity-60"
            >
              Dashboard
            </button>
            <button
              v-if="lote.status === 'PROCESSADO'"
              type="button"
              :disabled="abrindoId === lote.id"
              @click="abrirLote(lote.id, '/insights')"
              class="min-h-10 flex-1 cursor-pointer rounded-full border border-[#284b50] bg-white px-3 py-2 text-xs font-semibold text-[#284b50] transition hover:bg-[#f7f8f3] disabled:opacity-60"
            >
              Insights
            </button>
            <button
              type="button"
              :disabled="excluindoId === lote.id"
              @click="excluirLote(lote)"
              class="min-h-10 cursor-pointer rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
            >
              Excluir
            </button>
          </div>
        </article>
      </div>
    </template>
  </section>
</template>
