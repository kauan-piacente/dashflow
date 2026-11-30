<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js'
import ChartDataLabels from 'chartjs-plugin-datalabels'
import { Bar } from 'vue-chartjs'
import LoteSelector from '../components/LoteSelector.vue'
import InsightsSkeleton from '../components/skeletons/InsightsSkeleton.vue'
import { useAnalyticsStore } from '../stores/analyticsStore'
import { useUiStore } from '../stores/uiStore'
import { formatarMesCurtoAno, formatarMoedaCurta } from '../utils/formatters'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)
ChartJS.defaults.font.family = "'Montserrat Alternates', system-ui, -apple-system, sans-serif"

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
          title: 'Receita Nível A',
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
  B: 'Base intermediária com forte potencial de cross-sell de novos módulos e evolução para o Nível A.',
  C: 'Carteira de entrada com foco em eficiência operacional, pacotes padronizados e escala.',
}

const coresNivelBadge = {
  A: 'bg-[#284b50]',
  B: 'bg-[#3c6e71]',
  C: 'bg-[#8cb3ad]',
}

const clientTiers = computed(() =>
  porNivel.value.map((n) => ({
    tier: n.nivel,
    clients: n.clientes,
    percentual: n.percentual,
    percentualFaturamento: n.percentualFaturamento,
    faturamento: formatarMoedaCurta(n.faturamentoTotal),
    ticketMedio: formatarMoedaCurta(n.media),
    description: descricoesNivel[n.nivel] || 'Grupo analisado na distribuição por nível de cliente.',
    color: coresNivelBadge[n.nivel] || 'bg-[#284b50]',
  }))
)

const mesesGrafico = computed(() =>
  porMes.value.slice(-6).map((m) => ({
    ...m,
    label: formatarMesCurtoAno(m.mes),
  }))
)

const mesDestaque = computed(() => {
  if (!mesesGrafico.value.length) return null
  const idx = mesSelecionadoIdx.value !== null && mesSelecionadoIdx.value < mesesGrafico.value.length
    ? mesSelecionadoIdx.value
    : mesesGrafico.value.length - 1
  return { ...mesesGrafico.value[idx], idx }
})

async function recarregarTudo() {
  await Promise.all([
    analyticsStore.carregarLotes(true),
    analyticsStore.carregarUltimoLote(true),
  ])
}

async function trocarLote(id) {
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
  layout: { padding: { right: 64 } },
  plugins: {
    legend: { display: false },
    datalabels: {
      anchor: 'end',
      align: 'right',
      offset: 6,
      color: '#284b50',
      font: { weight: '700', size: 11 },
      formatter: (_val, ctx) => {
        const s = porServico.value[ctx.dataIndex]
        return s ? `${s.percentual}% (${s.contratos})` : ''
      },
    },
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
      max: 115,
      grid: { color: '#f0f4f1' },
      ticks: {
        color: '#557174',
        stepSize: 25,
        callback: (v) => (v <= 100 ? `${v}%` : ''),
      },
    },
    y: {
      grid: { display: false },
      ticks: {
        color: '#233f47',
        font: { weight: '600', size: 11 },
        callback(_val, idx) {
          const label = porServico.value[idx]?.servico || ''
          return label.length > 20 ? `${label.slice(0, 19)}…` : label
        },
      },
    },
  },
}))

const alturaServicos = computed(() => `${Math.max(160, porServico.value.length * 44)}px`)

