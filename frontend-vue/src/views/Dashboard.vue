<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import DashboardSkeleton from '../components/skeletons/DashboardSkeleton.vue'
import { useAuthStore } from '../stores/authStore'
import { useAnalyticsStore } from '../stores/analyticsStore'
import { useUiStore } from '../stores/uiStore'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js'
import { Line, Bar, Pie } from 'vue-chartjs'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Filler, Tooltip, Legend)

const router = useRouter()
const authStore = useAuthStore()
const analyticsStore = useAnalyticsStore()
const uiStore = useUiStore()

onMounted(async () => {
  await Promise.all([
    analyticsStore.carregarLotes(),
    analyticsStore.carregarUltimoLote(),
  ])
})

const est = computed(() => analyticsStore.estatisticas)
const resumo = computed(() => est.value?.resumo || null)
const porServico = computed(() => est.value?.porServico || [])
const porNivel = computed(() => est.value?.porNivel || [])
const porSegmento = computed(() => est.value?.porSegmento || [])
const porMes = computed(() => est.value?.porMes || [])
const insights = computed(() => est.value?.insights || [])

const lotesProcessados = computed(() =>
  analyticsStore.lotes.filter((l) => l.status === 'PROCESSADO')
)

const totalContratos = computed(() => {
  if (!resumo.value) return 0
  if (typeof resumo.value.totalContratos === 'number') return resumo.value.totalContratos
  return porServico.value.reduce((acc, s) => acc + (s.contratos || 0), 0)
})

const totalSegmentos = computed(() => {
  if (!resumo.value) return 0
  return resumo.value.totalSegmentos ?? porSegmento.value.length
})

const clientesNivelA = computed(() => {
  const item = porNivel.value.find((n) => n.nivel === 'A')
  return item ? item.clientes : 0
})

const bannerInsight = computed(() => {
  if (insights.value.length) return insights.value[0]
  return 'Envie uma planilha para gerar insights estratégicos automaticamente.'
})

const periodoMeses = computed(() => {
  const serie = porMes.value
  if (!serie.length) return 'Sem período'
  if (serie.length === 1) return formatarMes(serie[0].mes)
  return `${formatarMes(serie[0].mes)} — ${formatarMes(serie[serie.length - 1].mes)}`
})

// Gráfico de linha (área) — evolução mensal do faturamento
const lineData = computed(() => ({
  labels: porMes.value.map((m) => formatarMes(m.mes)),
  datasets: [
    {
      label: 'Faturamento',
      data: porMes.value.map((m) => m.faturamento || 0),
      borderColor: '#284b50',
      borderWidth: 2.5,
      tension: 0.4,
      fill: true,
      pointRadius: 0,
      pointHoverRadius: 5,
      pointBackgroundColor: '#284b50',
      backgroundColor: (ctx) => {
        const { chart } = ctx
        const { ctx: c, chartArea } = chart
        if (!chartArea) return 'rgba(40,75,80,0.4)'
        const g = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom)
        g.addColorStop(0, 'rgba(40,75,80,0.75)')
        g.addColorStop(1, 'rgba(107,139,138,0.08)')
        return g
      },
    },
  ],
}))

const lineOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  layout: { padding: { bottom: 28 } },
  plugins: {
    legend: { display: false },
    tooltip: { callbacks: { label: (ctx) => ` ${formatarMoedaCurta(ctx.parsed.y)}` } },
  },
  scales: {
    x: { display: false },
    y: { display: false, beginAtZero: false },
  },
}

// Gráfico de barras horizontais — serviços mais contratados
const servicosData = computed(() => {
  const top = porServico.value.slice(0, 5)
  return {
    labels: top.map((s) => s.servico),
    datasets: [
      {
        label: 'Contratos',
        data: top.map((s) => s.contratos || 0),
        backgroundColor: '#284b50',
        borderRadius: 999,
        borderSkipped: false,
        barThickness: 14,
      },
    ],
  }
})

const servicosOptions = computed(() => ({
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx) => {
          const srv = porServico.value[ctx.dataIndex]
          return ` ${srv?.contratos ?? 0} contratos (${srv?.percentual ?? 0}%)`
        },
      },
    },
  },
  scales: {
    x: { beginAtZero: true, grid: { display: false }, ticks: { color: '#6c7e7d', precision: 0 } },
    y: { grid: { display: false }, ticks: { color: '#284b50', font: { weight: '600', size: 11 } } },
  },
}))

// Gráfico de pizza — níveis de clientes
const coresNivel = { A: '#8cb3ad', B: '#527d80', C: '#284b50' }

