<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import InsightsSkeleton from '../components/skeletons/InsightsSkeleton.vue'
import { useAnalyticsStore } from '../stores/analyticsStore'
import { useUiStore } from '../stores/uiStore'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js'
import { Bar } from 'vue-chartjs'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

const router = useRouter()
const analyticsStore = useAnalyticsStore()
const uiStore = useUiStore()

const mesSelecionadoIdx = ref(null)

onMounted(async () => {
  await Promise.all([
    analyticsStore.carregarLotes(),
    analyticsStore.carregarUltimoLote(),
  ])
})

const est = computed(() => analyticsStore.estatisticas)
const resumo = computed(() => est.value?.resumo || null)
const porNivel = computed(() => est.value?.porNivel || [])
const porServico = computed(() => est.value?.porServico || [])
const porMes = computed(() => est.value?.porMes || [])
const porConsultor = computed(() => est.value?.porConsultor || [])
const topClientes = computed(() => est.value?.topClientes || [])
const qualidade = computed(() => est.value?.qualidade || null)
const insights = computed(() =>
  (est.value?.insights || []).map((frase) =>
    String(frase).replace(/\s*\(r de Pearson\s*=\s*[^)]+\)/gi, '')
  )
)

const lotesProcessados = computed(() =>
  analyticsStore.lotes.filter((l) => l.status === 'PROCESSADO')
)

const overview = computed(() => {
  if (!resumo.value) return []
  const nivelA = porNivel.value.find((n) => n.nivel === 'A')
  return [
    {
      id: 1,
      title: 'Faturamento Total',
      value: formatarMoedaCurta(resumo.value.faturamentoTotal),
      sub: `${resumo.value.totalClientes} clientes ativos`,
    },
    {
      id: 2,
      title: 'Ticket Médio',
      value: formatarMoedaCurta(resumo.value.media),
      sub: `Mediana: ${formatarMoedaCurta(resumo.value.mediana)}`,
    },
    {
      id: 3,
      title: 'Serviços por Cliente',
      value: Number(resumo.value.mediaServicosPorCliente || 0).toLocaleString('pt-BR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 2,
      }),
      sub: `Top: ${resumo.value.servicoMaisContratado || '—'}`,
    },
    nivelA
      ? {
          id: 4,
          title: 'Receita Tier A',
          value: `${String(nivelA.percentualFaturamento ?? 0).replace('.', ',')}%`,
          sub: `${nivelA.clientes} clientes (${String(nivelA.percentual ?? 0).replace('.', ',')}% da base)`,
        }
      : {
          id: 4,
          title: 'Total de Contratos',
          value: Number(resumo.value.totalContratos || 0).toLocaleString('pt-BR'),
          sub: `${resumo.value.totalSegmentos || 0} segmentos atendidos`,
        },
  ]
})

const descricoesNivel = {
  A: 'Clientes de alto valor estratégico. Foco em retenção, atendimento dedicado e expansão de soluções corporativas.',
  B: 'Base intermediária com forte potencial de cross-sell de novos módulos e evolução para Tier A.',
  C: 'Carteira de entrada com foco em eficiência operacional, pacotes padronizados e escala.',
}

const coresNivel = {
  A: 'bg-[#284b63]',
  B: 'bg-[#3c6e71]',
  C: 'bg-[#353535]',
}

const clientTiers = computed(() =>
  porNivel.value.map((n) => ({
    tier: n.nivel,
    clients: n.clientes,
    percentual: n.percentual,
    percentualFaturamento: n.percentualFaturamento,
    faturamento: formatarMoedaCurta(n.faturamentoTotal),
    ticketMedio: formatarMoedaCurta(n.media),
    description: descricoesNivel[n.nivel] || 'Segmento analisado na Curva ABC.',
    color: coresNivel[n.nivel] || 'bg-[#284b63]',
  }))
)

const mesesGrafico = computed(() => {
  const ultimos = porMes.value.slice(-6)
  const maxFat = Math.max(...ultimos.map((m) => m.faturamento || 0), 1)
  return ultimos.map((m) => ({
    ...m,
    label: formatarMesCurto(m.mes),
    altura: Math.max(10, Math.round(((m.faturamento || 0) / maxFat) * 100)),
  }))
})

const mesDestaque = computed(() => {
  if (!mesesGrafico.value.length) return null
  const idx = mesSelecionadoIdx.value !== null && mesSelecionadoIdx.value < mesesGrafico.value.length
    ? mesSelecionadoIdx.value
    : mesesGrafico.value.length - 1
  return { ...mesesGrafico.value[idx], idx }
})

