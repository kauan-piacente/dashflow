<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useUploadStore } from '../stores/uploadStore'
import { useUiStore } from '../stores/uiStore'

const router = useRouter()
const uploadStore = useUploadStore()
const uiStore = useUiStore()

const inputArquivo = ref(null)
const arrastando = ref(false)
const LIMITE_ERROS_EXIBIDOS = 100

const etapas = [
  'Envio',
  'Captura',
  'Validação',
  'Tratamento',
  'Análise Python',
]

const colunasPrevia = computed(() =>
  uploadStore.dados.length
    ? Object.keys(uploadStore.dados[0]).filter((c) => !c.startsWith('_'))
    : []
)

const registrosPrevia = computed(() => uploadStore.dados.slice(0, 8))

const errosVisiveis = computed(() =>
  uploadStore.errosValidacao.slice(0, LIMITE_ERROS_EXIBIDOS)
)

const errosRestantes = computed(() =>
  Math.max(0, uploadStore.errosValidacao.length - LIMITE_ERROS_EXIBIDOS)
)

const temLinhasValidas = computed(() =>
  uploadStore.dados.some((reg) => !reg._problemas || reg._problemas.length === 0)
)

const insightsGerados = computed(
  () => uploadStore.resultadoEtl?.estatisticas?.insights || []
)

const etapaAtualNome = computed(() => {
  if (!uploadStore.etapa) return 'Aguardando envio'
  return etapas[Math.min(uploadStore.etapa - 1, etapas.length - 1)] || ''
})

function abrirSeletor() {
  if (uploadStore.processando || uploadStore.enviandoBackend) return
  inputArquivo.value?.click()
}

async function selecionarArquivo(event) {
  const arquivo = event.target.files?.[0]

  if (arquivo) {
    uploadStore.selecionarArquivo(arquivo)
    if (!uploadStore.erro && uploadStore.arquivo) {
      await uploadStore.processarArquivo()
    }
  }

  event.target.value = ''
}

async function soltarArquivo(event) {
  arrastando.value = false
  if (uploadStore.processando || uploadStore.enviandoBackend) return

  const arquivo = event.dataTransfer?.files?.[0]

  if (arquivo) {
    uploadStore.selecionarArquivo(arquivo)
    if (!uploadStore.erro && uploadStore.arquivo) {
      await uploadStore.processarArquivo()
    }
  }
}

async function reenviarAnalise() {
  await uploadStore.enviarParaBackend()
}

function baixarRelatorio() {
  uploadStore.baixarRelatorio()
}

async function removerArquivo() {
  if (uploadStore.processando || uploadStore.enviandoBackend) return
  if (uploadStore.dados.length > 0) {
    const confirmado = await uiStore.confirmar({
      titulo: 'Enviar outra planilha',
      mensagem: 'Deseja limpar os dados carregados nesta tela para selecionar um novo arquivo?',
      detalhe: uploadStore.resultadoEtl?.loteId
        ? `O Lote #${uploadStore.resultadoEtl.loteId} já foi salvo e continuará disponível no Histórico.`
        : '',
      textoConfirmar: 'Limpar e trocar',
      textoCancelar: 'Manter atual',
      variante: 'warning',
    })
    if (!confirmado) return
  }

  uploadStore.limparArquivo()
  if (inputArquivo.value) {
    inputArquivo.value.value = ''
  }
}

function formatarNomeColuna(coluna) {
  return coluna
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letra) => letra.toUpperCase())
}

function formatarValor(valor) {
  if (valor === null || valor === undefined || valor === '') {
    return '—'
  }
  if (Array.isArray(valor)) {
    return valor.length ? valor.join(', ') : '—'
  }
  if (valor instanceof Date) {
    return valor.toLocaleDateString('pt-BR')
  }
  if (typeof valor === 'number') {
    return valor.toLocaleString('pt-BR')
  }
  return String(valor)
}
</script>

