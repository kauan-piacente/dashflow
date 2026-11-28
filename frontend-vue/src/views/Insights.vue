<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAnalyticsStore } from '../stores/analyticsStore'

const router = useRouter()
const analyticsStore = useAnalyticsStore()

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
const correlacao = computed(() => est.value?.correlacao || null)
const qualidade = computed(() => est.value?.qualidade || null)
const insights = computed(() => est.value?.insights || [])

const overview = computed(() => {
  if (!resumo.value) return []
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
    {
      id: 4,
      title: 'Correlação (Pearson)',
      value:
        correlacao.value?.pearson !== null && correlacao.value?.pearson !== undefined
          ? `r = ${String(correlacao.value.pearson).replace('.', ',')}`
          : '—',
      sub: correlacao.value?.spearman !== null && correlacao.value?.spearman !== undefined
        ? `Spearman: ${String(correlacao.value.spearman).replace('.', ',')}`
        : 'Serviços × Faturamento',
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
  <div class="flex min-h-screen flex-col bg-[#FFFF] text-[#353535]">
    <div class="mx-auto w-full max-w-6xl flex-grow px-6 py-8 sm:px-10">
      <!-- Carregando -->
      <div
        v-if="analyticsStore.carregando"
        class="flex flex-col items-center justify-center rounded-2xl border border-[#dfe7e1] bg-white py-20 text-center"
      >
        <div class="h-9 w-9 animate-spin rounded-full border-4 border-[#dfe7e1] border-t-[#284b63]"></div>
        <p class="mt-4 text-sm font-medium text-[#557174]">Carregando insights estatísticos...</p>
      </div>

      <!-- Estado vazio -->
      <div
        v-else-if="!analyticsStore.temDados"
        class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#c7d6d0] bg-[#f7f8f3] px-6 py-16 text-center"
      >
        <h2 class="text-xl font-bold text-[#284b63]">Nenhum insight disponível ainda</h2>
        <p class="mt-2 max-w-md text-sm text-[#6c7e7d]">
          Envie uma planilha na tela de Upload para que o motor estatístico em Python calcule correlações, curva ABC e recomendações automáticas.
        </p>
        <button
          type="button"
          @click="router.push('/upload')"
          class="mt-6 cursor-pointer rounded-full bg-[#284b63] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#1f3a4d]"
        >
          Ir para Upload →
        </button>
      </div>

      <template v-else>
        <!-- Cabeçalho do lote -->
        <div class="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p class="text-[0.65rem] font-bold tracking-[0.16em] text-[#3c6e71]">ANÁLISE ESTATÍSTICA EM PYTHON</p>
            <h1 class="mt-1 text-3xl font-extrabold text-[#284b63]">Insights da Carteira</h1>
          </div>
          <p class="text-xs text-[#6c7e7d]">
            Base: <strong>{{ analyticsStore.loteAtual?.arquivoNome }}</strong>
            <span v-if="analyticsStore.loteAtual?.loteId"> • Lote #{{ analyticsStore.loteAtual.loteId }}</span>
          </p>
        </div>

        <!-- KPI Overview -->
        <section class="mb-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div
            v-for="item in overview"
            :key="item.id"
            class="rounded-2xl border border-[#d9d9d9] bg-[#FFFFFF] p-6 shadow-[0_4px_20px_rgba(40,75,80,0.05)] transition-transform hover:-translate-y-1"
          >
            <h3 class="text-sm font-semibold text-[#353535]/70">{{ item.title }}</h3>
            <p class="mt-3 text-2xl font-bold text-[#284b63] sm:text-3xl">{{ item.value }}</p>
            <p class="mt-2 text-xs font-semibold text-[#3c6e71]">{{ item.sub }}</p>
          </div>
        </section>

        <!-- Insights em Linguagem Natural gerados pelo Python -->
        <section
          v-if="insights.length"
          class="mb-10 rounded-2xl border border-[#dfe7e1] bg-[#f7f8f3] p-6 sm:p-8"
        >
          <div class="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 class="text-xl font-bold text-[#284b63]">Diagnóstico Automático</h2>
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

        <div class="grid gap-8 lg:grid-cols-2">
          <!-- Oportunidades por Nível de Cliente -->
          <section class="rounded-2xl border border-[#d9d9d9] bg-[#FFFFFF] p-8 shadow-[0_4px_20px_rgba(40,75,80,0.05)]">
            <div class="mb-8">
              <h2 class="text-2xl font-bold text-[#284b63]">Oportunidades por Nível</h2>
              <p class="mt-1 text-sm text-[#353535]/70">Análise de clientes ativos segmentados na Curva ABC.</p>
            </div>

            <div class="space-y-8">
              <div v-for="tier in clientTiers" :key="tier.tier" class="group flex gap-5">
                <div
                  :class="[
                    'flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-2xl font-black text-[#FFFFFF] shadow-sm transition-transform group-hover:scale-105',
                    tier.color,
                  ]"
                >
                  {{ tier.tier }}
                </div>
                <div class="flex-1 border-b border-[#d9d9d9] pb-6 last:border-0 last:pb-0">
                  <div class="mb-1 flex items-center justify-between gap-2">
                    <h3 class="text-lg font-bold text-[#284b63]">Clientes Tier {{ tier.tier }}</h3>
                    <span
                      class="rounded-full border border-[#d9d9d9] bg-[#F7F8F3] px-3 py-1 text-xs font-bold text-[#3c6e71]"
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
                      <span class="text-sm font-bold text-[#3c6e71]">
                        {{ tier.faturamento }} ({{ tier.percentualFaturamento }}%)
                      </span>
                    </div>
                    <div
                      class="inline-flex items-center gap-2 rounded-lg border border-[#d9d9d9] bg-[#F7F8F3] px-3 py-1.5"
                    >
                      <span class="text-xs font-bold text-[#353535]/60">Média:</span>
                      <span class="text-sm font-bold text-[#284b63]">{{ tier.ticketMedio }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- Padrões de Contratação e Evolução Mensal -->
          <section class="flex flex-col gap-8">
            <!-- Padrões -->
            <div
              class="flex-1 rounded-2xl border border-[#d9d9d9] bg-[#FFFFFF] p-8 shadow-[0_4px_20px_rgba(40,75,80,0.05)]"
            >
              <div class="mb-8">
                <h2 class="text-2xl font-bold text-[#284b63]">Padrões de Contratação</h2>
                <p class="mt-1 text-sm text-[#353535]/70">Adesão dos serviços na carteira analisada.</p>
              </div>

              <div class="space-y-5">
                <div v-for="pattern in porServico" :key="pattern.servico">
                  <div class="mb-2 flex items-end justify-between gap-2">
                    <div>
                      <span class="font-semibold text-[#353535]">{{ pattern.servico }}</span>
                      <span class="ml-2 text-xs text-[#718281]">({{ pattern.contratos }} contratos)</span>
                    </div>
                    <span class="text-base font-bold text-[#3c6e71]">{{ pattern.percentual }}%</span>
                  </div>
                  <div class="h-2.5 w-full overflow-hidden rounded-full border border-[#d9d9d9] bg-[#F7F8F3]">
                    <div
                      class="h-full rounded-full bg-[#3c6e71] transition-all duration-700 ease-out"
                      :style="{ width: Math.min(100, pattern.percentual) + '%' }"
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Evolução de Faturamento por Mês -->
            <div class="relative flex-1 overflow-hidden rounded-2xl bg-[#284b63] p-8 text-[#FFFFFF] shadow-lg">
              <div class="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#3c6e71]/30 blur-2xl"></div>

              <div class="relative z-10">
                <h2 class="text-2xl font-bold">Evolução de Faturamento</h2>
                <p class="mb-8 mt-2 max-w-[90%] text-sm text-[#d9d9d9]">
                  Distribuição mensal das contratações identificadas na série temporal do Python.
                </p>

                <div
                  v-if="mesesGrafico.length"
                  class="mt-4 flex h-36 items-end gap-3 border-b border-[#3c6e71] pb-2"
                >
                  <div
                    v-for="(m, idx) in mesesGrafico"
                    :key="m.mes"
                    class="group relative flex-1 cursor-pointer rounded-t-md transition-all"
                    :class="
                      idx === mesesGrafico.length - 1
                        ? 'bg-[#F7F8F3] shadow-[0_0_15px_rgba(247,248,243,0.3)] hover:opacity-90'
                        : 'bg-[#3c6e71] hover:bg-[#527d80]'
                    "
                    :style="{ height: m.altura + '%' }"
                  >
                    <span
                      class="pointer-events-none absolute -top-12 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#353535] px-2.5 py-1 text-[11px] font-bold text-[#FFFFFF] opacity-0 shadow-lg transition-opacity group-hover:opacity-100"
                    >
                      {{ formatarMoedaCurta(m.faturamento) }} ({{ m.clientes }})
                    </span>
                  </div>
                </div>
                <div
                  v-if="mesesGrafico.length"
                  class="mt-3 flex justify-between text-xs font-bold tracking-wider text-[#d9d9d9]"
                >
                  <span v-for="m in mesesGrafico" :key="m.mes" class="flex-1 text-center">{{ m.label }}</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- Top Clientes + Consultores -->
        <div class="mt-8 grid gap-8 lg:grid-cols-2">
          <!-- Top 5 Clientes -->
          <section
            v-if="topClientes.length"
            class="rounded-2xl border border-[#d9d9d9] bg-white p-6 shadow-[0_4px_20px_rgba(40,75,80,0.05)]"
          >
            <h2 class="text-lg font-bold text-[#284b63]">Top Clientes por Faturamento</h2>
            <p class="mt-1 text-xs text-[#6c7e7d]">Maiores contas identificadas na carteira atual.</p>
            <div class="mt-4 overflow-x-auto">
              <table class="w-full text-left text-xs sm:text-sm">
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
                    <td class="py-3 font-semibold text-[#284b63]">
                      {{ c.nome }}
                      <span class="block text-[11px] font-normal text-[#8a9e9c]">{{ c.codigo }}</span>
                    </td>
                    <td class="py-3 text-[#557174]">{{ c.segmento }}</td>
                    <td class="py-3 text-center">
                      <span class="rounded-full bg-[#f7f8f3] px-2.5 py-0.5 text-xs font-bold text-[#284b63]">
                        {{ c.nivel }}
                      </span>
                    </td>
                    <td class="py-3 text-right font-bold text-[#284b50]">{{ formatarMoedaCurta(c.faturamento) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <!-- Desempenho por Consultor e Qualidade ETL -->
          <section class="flex flex-col gap-6">
            <div
              v-if="porConsultor.length"
              class="rounded-2xl border border-[#d9d9d9] bg-white p-6 shadow-[0_4px_20px_rgba(40,75,80,0.05)]"
            >
              <h2 class="text-lg font-bold text-[#284b63]">Carteira por Consultor</h2>
              <div class="mt-4 space-y-3">
                <div
                  v-for="cons in porConsultor"
                  :key="cons.consultor"
                  class="flex items-center justify-between rounded-xl bg-[#f7f8f3] px-4 py-3 text-xs sm:text-sm"
                >
                  <div>
                    <p class="font-bold text-[#284b63]">{{ cons.consultor }}</p>
                    <p class="text-[11px] text-[#6c7e7d]">{{ cons.clientes }} clientes ({{ cons.percentual }}%)</p>
                  </div>
                  <div class="text-right">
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