async function trocarLote(event) {
  const id = Number(event.target.value)
  if (!id) return
  mesSelecionadoIdx.value = null
  try {
    const lote = await analyticsStore.carregarLotePorId(id)
    if (lote) {
      uiStore.mostrarToast({
        tipo: 'info',
        mensagem: `Insights atualizados para Lote #${lote.loteId}.`,
        duracao: 2800,
      })
    }
  } catch (e) {
    uiStore.mostrarToast({
      tipo: 'error',
      titulo: 'Erro ao trocar lote',
      mensagem: e.message || 'Não foi possível carregar este lote.',
    })
  }
}

function selecionarMes(idx) {
  mesSelecionadoIdx.value = idx
}

// Gráfico de barras horizontais — padrões de contratação
const servicosData = computed(() => ({
  labels: porServico.value.map((s) => s.servico),
  datasets: [
    {
      label: 'Adesão (%)',
      data: porServico.value.map((s) => Math.min(100, s.percentual || 0)),
      backgroundColor: '#3c6e71',
      borderRadius: 999,
      borderSkipped: false,
      barThickness: 12,
    },
  ],
}))

const servicosOptions = computed(() => ({
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx) => {
          const s = porServico.value[ctx.dataIndex]
          return ` ${s?.percentual ?? 0}% (${s?.contratos ?? 0} contratos)`
        },
      },
    },
  },
  scales: {
    x: {
      min: 0,
      max: 100,
      grid: { color: '#f0f4f1' },
      ticks: { color: '#718281', callback: (v) => `${v}%` },
    },
    y: { grid: { display: false }, ticks: { color: '#353535', font: { weight: '600' } } },
  },
}))

const alturaServicos = computed(() => `${Math.max(160, porServico.value.length * 44)}px`)

// Gráfico de colunas — evolução mensal (clicável)
const mesesData = computed(() => ({
  labels: mesesGrafico.value.map((m) => m.label),
  datasets: [
    {
      label: 'Faturamento',
      data: mesesGrafico.value.map((m) => m.faturamento || 0),
      backgroundColor: mesesGrafico.value.map((_, i) => (mesDestaque.value?.idx === i ? '#F7F8F3' : '#3c6e71')),
      hoverBackgroundColor: mesesGrafico.value.map((_, i) => (mesDestaque.value?.idx === i ? '#F7F8F3' : '#527d80')),
      borderRadius: { topLeft: 6, topRight: 6 },
      borderSkipped: 'bottom',
    },
  ],
}))

const mesesOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  onClick: (_evt, elements) => {
    if (elements.length) selecionarMes(elements[0].index)
  },
  onHover: (evt, elements) => {
    if (evt.native?.target) evt.native.target.style.cursor = elements.length ? 'pointer' : 'default'
  },
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: '#353535',
      callbacks: {
        label: (ctx) => {
          const m = mesesGrafico.value[ctx.dataIndex]
          return ` ${formatarMoedaCurta(m.faturamento)} (${m.clientes} clientes)`
        },
      },
    },
  },
  scales: {
    x: {
      grid: { display: false },
      border: { color: '#3c6e71' },
      ticks: { color: '#d9d9d9', font: { weight: '700' } },
    },
    y: { display: false, beginAtZero: true },
  },
}))