const mesesData = computed(() => ({
  labels: mesesGrafico.value.map((m) => m.label),
  datasets: [
    {
      label: 'Faturamento',
      data: mesesGrafico.value.map((m) => m.faturamento || 0),
      backgroundColor: mesesGrafico.value.map((_, i) => (mesDestaque.value?.idx === i ? '#f7f8f3' : '#3c6e71')),
      hoverBackgroundColor: mesesGrafico.value.map((_, i) => (mesDestaque.value?.idx === i ? '#f7f8f3' : '#527d80')),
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
    datalabels: { display: false },
    tooltip: {
      backgroundColor: '#233f47',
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
      ticks: { color: '#dfe7e1', font: { weight: '700', size: 11 } },
    },
    y: { display: false, beginAtZero: true },
  },
}))
</script>

<template>
  <div class="flex min-h-[calc(100dvh-72px)] flex-col bg-white text-[#233f47]">
    <div class="mx-auto w-full max-w-6xl flex-grow px-4 py-6 sm:px-8 sm:py-8">
      <!-- Skeleton Loading -->
      <InsightsSkeleton v-if="analyticsStore.carregando" />

      <!-- Erro de conexão -->
      <div
        v-else-if="analyticsStore.erro"
        class="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
        role="alert"
      >
        <p class="text-sm font-semibold text-red-700">{{ analyticsStore.erro }}</p>
        <button
          type="button"
          @click="recarregarTudo"
          class="mt-4 min-h-10 cursor-pointer rounded-full bg-[#284b50] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#1f3d42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] focus-visible:ring-offset-2"
        >
          Tentar novamente
        </button>
      </div>

      <!-- Estado vazio -->
      <div
        v-else-if="!analyticsStore.temDados"
        class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#c7d6d0] bg-[#f7f8f3] px-6 py-14 text-center sm:py-16"
      >
        <h2 class="text-xl font-bold text-[#284b50]">Nenhum insight disponível ainda</h2>
        <p class="mt-2 max-w-md text-sm text-[#557174]">
          Envie uma planilha na tela de Upload para gerar indicadores da carteira, distribuição por nível e recomendações automáticas.
        </p>
        <button
          type="button"
          @click="router.push('/upload')"
          class="mt-6 min-h-11 cursor-pointer rounded-full bg-[#284b50] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#1f3d42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] focus-visible:ring-offset-2"
        >
          Ir para Upload →
        </button>
      </div>

      <template v-else>
        <!-- Cabeçalho do lote -->
        <div class="mb-7 flex flex-col justify-between gap-4 sm:mb-8 sm:flex-row sm:items-end">
          <div>
            <p class="text-xs font-bold tracking-[0.16em] text-[#3c6e71]">ANÁLISE ESTATÍSTICA</p>
            <h1 class="mt-1 text-2xl font-extrabold text-[#284b50] sm:text-3xl">Insights da Carteira</h1>
            <p class="mt-1 text-xs text-[#557174]">
              Base: <strong class="break-all">{{ analyticsStore.loteAtual?.arquivoNome }}</strong>
              <span v-if="analyticsStore.loteAtual?.loteId"> • Lote #{{ analyticsStore.loteAtual.loteId }}</span>
            </p>
          </div>

          <LoteSelector
            :lotes="lotesProcessados"
            :lote-atual-id="analyticsStore.loteAtual?.loteId"
            @trocar="trocarLote"
          />
        </div>

        <!-- KPI Overview -->
        <section class="mb-8 grid grid-cols-1 gap-4 sm:mb-10 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          <div
            v-for="item in overview"
            :key="item.id"
            class="rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-[0_4px_20px_rgba(40,75,80,0.05)] transition-transform hover:-translate-y-0.5 sm:p-6"
          >
            <h2 class="text-sm font-semibold text-[#557174]">{{ item.title }}</h2>
            <p class="mt-2.5 text-2xl font-bold text-[#284b50] sm:mt-3 sm:text-3xl">{{ item.value }}</p>
            <p class="mt-2 text-xs font-semibold text-[#3c6e71]">{{ item.sub }}</p>
          </div>
        </section>

        <!-- Insights em Linguagem Natural -->
        <section
          v-if="insights.length"
          class="mb-8 rounded-2xl border border-[#dfe7e1] bg-[#f7f8f3] p-5 sm:mb-10 sm:p-8"
        >
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-lg font-bold text-[#284b50] sm:text-xl">Diagnóstico Automático</h2>
              <p class="mt-1 text-xs text-[#557174]">
                Conclusões geradas automaticamente a partir dos dados tratados da carteira.
              </p>
            </div>
            <span class="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#284b50] shadow-sm">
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
                class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#284b50] text-xs font-bold text-white"
              >
                {{ idx + 1 }}
              </span>
              <span>{{ frase }}</span>
            </li>
          </ul>
        </section>

        <div class="grid gap-6 sm:gap-8 lg:grid-cols-2">
          <!-- Oportunidades por Nível de Cliente -->
          <section class="rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-[0_4px_20px_rgba(40,75,80,0.05)] sm:p-8">
            <div class="mb-6 sm:mb-8">
              <h2 class="text-xl font-bold text-[#284b50] sm:text-2xl">Oportunidades por Nível</h2>
              <p class="mt-1 text-sm text-[#557174]">Distribuição de clientes ativos por nível informado na carteira.</p>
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
                <div class="min-w-0 flex-1 border-b border-[#dfe7e1] pb-5 last:border-0 last:pb-0 sm:pb-6">
                  <div class="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <h3 class="text-base font-bold text-[#284b50] sm:text-lg">Clientes Nível {{ tier.tier }}</h3>
                    <span
                      class="rounded-full border border-[#dfe7e1] bg-[#f7f8f3] px-2.5 py-1 text-xs font-bold text-[#3c6e71] sm:px-3"
                    >
                      {{ tier.clients }} ativos ({{ tier.percentual }}%)
                    </span>
                  </div>
                  <p class="mt-2 text-sm leading-relaxed text-[#233f47]/85">{{ tier.description }}</p>
                  <div class="mt-4 flex flex-wrap gap-2">
                    <div
                      class="inline-flex items-center gap-2 rounded-lg border border-[#dfe7e1] bg-[#f7f8f3] px-3 py-1.5"
                    >
                      <span class="text-xs font-bold text-[#557174]">Faturamento:</span>
                      <span class="text-xs font-bold text-[#3c6e71] sm:text-sm">
                        {{ tier.faturamento }} ({{ tier.percentualFaturamento }}%)
                      </span>
                    </div>
                    <div
                      class="inline-flex items-center gap-2 rounded-lg border border-[#dfe7e1] bg-[#f7f8f3] px-3 py-1.5"
                    >
                      <span class="text-xs font-bold text-[#557174]">Média:</span>
                      <span class="text-xs font-bold text-[#284b50] sm:text-sm">{{ tier.ticketMedio }}</span>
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
              class="flex-1 rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-[0_4px_20px_rgba(40,75,80,0.05)] sm:p-8"
            >
              <div class="mb-6 sm:mb-8">
                <h2 class="text-xl font-bold text-[#284b50] sm:text-2xl">Padrões de Contratação</h2>
                <p class="mt-1 text-sm text-[#557174]">Adesão dos serviços na carteira analisada.</p>
              </div>

              <div v-if="porServico.length" class="relative w-full" :style="{ height: alturaServicos }">
                <Bar
                  :data="servicosData"
                  :options="servicosOptions"
                  :plugins="[ChartDataLabels]"
                  role="img"
                  aria-label="Adesão dos serviços na carteira"
                />
              </div>
              <p v-else class="py-8 text-center text-xs text-[#557174]">
                Nenhum serviço contratado neste lote.
              </p>
            </div>

            <!-- Evolução de Faturamento por Mês -->
            <div class="relative flex-1 overflow-hidden rounded-2xl bg-[#284b50] p-5 text-white shadow-lg sm:p-8">
              <div class="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#3c6e71]/35 blur-2xl"></div>

              <div class="relative z-10">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 class="text-xl font-bold sm:text-2xl">Evolução de Faturamento</h2>
                    <p class="mt-1.5 text-xs text-[#dfe7e1] sm:text-sm">
                      Selecione um mês abaixo ou toque em uma barra para ver detalhes.
                    </p>
                  </div>
                  <div
                    v-if="mesDestaque"
                    class="rounded-xl bg-white/10 px-3 py-1.5 text-right text-xs backdrop-blur-sm"
                  >
                    <span class="font-bold text-[#f7f8f3]">{{ mesDestaque.label }}:</span>
                    <span class="ml-1 font-extrabold">{{ formatarMoedaCurta(mesDestaque.faturamento) }}</span>
                    <span class="ml-1 text-[#dfe7e1]">({{ mesDestaque.clientes }})</span>
                  </div>
                </div>

                <template v-if="mesesGrafico.length">
                  <div class="relative mt-6 h-44 w-full">
                    <Bar :data="mesesData" :options="mesesOptions" role="img" aria-label="Evolução de faturamento por mês" />
                  </div>
                  <!-- Controles acessíveis por teclado sincronizados com o gráfico -->
                  <div class="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Selecionar mês de faturamento">
                    <button
                      v-for="(m, idx) in mesesGrafico"
                      :key="m.mes"
                      type="button"
                      @click="selecionarMes(idx)"
                      :aria-pressed="mesDestaque?.idx === idx"
                      class="cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      :class="
                        mesDestaque?.idx === idx
                          ? 'bg-[#f7f8f3] text-[#284b50]'
                          : 'bg-white/10 text-[#dfe7e1] hover:bg-white/20'
                      "
                    >
                      {{ m.label }}
                    </button>
                  </div>
                </template>
                <p v-else class="py-10 text-center text-xs text-[#dfe7e1]">
                  Nenhum dado mensal disponível neste lote.
                </p>
              </div>
            </div>
          </section>
        </div>

        <!-- Top Clientes + Consultores -->
        <div class="mt-6 grid gap-6 sm:mt-8 sm:gap-8 lg:grid-cols-2">
          <!-- Top 5 Clientes -->
          <section
            v-if="topClientes.length"
            class="rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-[0_4px_20px_rgba(40,75,80,0.05)] sm:p-6"
          >
            <h2 class="text-lg font-bold text-[#284b50]">Top Clientes por Faturamento</h2>
            <p class="mt-1 text-xs text-[#557174]">Maiores contas identificadas na carteira atual.</p>
            <div class="mt-4 overflow-x-auto">
              <table class="w-full min-w-[420px] text-left text-xs sm:text-sm">
                <thead>
                  <tr class="border-b border-[#edf0ed] text-[#557174]">
                    <th class="pb-2 font-semibold">Cliente</th>
                    <th class="pb-2 font-semibold">Segmento</th>
                    <th class="pb-2 text-center font-semibold">Nível</th>
                    <th class="pb-2 text-right font-semibold">Faturamento</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#f0f4f1]">
                  <tr v-for="c in topClientes" :key="c.codigo">
                    <td class="py-3 pr-2 font-semibold text-[#284b50]">
                      {{ c.nome }}
                      <span class="block text-[11px] font-normal text-[#557174]">{{ c.codigo }}</span>
                    </td>
                    <td class="py-3 text-[#557174]">{{ c.segmento }}</td>
                    <td class="py-3 text-center">
                      <span class="rounded-full bg-[#f7f8f3] px-2.5 py-0.5 text-xs font-bold text-[#284b50]">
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
              class="rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-[0_4px_20px_rgba(40,75,80,0.05)] sm:p-6"
            >
              <h2 class="text-lg font-bold text-[#284b50]">Carteira por Consultor</h2>
              <div class="mt-4 space-y-3">
                <div
                  v-for="cons in porConsultor"
                  :key="cons.consultor"
                  class="flex items-center justify-between gap-3 rounded-xl bg-[#f7f8f3] px-4 py-3 text-xs sm:text-sm"
                >
                  <div class="min-w-0">
                    <p class="truncate font-bold text-[#284b50]">{{ cons.consultor }}</p>
                    <p class="text-[11px] text-[#557174]">{{ cons.clientes }} clientes ({{ cons.percentual }}%)</p>
                  </div>
                  <div class="shrink-0 text-right">
                    <p class="font-bold text-[#3c6e71]">{{ formatarMoedaCurta(cons.faturamentoTotal) }}</p>
                    <p class="text-[11px] text-[#557174]">{{ cons.percentualFaturamento }}% da receita</p>
                  </div>
                </div>
              </div>
            </div>

            <div
              v-if="qualidade"
              class="rounded-2xl border border-[#dfe7e1] bg-[#f7f8f3] p-5 text-xs text-[#557174]"
            >
              <h3 class="text-sm font-bold text-[#284b50]">Qualidade e Padronização dos Dados</h3>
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