const fatiasNivel = computed(() =>
  ['A', 'B', 'C'].map((nivel) => {
    const item = porNivel.value.find((n) => n.nivel === nivel)
    return {
      nivel,
      percentual: item?.percentual || 0,
      clientes: item?.clientes || 0,
      cor: coresNivel[nivel],
    }
  })
)

const pieData = computed(() => ({
  labels: fatiasNivel.value.map((f) => `Clientes ${f.nivel}`),
  datasets: [
    {
      data: fatiasNivel.value.map((f) => f.percentual),
      backgroundColor: fatiasNivel.value.map((f) => f.cor),
      borderColor: '#ffffff',
      borderWidth: 1.5,
    },
  ],
}))

const pieOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx) => {
          const f = fatiasNivel.value[ctx.dataIndex]
          return ` ${f.percentual}% (${f.clientes} clientes)`
        },
      },
    },
  },
}

async function trocarLote(event) {
  const id = Number(event.target.value)
  if (!id) return
  try {
    const lote = await analyticsStore.carregarLotePorId(id)
    if (lote) {
      uiStore.mostrarToast({
        tipo: 'info',
        mensagem: `Exibindo Lote #${lote.loteId} (${lote.arquivoNome}).`,
        duracao: 2800,
      })
    }
  } catch (e) {
    uiStore.mostrarToast({
      tipo: 'error',
      titulo: 'Erro ao trocar lote',
      mensagem: e.message || 'Não foi possível carregar esta planilha.',
    })
  }
}