function formatarMoedaCurta(valor) {
  if (valor === null || valor === undefined) return '—'
  const num = Number(valor)
  if (!Number.isFinite(num)) return '—'
  if (num >= 1_000_000) {
    return `R$ ${(num / 1_000_000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })}M`
  }
  if (num >= 1_000) {
    return `R$ ${(num / 1_000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}K`
  }
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatarMesCurto(ym) {
  if (!ym || !ym.includes('-')) return ym || ''
  const [, mes] = ym.split('-')
  const nomes = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ']
  return nomes[Number(mes) - 1] || mes
}
</script>

<template>
  <div class="flex min-h-[calc(100dvh-72px)] flex-col bg-white text-[#353535]">
    <div class="mx-auto w-full max-w-6xl flex-grow px-4 py-6 sm:px-8 sm:py-8">
      <!-- Skeleton Loading -->
      <InsightsSkeleton v-if="analyticsStore.carregando" />

      <!-- Erro de conexão -->
      <div
        v-else-if="analyticsStore.erro"
        class="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
      >
        <p class="text-sm font-semibold text-red-700">{{ analyticsStore.erro }}</p>
        <button
          type="button"
          @click="analyticsStore.carregarUltimoLote(true)"
          class="mt-4 min-h-10 cursor-pointer rounded-full bg-[#284b63] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#1f3a4d]"
        >
          Tentar novamente
        </button>
      </div>

      <!-- Estado vazio -->
      <div
        v-else-if="!analyticsStore.temDados"
        class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#c7d6d0] bg-[#f7f8f3] px-6 py-14 text-center sm:py-16"
      >
        <h2 class="text-xl font-bold text-[#284b63]">Nenhum insight disponível ainda</h2>
        <p class="mt-2 max-w-md text-sm text-[#6c7e7d]">
          Envie uma planilha na tela de Upload para gerar indicadores da carteira, curva ABC e recomendações automáticas.
        </p>
        <button
          type="button"
          @click="router.push('/upload')"
          class="mt-6 min-h-11 cursor-pointer rounded-full bg-[#284b63] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#1f3a4d]"
        >
          Ir para Upload →
        </button>
      </div>

      <template v-else>
        <!-- Cabeçalho do lote -->
        <div class="mb-7 flex flex-col justify-between gap-4 sm:mb-8 sm:flex-row sm:items-end">
          <div>
            <p class="text-[0.65rem] font-bold tracking-[0.16em] text-[#3c6e71]">ANÁLISE ESTATÍSTICA EM PYTHON</p>
            <h1 class="mt-1 text-2xl font-extrabold text-[#284b63] sm:text-3xl">Insights da Carteira</h1>
            <p class="mt-1 text-xs text-[#6c7e7d]">
              Base: <strong class="break-all">{{ analyticsStore.loteAtual?.arquivoNome }}</strong>
              <span v-if="analyticsStore.loteAtual?.loteId"> • Lote #{{ analyticsStore.loteAtual.loteId }}</span>
            </p>
          </div>

          <div
            v-if="lotesProcessados.length"
            class="inline-flex min-h-11 w-full items-center gap-2 rounded-full border border-[#dfe7e1] bg-white px-4 py-2 text-xs font-semibold text-[#557174] shadow-sm sm:w-auto sm:text-sm"
          >
            <svg class="h-4 w-4 shrink-0 text-[#6b8b8a]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" stroke-width="2" />
              <line x1="16" y1="2" x2="16" y2="6" stroke-width="2" />
              <line x1="8" y1="2" x2="8" y2="6" stroke-width="2" />
              <line x1="3" y1="10" x2="21" y2="10" stroke-width="2" />
            </svg>
            <select
              aria-label="Selecionar planilha analisada"
              :value="analyticsStore.loteAtual?.loteId"
              @change="trocarLote"
              class="min-w-0 flex-1 cursor-pointer border-0 bg-transparent text-xs font-semibold text-[#284b63] outline-none sm:max-w-56 sm:text-sm"
            >
              <option v-for="lote in lotesProcessados" :key="lote.id" :value="lote.id">
                #{{ lote.id }} — {{ lote.arquivoNome }}
              </option>
            </select>
          </div>
        </div>

        <!-- KPI Overview -->
        <section class="mb-8 grid grid-cols-1 gap-4 sm:mb-10 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          <div
            v-for="item in overview"
            :key="item.id"
            class="rounded-2xl border border-[#d9d9d9] bg-white p-5 shadow-[0_4px_20px_rgba(40,75,80,0.05)] transition-transform hover:-translate-y-0.5 sm:p-6"
          >
            <h3 class="text-sm font-semibold text-[#353535]/70">{{ item.title }}</h3>
            <p class="mt-2.5 text-2xl font-bold text-[#284b63] sm:mt-3 sm:text-3xl">{{ item.value }}</p>
            <p class="mt-2 text-xs font-semibold text-[#3c6e71]">{{ item.sub }}</p>
          </div>
        </section>

        <!-- Insights em Linguagem Natural gerados pelo Python -->
        <section
          v-if="insights.length"
          class="mb-8 rounded-2xl border border-[#dfe7e1] bg-[#f7f8f3] p-5 sm:mb-10 sm:p-8"
        >
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-lg font-bold text-[#284b63] sm:text-xl">Diagnóstico Automático</h2>
              <p class="mt-1 text-xs text-[#557174]">
                Conclusões geradas pelo módulo <code>insights.py</code> a partir dos dados tratados.
              </p>
            </div>
            <span class="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#284b63] shadow-sm">
              {{ insights.length }} insights
            </span>
          </div>

          <ul class="grid gap-3 md:grid-cols-2">
            <li
              v-for="(frase, idx) in insights"
              :key="idx"
              class="flex items-start gap-3 rounded-xl border border-[#dfe7e1] bg-white p-4 text-sm leading-relaxed text-[#233f47]"
            >
              <span
                class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#284b63] text-xs font-bold text-white"
              >
                {{ idx + 1 }}
              </span>
              <span>{{ frase }}</span>
            </li>
          </ul>
        </section>

        <div class="grid gap-6 sm:gap-8 lg:grid-cols-2">
          <!-- Oportunidades por Nível de Cliente -->
          <section class="rounded-2xl border border-[#d9d9d9] bg-white p-5 shadow-[0_4px_20px_rgba(40,75,80,0.05)] sm:p-8">
            <div class="mb-6 sm:mb-8">
              <h2 class="text-xl font-bold text-[#284b63] sm:text-2xl">Oportunidades por Nível</h2>
              <p class="mt-1 text-sm text-[#353535]/70">Análise de clientes ativos segmentados na Curva ABC.</p>
            </div>

            <div class="space-y-6 sm:space-y-8">
              <div v-for="tier in clientTiers" :key="tier.tier" class="group flex gap-3.5 sm:gap-5">
                <div
                  :class="[
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl font-black text-white shadow-sm transition-transform group-hover:scale-105 sm:h-14 sm:w-14 sm:text-2xl',
                    tier.color,
                  ]"
                >
                  {{ tier.tier }}
                </div>
                <div class="min-w-0 flex-1 border-b border-[#d9d9d9] pb-5 last:border-0 last:pb-0 sm:pb-6">
                  <div class="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <h3 class="text-base font-bold text-[#284b63] sm:text-lg">Clientes Tier {{ tier.tier }}</h3>
                    <span
                      class="rounded-full border border-[#d9d9d9] bg-[#F7F8F3] px-2.5 py-1 text-xs font-bold text-[#3c6e71] sm:px-3"
                    >
                      {{ tier.clients }} ativos ({{ tier.percentual }}%)
                    </span>
                  </div>
                  <p class="mt-2 text-sm leading-relaxed text-[#353535]/80">{{ tier.description }}</p>
                  <div class="mt-4 flex flex-wrap gap-2">
                    <div
                      class="inline-flex items-center gap-2 rounded-lg border border-[#d9d9d9] bg-[#F7F8F3] px-3 py-1.5"
                    >
                      <span class="text-xs font-bold text-[#353535]/60">Faturamento:</span>
                      <span class="text-xs font-bold text-[#3c6e71] sm:text-sm">
                        {{ tier.faturamento }} ({{ tier.percentualFaturamento }}%)
                      </span>
                    </div>
                    <div
                      class="inline-flex items-center gap-2 rounded-lg border border-[#d9d9d9] bg-[#F7F8F3] px-3 py-1.5"
                    >
                      <span class="text-xs font-bold text-[#353535]/60">Média:</span>
                      <span class="text-xs font-bold text-[#284b63] sm:text-sm">{{ tier.ticketMedio }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- Padrões de Contratação e Evolução Mensal -->
          <section class="flex flex-col gap-6 sm:gap-8">
            <!-- Padrões -->
            <div
              class="flex-1 rounded-2xl border border-[#d9d9d9] bg-white p-5 shadow-[0_4px_20px_rgba(40,75,80,0.05)] sm:p-8"
            >
              <div class="mb-6 sm:mb-8">
                <h2 class="text-xl font-bold text-[#284b63] sm:text-2xl">Padrões de Contratação</h2>
                <p class="mt-1 text-sm text-[#353535]/70">Adesão dos serviços na carteira analisada.</p>
              </div>

              <div class="relative w-full" :style="{ height: alturaServicos }">
                <Bar :data="servicosData" :options="servicosOptions" role="img" aria-label="Adesão dos serviços" />
              </div>
            </div>

            <!-- Evolução de Faturamento por Mês -->
            <div class="relative flex-1 overflow-hidden rounded-2xl bg-[#284b63] p-5 text-white shadow-lg sm:p-8">
              <div class="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#3c6e71]/30 blur-2xl"></div>

              <div class="relative z-10">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 class="text-xl font-bold sm:text-2xl">Evolução de Faturamento</h2>
                    <p class="mt-1.5 text-xs text-[#d9d9d9] sm:text-sm">
                      Toque em uma barra para ver detalhes do mês.
                    </p>
                  </div>
                  <div
                    v-if="mesDestaque"
                    class="rounded-xl bg-white/10 px-3 py-1.5 text-right text-xs backdrop-blur-sm"
                  >
                    <span class="font-bold text-[#F7F8F3]">{{ mesDestaque.label }}:</span>
                    <span class="ml-1 font-extrabold">{{ formatarMoedaCurta(mesDestaque.faturamento) }}</span>
                    <span class="ml-1 text-[#d9d9d9]">({{ mesDestaque.clientes }})</span>
                  </div>
                </div>

                <div v-if="mesesGrafico.length" class="relative mt-6 h-44 w-full">
                  <Bar :data="mesesData" :options="mesesOptions" role="img" aria-label="Evolução de faturamento por mês" />
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- Top Clientes + Consultores -->
        <div class="mt-6 grid gap-6 sm:mt-8 sm:gap-8 lg:grid-cols-2">
          <!-- Top 5 Clientes -->
          <section
            v-if="topClientes.length"
            class="rounded-2xl border border-[#d9d9d9] bg-white p-5 shadow-[0_4px_20px_rgba(40,75,80,0.05)] sm:p-6"
          >
            <h2 class="text-lg font-bold text-[#284b63]">Top Clientes por Faturamento</h2>
            <p class="mt-1 text-xs text-[#6c7e7d]">Maiores contas identificadas na carteira atual.</p>
            <div class="mt-4 overflow-x-auto">
              <table class="w-full min-w-[420px] text-left text-xs sm:text-sm">
                <thead>
                  <tr class="border-b border-[#edf0ed] text-[#718281]">
                    <th class="pb-2 font-semibold">Cliente</th>
                    <th class="pb-2 font-semibold">Segmento</th>
                    <th class="pb-2 text-center font-semibold">Nível</th>
                    <th class="pb-2 text-right font-semibold">Faturamento</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#f0f4f1]">
                  <tr v-for="c in topClientes" :key="c.codigo">
                    <td class="py-3 pr-2 font-semibold text-[#284b63]">
                      {{ c.nome }}
                      <span class="block text-[11px] font-normal text-[#8a9e9c]">{{ c.codigo }}</span>
                    </td>
                    <td class="py-3 text-[#557174]">{{ c.segmento }}</td>
                    <td class="py-3 text-center">
                      <span class="rounded-full bg-[#f7f8f3] px-2.5 py-0.5 text-xs font-bold text-[#284b63]">
                        {{ c.nivel }}
                      </span>
                    </td>
                    <td class="whitespace-nowrap py-3 text-right font-bold text-[#284b50]">{{ formatarMoedaCurta(c.faturamento) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <!-- Desempenho por Consultor e Qualidade ETL -->
          <section class="flex flex-col gap-6">
            <div
              v-if="porConsultor.length"
              class="rounded-2xl border border-[#d9d9d9] bg-white p-5 shadow-[0_4px_20px_rgba(40,75,80,0.05)] sm:p-6"
            >
              <h2 class="text-lg font-bold text-[#284b63]">Carteira por Consultor</h2>
              <div class="mt-4 space-y-3">
                <div
                  v-for="cons in porConsultor"
                  :key="cons.consultor"
                  class="flex items-center justify-between gap-3 rounded-xl bg-[#f7f8f3] px-4 py-3 text-xs sm:text-sm"
                >
                  <div class="min-w-0">
                    <p class="truncate font-bold text-[#284b63]">{{ cons.consultor }}</p>
                    <p class="text-[11px] text-[#6c7e7d]">{{ cons.clientes }} clientes ({{ cons.percentual }}%)</p>
                  </div>
                  <div class="shrink-0 text-right">
                    <p class="font-bold text-[#3c6e71]">{{ formatarMoedaCurta(cons.faturamentoTotal) }}</p>
                    <p class="text-[11px] text-[#6c7e7d]">{{ cons.percentualFaturamento }}% da receita</p>
                  </div>
                </div>
              </div>
            </div>

            <div
              v-if="qualidade"
              class="rounded-2xl border border-[#dfe7e1] bg-[#f7f8f3] p-5 text-xs text-[#557174]"
            >
              <h3 class="text-sm font-bold text-[#284b63]">Qualidade &amp; Padronização (ETL Python)</h3>
              <p class="mt-2">
                Recebidas: <strong>{{ qualidade.linhasRecebidas }}</strong> • Válidas:
                <strong>{{ qualidade.linhasValidas }}</strong> • Inválidas:
                <strong>{{ qualidade.linhasInvalidas }}</strong>
              </p>
              <ul v-if="qualidade.avisos?.length" class="mt-2 space-y-1 text-[#284b50]">
                <li v-for="(aviso, i) in qualidade.avisos" :key="i">• {{ aviso }}</li>
              </ul>
            </div>
          </section>
        </div>
      </template>
    </div>
  </div>
</template>