<template>
  <section class="mx-auto w-full max-w-6xl px-4 pb-10 pt-5 sm:px-8 sm:pt-6">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div>
        <h1 class="mt-1 text-2xl font-extrabold text-[#284b50] sm:text-3xl">Importar Planilha</h1>
      </div>
    </div>

    <!-- Área de upload -->
    <div
      role="button"
      tabindex="0"
      aria-label="Selecionar ou arrastar planilha Excel ou CSV para upload"
      :aria-disabled="uploadStore.processando || uploadStore.enviandoBackend"
      @click="abrirSeletor"
      @keydown.enter.prevent="abrirSeletor"
      @keydown.space.prevent="abrirSeletor"
      @dragover.prevent="arrastando = true"
      @dragleave.prevent="arrastando = false"
      @drop.prevent="soltarArquivo"
      class="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-4 rounded-2xl border bg-white px-5 py-6 text-center shadow-[0_10px_35px_rgba(40,75,80,0.08)] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] sm:flex-row sm:gap-5 sm:px-6 sm:text-left"
      :class="[
        arrastando
          ? 'border-[#284b50] bg-[#f7f8f3]'
          : 'border-[#dfe7e1] hover:border-[#557174]',
        uploadStore.processando || uploadStore.enviandoBackend ? 'pointer-events-none opacity-85' : '',
      ]"
    >
      <input
        ref="inputArquivo"
        type="file"
        accept=".xlsx,.xls,.csv"
        class="hidden"
        @change="selecionarArquivo"
      />

      <!-- Ícone ou Spinner -->
      <svg
        v-if="!uploadStore.processando && !uploadStore.enviandoBackend"
        class="h-10 w-10 shrink-0 text-[#557174]"
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        stroke-width="1.3"
        aria-hidden="true"
      >
        <path d="M5 8a3 3 0 0 1 3-3h13l6 6v16a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V8Z" />
        <path d="M21 5v6h6" />
        <path d="M16 25V15" />
        <path d="m12 19 4-4 4 4" />
        <path d="M8 12h5" />
      </svg>

      <svg
        v-else
        class="h-10 w-10 shrink-0 animate-spin text-[#284b50]"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
      </svg>

      <div class="min-w-0">
        <p class="break-words text-sm font-semibold text-[#284b50]">
          {{
            uploadStore.enviandoBackend
              ? 'Processando análise estatística em Python...'
              : uploadStore.processando
                ? 'Processando arquivo...'
                : uploadStore.arquivo
                  ? uploadStore.arquivo.name
                  : 'Selecione o arquivo para processamento'
          }}
        </p>

        <p class="mt-1 text-xs text-[#557174]">
          {{
            uploadStore.enviandoBackend
              ? 'Enviando linhas válidas ao backend Java e salvando resultados no PostgreSQL...'
              : uploadStore.processando
                ? 'Aguarde a validação e tratamento dos dados...'
                : 'Toque ou arraste uma planilha Excel (.xlsx, .xls) ou CSV (.csv) de até 10 MB'
          }}
        </p>
      </div>
    </div>

    <!-- Etapas -->
    <div class="mx-auto mt-8 max-w-3xl sm:mt-10">
      <div class="mb-3 flex items-center justify-between text-xs font-semibold text-[#284b50] sm:hidden">
        <span>Etapa {{ uploadStore.etapa }} de {{ etapas.length }}</span>
        <span class="text-[#557174]">{{ etapaAtualNome }}</span>
      </div>

      <div class="relative grid grid-cols-5">
        <div class="absolute left-[10%] right-[10%] top-[6px] h-px bg-[#dfe7e1] sm:top-[34px]"></div>

        <div v-for="(etapa, index) in etapas" :key="etapa" class="relative flex flex-col items-center">
          <span
            class="mb-3 hidden text-center text-xs sm:mb-4 sm:block"
            :class="index < uploadStore.etapa ? 'font-semibold text-[#284b50]' : 'text-[#557174]'"
          >
            {{ etapa }}
          </span>

          <span
            class="z-10 h-3 w-3 rounded-full transition-colors"
            :class="index < uploadStore.etapa ? 'bg-[#284b50]' : 'bg-[#dfe7e1]'"
          ></span>
        </div>
      </div>
    </div>

    <!-- Status -->
    <div class="mt-6 flex justify-center sm:mt-8">
      <div
        class="w-full max-w-md rounded-xl px-4 py-3 text-center text-xs transition-colors sm:px-8"
        :class="
          uploadStore.erro || uploadStore.erroEnvio
            ? 'border border-red-200 bg-red-50 text-red-700'
            : uploadStore.errosValidacao?.length && uploadStore.etapa === 5
              ? 'border border-amber-200 bg-amber-50 text-amber-800'
              : uploadStore.etapa === 5 && uploadStore.resultadoEtl
                ? 'border border-green-200 bg-green-50 text-green-800'
                : uploadStore.arquivo
                  ? 'bg-[#edf3f1] text-[#284b50]'
                  : 'bg-[#f7f8f3] text-[#557174]'
        "
      >
        {{ uploadStore.erro || uploadStore.erroEnvio || uploadStore.mensagem }}
      </div>
    </div>

    <!-- Skeleton durante leitura / envio -->
    <div
      v-if="uploadStore.processando || uploadStore.enviandoBackend"
      class="mx-auto mt-6 max-w-6xl space-y-4"
      aria-busy="true"
      aria-label="Processando planilha"
    >
      <div class="flex flex-wrap gap-3 rounded-xl border border-[#dfe7e1] bg-white px-5 py-4">
        <div v-for="i in 5" :key="i" class="skeleton h-4 w-28"></div>
      </div>
      <div class="rounded-2xl border border-[#dfe7e1] bg-white p-5">
        <div class="mb-4 flex items-center justify-between">
          <div class="space-y-2">
            <div class="skeleton h-5 w-48"></div>
            <div class="skeleton h-3 w-64 max-w-full"></div>
          </div>
          <div class="skeleton h-8 w-36 rounded-full"></div>
        </div>
        <div class="space-y-3">
          <div v-for="i in 5" :key="i" class="skeleton h-9 w-full"></div>
        </div>
      </div>
    </div>

    <!-- Erro no envio ao backend / Python -->
    <div
      v-if="uploadStore.erroEnvio"
      class="mx-auto mt-5 flex max-w-3xl flex-col items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row"
      role="alert"
    >
      <div class="text-xs text-red-700">
        <p class="font-semibold">Não foi possível concluir a análise no servidor</p>
        <p class="mt-1 text-red-700">{{ uploadStore.erroEnvio }}</p>
      </div>
      <button
        v-if="temLinhasValidas"
        type="button"
        @click="reenviarAnalise"
        :disabled="uploadStore.enviandoBackend"
        class="min-h-10 w-full shrink-0 cursor-pointer rounded-full bg-[#284b50] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1f3d42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] disabled:opacity-60 sm:w-auto"
      >
        Tentar enviar novamente
      </button>
    </div>

    <!-- Sucesso integrado (Java + Python + PostgreSQL) -->
    <div
      v-if="uploadStore.etapa === 5 && uploadStore.resultadoEtl && !uploadStore.erroEnvio"
      class="mx-auto mt-6 max-w-4xl rounded-2xl border border-green-200 bg-green-50/70 p-5 sm:p-6"
    >
      <div class="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span class="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-0.5 text-[11px] font-bold text-green-800">
            Lote #{{ uploadStore.resultadoEtl.loteId }} salvo no banco
          </span>
          <h2 class="mt-2 text-base font-bold text-green-900">
            Análise estatística concluída pelo Python
          </h2>
          <p class="mt-1 text-xs text-green-800">
            {{ uploadStore.resultadoEtl.linhasValidas }} clientes analisados
            <template v-if="uploadStore.resultadoEtl.linhasInvalidas > 0">
              • {{ uploadStore.resultadoEtl.linhasInvalidas }} linha(s) descartada(s)
            </template>
            <template v-if="uploadStore.resultadoEtl.linhasComAviso > 0">
              • {{ uploadStore.resultadoEtl.linhasComAviso }} padronização(ões) aplicada(s)
            </template>
          </p>
        </div>

        <div class="flex w-full flex-wrap gap-2 sm:w-auto">
          <button
            type="button"
            @click="router.push('/dashboard')"
            class="min-h-10 flex-1 cursor-pointer rounded-full bg-[#284b50] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#1f3d42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] sm:flex-initial"
          >
            Abrir Dashboard →
          </button>
          <button
            type="button"
            @click="router.push('/insights')"
            class="min-h-10 flex-1 cursor-pointer rounded-full border border-[#284b50] bg-white px-5 py-2 text-xs font-bold text-[#284b50] transition hover:bg-[#f7f8f3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] sm:flex-initial"
          >
            Ver Insights
          </button>
        </div>
      </div>

      <!-- Prévia rápida dos insights gerados pelo Python -->
      <div v-if="insightsGerados.length" class="mt-4 border-t border-green-200/80 pt-4">
        <p class="text-[11px] font-bold uppercase tracking-wider text-green-800">
          Destaques identificados automaticamente
        </p>
        <ul class="mt-2 space-y-1 text-xs text-green-900">
          <li v-for="(frase, idx) in insightsGerados.slice(0, 3)" :key="idx">
            • {{ frase }}
          </li>
        </ul>
      </div>
    </div>

    <!-- Erros da validação -->
    <div
      v-if="uploadStore.errosValidacao?.length"
      class="mx-auto mt-6 max-w-4xl rounded-xl border border-amber-200 bg-amber-50 p-4 sm:p-5"
    >
      <h2 class="mb-2 text-sm font-semibold text-amber-900">
        Problemas encontrados na validação ({{ uploadStore.errosValidacao.length }})
      </h2>
      <p class="mb-3 text-xs text-amber-800">
        As linhas com erro impeditivo foram descartadas automaticamente; apenas os registros íntegros seguem para a análise.
      </p>
      <ul class="max-h-56 space-y-1 overflow-y-auto text-xs text-amber-900">
        <li v-for="(erro, index) in errosVisiveis" :key="index">
          • {{ erro }}
        </li>
      </ul>
      <p v-if="errosRestantes > 0" class="mt-2 text-xs font-semibold text-amber-900">
        + {{ errosRestantes }} outro(s) erro(s) não listado(s) aqui (baixe o relatório PDF para ver todos).
      </p>
    </div>

    <!-- Resumo rápido dos dados processados -->
    <div
      v-if="uploadStore.etapa === 5 && uploadStore.estatisticas"
      class="mx-auto mt-6 grid max-w-6xl grid-cols-2 gap-3 rounded-xl border border-[#dfe7e1] bg-white px-4 py-3.5 text-xs text-[#557174] shadow-sm sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:px-5"
    >
      <div class="flex items-center gap-1.5">
        <span class="font-semibold text-[#284b50]">Linhas lidas:</span>
        <span>{{ uploadStore.estatisticas.totalLinhas }}</span>
      </div>
      <div class="hidden h-3 w-px bg-[#dfe7e1] sm:block"></div>
      <div class="flex items-center gap-1.5">
        <span class="font-semibold text-[#284b50]">Colunas:</span>
        <span>{{ uploadStore.estatisticas.totalColunas }}</span>
      </div>
      <div class="hidden h-3 w-px bg-[#dfe7e1] sm:block"></div>
      <div class="flex items-center gap-1.5">
        <span class="font-semibold text-[#284b50]">Linhas válidas:</span>
        <span class="font-medium text-green-700">{{ uploadStore.estatisticas.linhasValidas }}</span>
      </div>
      <div class="hidden h-3 w-px bg-[#dfe7e1] sm:block"></div>
      <div class="flex items-center gap-1.5">
        <span class="font-semibold text-[#284b50]">Conflitos:</span>
        <span :class="uploadStore.estatisticas.totalConflitos > 0 ? 'font-medium text-amber-800' : 'text-[#557174]'">
          {{ uploadStore.estatisticas.totalConflitos }}
        </span>
      </div>
      <div class="hidden h-3 w-px bg-[#dfe7e1] sm:block"></div>
      <div class="col-span-2 flex items-center gap-1.5 sm:col-span-1">
        <span class="font-semibold text-[#284b50]">Faturamento:</span>
        <span>
          {{
            (uploadStore.resultadoEtl?.estatisticas?.resumo?.faturamentoTotal ??
              uploadStore.estatisticas.faturamentoTotal
            ).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
          }}
        </span>
      </div>
    </div>

    <!-- Prévia dos dados tratados -->
    <section
      v-if="uploadStore.etapa === 5 && uploadStore.dados.length"
      class="mx-auto mt-6 max-w-6xl overflow-hidden rounded-2xl border border-[#dfe7e1] bg-white shadow-[0_10px_35px_rgba(40,75,80,0.06)]"
    >
      <div
        class="flex flex-col gap-3 border-b border-[#edf0ed] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5"
      >
        <div>
          <h2 class="text-base font-bold text-[#284b50]">Prévia dos dados tratados</h2>
          <p class="mt-1 text-xs text-[#557174]">Confira os primeiros registros processados.</p>
        </div>

        <span class="w-fit rounded-full bg-[#f7f8f3] px-3 py-1.5 text-xs font-semibold text-[#557174]">
          {{ registrosPrevia.length }} de {{ uploadStore.dados.length }} registros
        </span>
      </div>

      <div class="overflow-x-auto">
        <table class="min-w-full text-left">
          <thead class="bg-[#f7f8f3]">
            <tr>
              <th
                scope="col"
                class="whitespace-nowrap border-b border-[#dfe7e1] px-4 py-3 text-[10px] font-bold uppercase tracking-wide text-[#557174] sm:px-5"
              >
                Status
              </th>

              <th
                v-for="coluna in colunasPrevia"
                :key="coluna"
                scope="col"
                class="whitespace-nowrap border-b border-[#dfe7e1] px-4 py-3 text-[10px] font-bold uppercase tracking-wide text-[#557174] sm:px-5"
              >
                {{ formatarNomeColuna(coluna) }}
              </th>
            </tr>
          </thead>

          <tbody class="divide-y divide-[#edf0ed]">
            <tr v-for="(registro, index) in registrosPrevia" :key="index" class="transition-colors hover:bg-[#fbfcfa]">
              <td class="whitespace-nowrap px-4 py-3 text-xs sm:px-5">
                <span
                  v-if="registro._problemas && registro._problemas.length > 0"
                  :title="registro._problemas.join('; ')"
                  class="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800"
                >
                  <span class="h-1.5 w-1.5 rounded-full bg-amber-500"></span>
                  Alerta ({{ registro._problemas.length }})
                </span>
                <span
                  v-else
                  class="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-[10px] font-semibold text-green-700"
                >
                  <span class="h-1.5 w-1.5 rounded-full bg-green-500"></span>
                  OK
                </span>
              </td>

              <td
                v-for="coluna in colunasPrevia"
                :key="`${index}-${coluna}`"
                :title="formatarValor(registro[coluna])"
                class="max-w-56 truncate whitespace-nowrap px-4 py-3 text-xs text-[#233f47] sm:px-5"
              >
                {{ formatarValor(registro[coluna]) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Ações de rodapé -->
    <div v-if="uploadStore.arquivo" class="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
      <button
        v-if="uploadStore.etapa === 5 && uploadStore.dados.length"
        type="button"
        :disabled="uploadStore.gerandoPdf"
        @click="baixarRelatorio"
        class="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#284b50] px-6 py-2.5 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(40,75,80,0.15)] transition-all hover:bg-[#1f3d42] hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <svg class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" aria-hidden="true">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
          />
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 11v6m0 0l-2.5-2.5M12 17l2.5-2.5" />
        </svg>
        {{ uploadStore.gerandoPdf ? 'Gerando PDF...' : 'Baixar Relatório (PDF)' }}
      </button>

      <button
        type="button"
        :disabled="uploadStore.processando || uploadStore.enviandoBackend"
        @click="removerArquivo"
        class="min-h-11 cursor-pointer rounded-full border border-[#dfe7e1] bg-white px-5 py-2.5 text-xs font-medium text-[#557174] transition-colors hover:bg-[#f7f8f3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] disabled:cursor-not-allowed disabled:opacity-50"
      >
        Enviar outra planilha
      </button>
    </div>
  </section>
</template>