function formatarMoedaCurta(valor) {
  if (valor === null || valor === undefined) return '—'
  const num = Number(valor)
  if (!Number.isFinite(num)) return '—'
  if (num >= 1_000_000) {
    return `R$ ${(num / 1_000_000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} mi`
  }
  if (num >= 1_000) {
    return `R$ ${(num / 1_000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mil`
  }
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatarInteiro(valor) {
  return Number(valor || 0).toLocaleString('pt-BR')
}

function formatarMes(ym) {
  if (!ym || !ym.includes('-')) return ym || ''
  const [ano, mes] = ym.split('-')
  const nomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
  const idx = Number(mes) - 1
  return `${nomes[idx] || mes}/${ano}`
}
</script>

<template>
  <div class="min-h-[calc(100dvh-72px)] bg-white pb-8 font-sans text-[#233f47] antialiased">
    <main class="mx-auto max-w-6xl px-4 pt-5 sm:px-8 sm:pt-6">
      <!-- Boas-vindas e Seletor de Lote -->
      <div class="mb-6 flex flex-col justify-between gap-4 sm:mb-8 sm:flex-row sm:items-center">
        <div>
          <h1 class="text-2xl font-normal text-[#284b50] sm:text-3xl">
            <span class="font-bold underline decoration-[#284b50] underline-offset-8">Bem-vindo, </span>
            <span class="font-light text-[#4a686c]"> {{ authStore.nomeUsuario }}</span>
          </h1>
          <p v-if="analyticsStore.loteAtual" class="mt-2 text-xs text-[#6c7e7d]">
            Exibindo análise de <strong class="break-all">{{ analyticsStore.loteAtual.arquivoNome }}</strong>
            <span v-if="analyticsStore.loteAtual.loteId"> (Lote #{{ analyticsStore.loteAtual.loteId }})</span>
          </p>
        </div>

        <!-- Seletor de Planilha/Lote Processado -->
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
            class="min-w-0 flex-1 cursor-pointer border-0 bg-transparent text-xs font-semibold text-[#284b50] outline-none sm:max-w-56 sm:text-sm"
          >
            <option v-for="lote in lotesProcessados" :key="lote.id" :value="lote.id">
              #{{ lote.id }} — {{ lote.arquivoNome }}
            </option>
          </select>
        </div>
      </div>

      <!-- Skeleton Loading -->
      <DashboardSkeleton v-if="analyticsStore.carregando" />

      <!-- Erro de conexão -->
      <div
        v-else-if="analyticsStore.erro"
        class="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
      >
        <p class="text-sm font-semibold text-red-700">{{ analyticsStore.erro }}</p>
        <button
          type="button"
          @click="analyticsStore.carregarUltimoLote(true)"
          class="mt-4 min-h-10 cursor-pointer rounded-full bg-[#284b50] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#1f3d42]"
        >
          Tentar novamente
        </button>
      </div>

      <!-- Estado vazio (nenhuma planilha enviada ainda) -->
      <div
        v-else-if="!analyticsStore.temDados"
        class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#c7d6d0] bg-[#f7f8f3] px-6 py-14 text-center sm:py-16"
      >
        <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#284b50] text-white shadow-sm">
          <svg class="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        </div>
        <h2 class="mt-5 text-xl font-bold text-[#284b50]">Nenhuma planilha analisada ainda</h2>
        <p class="mt-2 max-w-md text-sm text-[#6c7e7d]">
          Faça o upload de uma planilha Excel ou CSV para que o backend Java valide os dados e o serviço Python gere os indicadores e insights da sua carteira.
        </p>
        <button
          type="button"
          @click="router.push('/upload')"
          class="mt-6 min-h-11 cursor-pointer rounded-full bg-[#284b50] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#1f3d42]"
        >
          Enviar primeira planilha →
        </button>
      </div>

      <!-- Dashboard com dados reais do Python -->
      <template v-else>
        <!-- Grid Principal do Dashboard -->
        <div class="mb-6 grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12">
          <!-- Coluna Esquerda: Cards de Métricas Rápidas -->
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:col-span-4 lg:grid-cols-1">
            <!-- Card 1 -->
            <div class="flex items-center justify-between rounded-2xl border border-[#dfe7e1] bg-white p-4 shadow-sm">
              <div class="flex items-center gap-3">
                <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#284b50] text-white sm:h-12 sm:w-12">
                  <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="1.8"
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                </div>
                <span class="text-sm font-semibold text-[#284b50]">Total de Clientes</span>
              </div>
              <span class="text-xl font-bold text-[#284b50] sm:text-2xl">{{ formatarInteiro(resumo.totalClientes) }}</span>
            </div>

            <!-- Card 2 -->
            <div class="flex items-center justify-between rounded-2xl border border-[#dfe7e1] bg-white p-4 shadow-sm">
              <div class="flex items-center gap-3">
                <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#284b50] text-white sm:h-12 sm:w-12">
                  <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="1.8"
                      d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                    />
                    <circle cx="12" cy="12" r="3" stroke-width="1.8" />
                  </svg>
                </div>
                <span class="text-sm font-semibold text-[#284b50]">Serviços Contratados</span>
              </div>
              <span class="text-xl font-bold text-[#284b50] sm:text-2xl">{{ formatarInteiro(totalContratos) }}</span>
            </div>

            <!-- Card 3 -->
            <div class="flex items-center justify-between rounded-2xl border border-[#dfe7e1] bg-white p-4 shadow-sm">
              <div class="flex items-center gap-3">
                <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#284b50] text-white sm:h-12 sm:w-12">
                  <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="1.8"
                      d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z"
                    />
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="1.8"
                      d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z"
                    />
                  </svg>
                </div>
                <span class="text-sm font-semibold text-[#284b50]">Segmentos Atendidos</span>
              </div>
              <span class="text-xl font-bold text-[#284b50] sm:text-2xl">{{ formatarInteiro(totalSegmentos) }}</span>
            </div>

            <!-- Card 4 -->
            <div class="flex items-center justify-between rounded-2xl border border-[#dfe7e1] bg-white p-4 shadow-sm">
              <div class="flex items-center gap-3">
                <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#284b50] text-white sm:h-12 sm:w-12">
                  <svg class="h-6 w-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                </div>
                <span class="text-sm font-semibold text-[#284b50]">Clientes Nível A</span>
              </div>
              <span class="text-xl font-bold text-[#284b50] sm:text-2xl">{{ formatarInteiro(clientesNivelA) }}</span>
            </div>
          </div>

          <!-- Coluna Centro: Faturamento Médio + Gráfico de Evolução Mensal -->
          <div
            class="relative flex min-h-[280px] flex-col justify-between overflow-hidden rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-sm sm:min-h-[300px] lg:col-span-4"
          >
            <div>
              <h3 class="text-center text-base font-bold text-[#284b50]">Faturamento Médio</h3>
              <p class="mt-2 text-center text-2xl font-extrabold text-[#284b50] sm:text-3xl">
                {{ formatarMoedaCurta(resumo.media) }}
              </p>
              <p class="mt-1 text-center text-xs text-[#6c7e7d]">
                Total: <strong>{{ formatarMoedaCurta(resumo.faturamentoTotal) }}</strong> • Mediana:
                <strong>{{ formatarMoedaCurta(resumo.mediana) }}</strong>
              </p>
            </div>

            <!-- Gráfico de Onda dinâmico em SVG -->
            <div class="relative mt-4 h-40 w-full sm:h-44">
              <Line
                v-if="porMes.length"
                :data="lineData"
                :options="lineOptions"
                aria-label="Evolução mensal do faturamento"
                role="img"
              />

              <div
                class="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#284b50] px-3 py-1 text-[10px] font-semibold text-white shadow"
              >
                {{ periodoMeses }}
              </div>
            </div>
          </div>

          <!-- Coluna Direita: Serviços e Barras -->
          <div class="flex flex-col justify-between rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-sm lg:col-span-4">
            <h3 class="mb-4 text-center text-base font-bold text-[#284b50]">Serviços mais contratados</h3>

            <div>
              <div v-if="porServico.length" class="relative h-56 w-full">
                <Bar :data="servicosData" :options="servicosOptions" aria-label="Serviços mais contratados" role="img" />
              </div>
              <p v-if="!porServico.length" class="py-8 text-center text-xs text-[#718281]">
                Nenhum serviço encontrado neste lote.
              </p>
            </div>
          </div>
        </div>

        <!-- Banner Informativo (Insight gerado pelo Python) -->
        <div
          class="mb-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#dfe7e1] bg-white px-5 py-4 shadow-sm sm:flex-row sm:px-6"
        >
          <p class="text-center text-sm font-semibold text-[#284b50] sm:text-left">
            {{ bannerInsight }}
          </p>
          <RouterLink
            to="/insights"
            class="inline-flex min-h-9 shrink-0 items-center rounded-full bg-[#f7f8f3] px-4 py-1.5 text-xs font-bold text-[#284b50] no-underline transition hover:bg-[#e8efea]"
          >
            Ver todos os insights →
          </RouterLink>
        </div>

        <!-- Seção Inferior: Gráfico de Pizza + Tabela de Segmentos -->
        <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <!-- Gráfico de Pizza (Níveis de Clientes) -->
          <div class="flex flex-col justify-between rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-sm lg:col-span-5">
            <h3 class="mb-4 text-lg font-bold leading-tight text-[#284b50]">
              Níveis de Clientes<br />Atendidos
            </h3>

            <div class="flex flex-col-reverse items-center justify-between gap-5 sm:flex-row">
              <!-- Legenda -->
              <div class="w-full space-y-3 text-xs font-semibold sm:w-auto">
                <div v-for="fatia in fatiasNivel" :key="fatia.nivel" class="flex items-center gap-2">
                  <span class="inline-block h-3 w-3 shrink-0 rounded-sm" :style="{ backgroundColor: fatia.cor }"></span>
                  <span class="text-[#557174]">
                    Clientes {{ fatia.nivel }}
                    <strong class="ml-1 text-[#284b50]">{{ fatia.percentual }}%</strong>
                    <span class="ml-1 font-normal text-[#8a9e9c]">({{ fatia.clientes }})</span>
                  </span>
                </div>
              </div>

              <!-- SVG Pie Chart dinâmico -->
              <div class="relative h-36 w-36 shrink-0 sm:h-40 sm:w-40">
                <Pie :data="pieData" :options="pieOptions" role="img" aria-label="Distribuição de clientes por nível A, B e C" />
              </div>
            </div>
          </div>

          <!-- Tabela de Segmentos × Nível -->
          <div class="overflow-x-auto rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-sm lg:col-span-7">
            <table class="w-full min-w-[440px] text-left text-sm">
              <thead>
                <tr class="border-b border-[#dfe7e1] text-xs font-medium text-[#8a9e9c]">
                  <th class="pb-3 font-normal">Segmento</th>
                  <th class="pb-3 text-center font-normal">Nível A</th>
                  <th class="pb-3 text-center font-normal">Nível B</th>
                  <th class="pb-3 text-center font-normal">Nível C</th>
                  <th class="pb-3 text-right font-normal">Faturamento</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#f0f4f1] font-semibold text-[#284b50]">
                <tr v-for="seg in porSegmento" :key="seg.segmento">
                  <td class="py-3.5 pr-3">
                    {{ seg.segmento }}
                    <span class="ml-1 text-xs font-normal text-[#8a9e9c]">({{ seg.clientes }})</span>
                  </td>
                  <td class="py-3.5 text-center">{{ seg.nivelA ?? '—' }}</td>
                  <td class="py-3.5 text-center">{{ seg.nivelB ?? '—' }}</td>
                  <td class="py-3.5 text-center">{{ seg.nivelC ?? '—' }}</td>
                  <td class="whitespace-nowrap py-3.5 text-right text-xs sm:text-sm">{{ formatarMoedaCurta(seg.faturamentoTotal) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </main>
  </div>
</template>
