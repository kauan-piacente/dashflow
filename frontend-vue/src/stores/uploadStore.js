import { defineStore } from 'pinia'
import api, { extrairMensagemErro } from '../services/api'
import { useAnalyticsStore } from './analyticsStore'
import { useUiStore } from './uiStore'

const COLUNAS_OBRIGATORIAS = [
  'codigo_cliente',
  'nome_cliente',
  'consultor',
  'segmento',
  'nivel_cliente',
  'faturamento_anual',
  'servicos_contratados',
  'data_contratacao',
]

const ALIASES_COLUNAS = {
  codigo: 'codigo_cliente',
  codigo_cliente: 'codigo_cliente',
  codigo_do_cliente: 'codigo_cliente',
  codigocliente: 'codigo_cliente',
  nome: 'nome_cliente',
  nome_cliente: 'nome_cliente',
  nome_do_cliente: 'nome_cliente',
  nome_empresa: 'nome_cliente',
  nomecliente: 'nome_cliente',
  consultor: 'consultor',
  segmento: 'segmento',
  nivel: 'nivel_cliente',
  nivel_cliente: 'nivel_cliente',
  nivel_do_cliente: 'nivel_cliente',
  nivelcliente: 'nivel_cliente',
  faturamento: 'faturamento_anual',
  faturamento_anual: 'faturamento_anual',
  faturamentoanual: 'faturamento_anual',
  servicos: 'servicos_contratados',
  servicos_contratados: 'servicos_contratados',
  servicoscontratados: 'servicos_contratados',
  data: 'data_contratacao',
  data_contratacao: 'data_contratacao',
  data_de_contratacao: 'data_contratacao',
  datacontratacao: 'data_contratacao',
  cidade: 'cidade',
  uf: 'uf',
  estado: 'uf',
}

const MAPA_SEGMENTOS = {
  ind: 'Indústria',
  industria: 'Indústria',
  industrial: 'Indústria',
  com: 'Comércio',
  comercio: 'Comércio',
  comercial: 'Comércio',
  serv: 'Serviços',
  servico: 'Serviços',
  servicos: 'Serviços',
  saude: 'Saúde',
  edu: 'Educação',
  educacao: 'Educação',
  tec: 'Tecnologia',
  ti: 'Tecnologia',
  tecnologia: 'Tecnologia',
}

const PARTICULAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e'])
const RE_CODIGO_CLIENTE = /^[A-Za-z0-9_-]{1,60}$/
const ANO_MINIMO_DATA = 1990
const LIMITE_FATURAMENTO = 1_000_000_000_000
const TAMANHOS_MAXIMOS = {
  codigo_cliente: 60,
  nome_cliente: 255,
  consultor: 120,
  segmento: 80,
  nivel_cliente: 20,
  servicos_contratados: 400,
  cidade: 120,
  uf: 10,
}

function normalizarCabecalho(nome) {
  const semAcento = String(nome || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  const chave = semAcento
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return ALIASES_COLUNAS[chave] || chave
}

function normalizarChaveSimples(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function parseNumero(valor) {
  if (valor === null || valor === undefined || valor === '') return null
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null
  let t = String(valor)
    .replace(/R\$/gi, '')
    .replace(/\u00a0/g, '')
    .replace(/\s/g, '')
  if (!/^-?[0-9.,]+$/.test(t)) return null
  const temPonto = t.includes('.')
  const temVirgula = t.includes(',')
  if (temPonto && temVirgula) {
    t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '')
  } else if (temVirgula) {
    t = (t.match(/,/g) || []).length > 1 ? t.replace(/,/g, '') : t.replace(',', '.')
  } else if (temPonto && /^-?\d{1,3}(\.\d{3})+$/.test(t)) {
    t = t.replace(/\./g, '')
  }
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

function validarCalendario(ano, mes, dia) {
  if (ano < ANO_MINIMO_DATA || mes < 1 || mes > 12 || dia < 1 || dia > 31) return ''
  const d = new Date(ano, mes - 1, dia)
  if (Number.isNaN(d.getTime()) || d.getFullYear() !== ano || d.getMonth() + 1 !== mes || d.getDate() !== dia) {
    return ''
  }
  return `${String(ano).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

function formatarDataIso(valor) {
  if (valor === null || valor === undefined || valor === '') return ''
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    return validarCalendario(valor.getFullYear(), valor.getMonth() + 1, valor.getDate())
  }
  const texto = String(valor).trim()
  const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/)
  if (iso) {
    return validarCalendario(Number(iso[1]), Number(iso[2]), Number(iso[3]))
  }
  const br = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (br) {
    return validarCalendario(Number(br[3]), Number(br[2]), Number(br[1]))
  }
  return ''
}

export const useUploadStore = defineStore('upload', {
  state: () => ({
    arquivo: null,
    dados: [],
    etapa: 0,
    mensagem: 'Aguardando anexo do arquivo',
    erro: '',
    erroEnvio: '',
    errosValidacao: [],
    processando: false,
    enviandoBackend: false,
    gerandoPdf: false,
    resultadoEtl: null,
  }),

  getters: {
    estatisticas: (state) => {
      const totalLinhas = state.dados.length
      if (totalLinhas === 0) {
        return null
      }

      const colunas = Object.keys(state.dados[0] || {}).filter((k) => !k.startsWith('_'))
      const totalColunas = colunas.length

      const primeiraLinha = state.dados[0] || {}
      const colunasPresentes = COLUNAS_OBRIGATORIAS.filter((c) => c in primeiraLinha)
      const colunasAusentes = COLUNAS_OBRIGATORIAS.filter((c) => !(c in primeiraLinha))

      let conflitosDuplicidade = 0
      let conflitosCamposVazios = 0
      let conflitosNivelInvalido = 0
      let conflitosFaturamentoInvalido = 0

      for (const erro of state.errosValidacao) {
        if (erro.includes('duplicado')) conflitosDuplicidade++
        else if (erro.includes('é obrigatório')) conflitosCamposVazios++
        else if (erro.includes('nível') && erro.includes('inválido')) conflitosNivelInvalido++
        else if (erro.includes('faturamento') && erro.includes('inválido')) conflitosFaturamentoInvalido++
      }

      let linhasComConflito = 0
      for (const reg of state.dados) {
        if (reg._problemas && reg._problemas.length > 0) {
          linhasComConflito++
        }
      }

      if (linhasComConflito === 0 && state.errosValidacao.length > 0) {
        const linhasComErro = new Set()
        for (const erro of state.errosValidacao) {
          const match = erro.match(/Linha (\d+):/)
          if (match) linhasComErro.add(match[1])
        }
        linhasComConflito = linhasComErro.size
      }

      const linhasValidas = Math.max(0, totalLinhas - linhasComConflito)
      const taxaConformidade = totalLinhas > 0 ? (linhasValidas / totalLinhas) * 100 : 100

      const faturamentos = state.dados
        .map((d) => parseNumero(d.faturamento_anual))
        .filter((f) => f !== null && f > 0)

      let faturamentoTotal = 0
      let faturamentoMaximo = faturamentos.length > 0 ? faturamentos[0] : 0
      let faturamentoMinimo = faturamentos.length > 0 ? faturamentos[0] : 0
      for (const f of faturamentos) {
        faturamentoTotal += f
        if (f > faturamentoMaximo) faturamentoMaximo = f
        if (f < faturamentoMinimo) faturamentoMinimo = f
      }
      const faturamentoMedio = faturamentos.length > 0 ? faturamentoTotal / faturamentos.length : 0

      const contagemNivel = { A: 0, B: 0, C: 0, Outros: 0 }
      for (const reg of state.dados) {
        const n = String(reg.nivel_cliente || '').trim().toUpperCase()
        if (n === 'A') contagemNivel.A++
        else if (n === 'B') contagemNivel.B++
        else if (n === 'C') contagemNivel.C++
        else contagemNivel.Outros++
      }

      const contagemSegmento = {}
      for (const reg of state.dados) {
        const seg = reg.segmento || 'Não informado'
        contagemSegmento[seg] = (contagemSegmento[seg] || 0) + 1
      }

      const contagemUF = {}
      for (const reg of state.dados) {
        const uf = reg.uf || 'Não informado'
        contagemUF[uf] = (contagemUF[uf] || 0) + 1
      }

      const consultores = new Set(
        state.dados
          .map((d) => d.consultor)
          .filter((c) => c && String(c).trim())
      )

      return {
        nomeArquivo: state.arquivo?.name || 'arquivo.xlsx',
        tamanhoArquivoBytes: state.arquivo?.size || 0,
        tamanhoArquivoFormatado: state.arquivo?.size
          ? `${(state.arquivo.size / 1024).toFixed(1)} KB`
          : '0 KB',
        dataProcessamento: new Date().toLocaleString('pt-BR'),
        totalLinhas,
        totalColunas,
        colunas,
        colunasObrigatoriasEsperadas: COLUNAS_OBRIGATORIAS.length,
        colunasPresentes: colunasPresentes.length,
        colunasAusentes,
        totalConflitos: state.errosValidacao.length,
        conflitosDuplicidade,
        conflitosCamposVazios,
        conflitosNivelInvalido,
        conflitosFaturamentoInvalido,
        linhasValidas,
        linhasComConflito,
        taxaConformidade: Number(taxaConformidade.toFixed(1)),
        faturamentoTotal,
        faturamentoMedio: Number(faturamentoMedio.toFixed(2)),
        faturamentoMaximo,
        faturamentoMinimo,
        contagemNivel,
        contagemSegmento,
        contagemUF,
        totalConsultores: consultores.size,
      }
    },
  },

  actions: {
    selecionarArquivo(arquivo) {
      this.limparArquivo()

      if (!arquivo) {
        return
      }

      const extensao = arquivo.name.split('.').pop().toLowerCase()
      if (!['xlsx', 'xls', 'csv'].includes(extensao)) {
        this.erro = 'Selecione um arquivo Excel (.xlsx, .xls) ou CSV (.csv).'
        return
      }

      const tamanhoMaximo = 10 * 1024 * 1024
      if (arquivo.size > tamanhoMaximo) {
        this.erro = 'O arquivo deve possuir no máximo 10 MB.'
        return
      }

      this.arquivo = arquivo
      this.etapa = 1
      this.mensagem = 'Arquivo selecionado e pronto para processamento.'
    },

    async processarArquivo() {
      if (!this.arquivo) {
        this.erro = 'Selecione um arquivo antes de iniciar o processamento.'
        return
      }

      this.processando = true
      this.erro = ''
      this.erroEnvio = ''
      this.errosValidacao = []
      this.resultadoEtl = null

      try {
        this.etapa = 2
        this.mensagem = 'Capturando dados da planilha...'
        await this.aguardar(60)
        await this.lerPlanilha()
      } catch (erro) {
        console.error('Erro durante o processamento:', erro)
        this.erro = erro.message || 'Não foi possível processar a planilha.'
      } finally {
        this.processando = false
      }
    },

    async lerPlanilha() {
      const [buffer, modXlsx] = await Promise.all([
        this.arquivo.arrayBuffer(),
        import('xlsx'),
      ])
      const XLSX = modXlsx.default?.read ? modXlsx.default : modXlsx
      const workbook = XLSX.read(buffer, {
        type: 'array',
        cellDates: true,
      })

      if (!workbook.SheetNames.length) {
        throw new Error('O arquivo não possui nenhuma aba válida.')
      }

      const nomeAba = workbook.SheetNames.includes('upload_clientes')
        ? 'upload_clientes'
        : workbook.SheetNames[0]

      const planilha = workbook.Sheets[nomeAba]
      const brutos = XLSX.utils.sheet_to_json(planilha, { defval: null })

      if (brutos.length === 0) {
        throw new Error('A planilha não possui registros.')
      }

      // Normaliza cabeçalhos para o formato esperado pelo backend e pelo Python
      this.dados = brutos.map((linha, idx) => {
        const normalizada = { _numeroLinha: idx + 2 }
        for (const [chave, valor] of Object.entries(linha)) {
          const col = normalizarCabecalho(chave)
          if (col && !(col in normalizada)) {
            normalizada[col] = valor
          }
        }
        return normalizada
      })

      this.mensagem = `${this.dados.length} registros capturados da aba "${nomeAba}".`
      await this.aguardar(60)

      this.etapa = 3
      this.mensagem = 'Validando os dados...'
      await this.aguardar(60)
      await this.validarDados()
    },

    async validarDados() {
      this.errosValidacao = []
      const primeiraLinha = this.dados[0] || {}
      const colunasAusentes = COLUNAS_OBRIGATORIAS.filter((coluna) => !(coluna in primeiraLinha))

      for (const coluna of colunasAusentes) {
        this.errosValidacao.push(`Coluna obrigatória ausente: ${coluna}`)
      }

      const codigosEncontrados = new Set()

      this.dados.forEach((registro, index) => {
        const linha = registro._numeroLinha || index + 2
        registro._problemas = []

        for (const coluna of COLUNAS_OBRIGATORIAS) {
          if (colunasAusentes.includes(coluna)) {
            registro._problemas.push(`Coluna ${coluna} ausente`)
            continue
          }
          const valor = registro[coluna]
          if (valor === null || valor === undefined || String(valor).trim() === '') {
            const msg = `Linha ${linha}: ${coluna} é obrigatório.`
            this.errosValidacao.push(msg)
            registro._problemas.push(`Campo ${coluna} é obrigatório`)
          }
        }

        for (const [campo, max] of Object.entries(TAMANHOS_MAXIMOS)) {
          const val = String(registro[campo] ?? '').trim()
          if (val.length > max) {
            const msg = `Linha ${linha}: ${campo} excede ${max} caracteres.`
            this.errosValidacao.push(msg)
            registro._problemas.push(`${campo} excede ${max} caracteres`)
          }
        }

        // Validação de segmento contra a lista oficial
        const segBruto = registro.segmento
        if (segBruto !== null && segBruto !== undefined && String(segBruto).trim() !== '') {
          const segOficial = this.padronizarSegmento(segBruto, true)
          if (!segOficial) {
            const msg = `Linha ${linha}: segmento "${segBruto}" não reconhecido.`
            this.errosValidacao.push(msg)
            registro._problemas.push(`Segmento "${segBruto}" não reconhecido`)
          }
        }

        // Validação do nível
        const nivel = String(registro.nivel_cliente ?? '').trim().toUpperCase()
        if (nivel && !['A', 'B', 'C'].includes(nivel)) {
          const msg = `Linha ${linha}: nível "${registro.nivel_cliente}" é inválido.`
          this.errosValidacao.push(msg)
          registro._problemas.push(`Nível "${registro.nivel_cliente}" inválido`)
        }

        // Validação do faturamento (suporta R$, ponto de milhar e vírgula decimal)
        if (registro.faturamento_anual !== null && registro.faturamento_anual !== undefined && String(registro.faturamento_anual).trim() !== '') {
          const faturamento = parseNumero(registro.faturamento_anual)
          if (faturamento === null || faturamento <= 0 || faturamento >= LIMITE_FATURAMENTO) {
            const msg = `Linha ${linha}: faturamento anual inválido.`
            this.errosValidacao.push(msg)
            registro._problemas.push('Faturamento anual inválido')
          }
        }

        // Validação dos serviços contratados (não aceitar apenas separadores)
        if (registro.servicos_contratados !== null && registro.servicos_contratados !== undefined && String(registro.servicos_contratados).trim() !== '') {
          if (this.tratarServicos(registro.servicos_contratados).length === 0) {
            const msg = `Linha ${linha}: nenhum serviço informado.`
            this.errosValidacao.push(msg)
            registro._problemas.push('Nenhum serviço informado')
          }
        }

        // Validação da data de contratação
        if (registro.data_contratacao !== null && registro.data_contratacao !== undefined && String(registro.data_contratacao).trim() !== '') {
          const dataIso = formatarDataIso(registro.data_contratacao)
          if (!dataIso) {
            const msg = `Linha ${linha}: data de contratação inválida.`
            this.errosValidacao.push(msg)
            registro._problemas.push('Data de contratação inválida')
          }
        }

        // Validação de UF (se informada)
        const uf = String(registro.uf ?? '').trim()
        if (uf && !/^[A-Za-z]{2}$/.test(uf)) {
          const msg = `Linha ${linha}: UF "${uf}" inválida.`
          this.errosValidacao.push(msg)
          registro._problemas.push(`UF "${uf}" inválida`)
        }

        // Validação de formato e duplicidade de código
        const codigo = String(registro.codigo_cliente ?? '').trim().toUpperCase()
        if (codigo) {
          if (!RE_CODIGO_CLIENTE.test(codigo)) {
            const msg = `Linha ${linha}: código "${codigo}" inválido (use apenas letras, números, '-' ou '_').`
            this.errosValidacao.push(msg)
            registro._problemas.push('Código em formato inválido')
          }
          if (codigosEncontrados.has(codigo)) {
            const msg = `Linha ${linha}: código ${codigo} duplicado.`
            this.errosValidacao.push(msg)
            registro._problemas.push(`Código ${codigo} duplicado`)
          }
          codigosEncontrados.add(codigo)
        }
      })

      this.etapa = 4
      this.mensagem =
        this.errosValidacao.length > 0
          ? `Validação com ${this.errosValidacao.length} problema(s). Tratando os dados...`
          : 'Validação concluída. Tratando os dados...'

      await this.tratarDados()
    },

    async tratarDados() {
      await this.aguardar(60)

      this.dados = this.dados.map((registro, index) => {
        const faturamentoNum = parseNumero(registro.faturamento_anual)
        const dataIso = formatarDataIso(registro.data_contratacao)
        return {
          ...registro,
          _numeroLinha: registro._numeroLinha || index + 2,
          _problemas: registro._problemas || [],
          codigo_cliente:
            registro.codigo_cliente !== null && registro.codigo_cliente !== undefined
              ? String(registro.codigo_cliente).trim().toUpperCase()
              : '',
          nome_cliente: this.formatarTexto(registro.nome_cliente),
          consultor: this.formatarTexto(registro.consultor),
          segmento: this.padronizarSegmento(registro.segmento),
          nivel_cliente:
            registro.nivel_cliente !== null && registro.nivel_cliente !== undefined
              ? String(registro.nivel_cliente).trim().toUpperCase()
              : '',
          faturamento_anual: faturamentoNum !== null ? faturamentoNum : (registro.faturamento_anual ?? ''),
          servicos_contratados: this.tratarServicos(registro.servicos_contratados),
          data_contratacao: dataIso || (registro.data_contratacao ?? ''),
          cidade: registro.cidade ? this.formatarTexto(registro.cidade) : '',
          uf:
            registro.uf !== null && registro.uf !== undefined
              ? String(registro.uf).trim().toUpperCase()
              : '',
        }
      })

      // Envia automaticamente as linhas válidas para o Backend Java -> ETL Python
      await this.enviarParaBackend()
    },

    async enviarParaBackend() {
      const linhasValidas = this.dados.filter((reg) => !reg._problemas || reg._problemas.length === 0)
      const descartadas = this.dados.length - linhasValidas.length

      if (linhasValidas.length === 0) {
        this.etapa = 5
        this.erroEnvio = 'Nenhuma linha válida para enviar ao servidor. Corrija os erros na planilha e tente novamente.'
        this.mensagem = `${this.dados.length} registros verificados, porém nenhum está válido para análise.`
        return
      }

      this.enviandoBackend = true
      this.erroEnvio = ''
      this.mensagem = `Enviando ${linhasValidas.length} registro(s) válido(s) para análise em Python...`

      try {
        const payload = {
          arquivoNome: this.arquivo?.name || 'planilha.xlsx',
          descartadas,
          linhas: linhasValidas.map((reg) => ({
            numeroLinha: reg._numeroLinha,
            codigoCliente: reg.codigo_cliente,
            nomeCliente: reg.nome_cliente,
            consultor: reg.consultor,
            segmento: reg.segmento,
            nivelCliente: reg.nivel_cliente,
            faturamentoAnual:
              typeof reg.faturamento_anual === 'number'
                ? reg.faturamento_anual.toFixed(2)
                : String(reg.faturamento_anual ?? ''),
            servicosContratados: Array.isArray(reg.servicos_contratados)
              ? reg.servicos_contratados.join('; ')
              : String(reg.servicos_contratados ?? ''),
            dataContratacao: formatarDataIso(reg.data_contratacao) || String(reg.data_contratacao ?? ''),
            cidade: reg.cidade || '',
            uf: reg.uf || '',
          })),
        }

        const { data } = await api.post('/uploads/validadas', payload, { timeout: 300000 })
        this.resultadoEtl = data
        this.etapa = 5

        // Atualiza imediatamente a store global de análises para Dashboard, Insights e Histórico
        const analyticsStore = useAnalyticsStore()
        analyticsStore.definirLoteAtual(data)
        await analyticsStore.carregarLotes(true)

        const qtdAnalisados = data.linhasValidas ?? linhasValidas.length
        const loteTexto = data.loteId ? ` (Lote #${data.loteId})` : ''
        this.mensagem = `${qtdAnalisados} registros processados e analisados com sucesso${loteTexto}.`

        useUiStore().mostrarToast({
          tipo: 'success',
          titulo: 'Planilha processada',
          mensagem: `${qtdAnalisados} clientes analisados${loteTexto}.`,
        })
      } catch (erro) {
        this.etapa = 5
        this.erroEnvio = extrairMensagemErro(
          erro,
          'Os dados foram validados localmente, mas não foi possível concluir o envio ao backend/Python.'
        )
        this.mensagem = 'Validação local concluída com falha no envio ao servidor de análise.'
        useUiStore().mostrarToast({
          tipo: 'error',
          titulo: 'Erro no envio',
          mensagem: this.erroEnvio,
        })
      } finally {
        this.enviandoBackend = false
      }
    },

    async baixarRelatorio() {
      if (!this.dados || !this.dados.length || this.gerandoPdf) {
        return
      }

      this.gerandoPdf = true
      try {
        const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
          import('jspdf'),
          import('jspdf-autotable'),
        ])

        const doc = new jsPDF({
          orientation: 'landscape',
          unit: 'mm',
          format: 'a4',
        })

      const pageWidth = doc.internal.pageSize.getWidth()
      const pageHeight = doc.internal.pageSize.getHeight()

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(15)
      doc.setTextColor(33, 37, 41)
      doc.text('Relatório de Processamento e Análise — Dashflow', 14, 16)

      doc.setDrawColor(210, 215, 220)
      doc.setLineWidth(0.3)
      doc.line(14, 20, pageWidth - 14, 20)

      const dataHora = new Date().toLocaleString('pt-BR')
      const totalLinhas = this.dados.length
      const totalConflitos = this.errosValidacao?.length || 0

      let linhasComProblema = 0
      this.dados.forEach((reg) => {
        if (reg._problemas && reg._problemas.length > 0) {
          linhasComProblema++
        }
      })
      const linhasValidas = Math.max(0, totalLinhas - linhasComProblema)

      const dadosResumo = [
        [
          { content: 'Arquivo:', styles: { fontStyle: 'bold' } },
          this.arquivo?.name || 'arquivo.xlsx',
          { content: 'Total de linhas lidas:', styles: { fontStyle: 'bold' } },
          String(totalLinhas),
        ],
        [
          { content: 'Data da importação:', styles: { fontStyle: 'bold' } },
          dataHora,
          { content: 'Linhas sem problemas:', styles: { fontStyle: 'bold' } },
          `${linhasValidas} de ${totalLinhas}`,
        ],
        [
          { content: 'Status ETL (Python):', styles: { fontStyle: 'bold' } },
          this.resultadoEtl?.loteId
            ? `Processado — Lote #${this.resultadoEtl.loteId}`
            : 'Somente validação local',
          { content: 'Conflitos / problemas:', styles: { fontStyle: 'bold' } },
          totalConflitos > 0 ? `${totalConflitos} em ${linhasComProblema} linha(s)` : 'Nenhum',
        ],
      ]

      autoTable(doc, {
        startY: 23,
        margin: { left: 14, right: 14 },
        body: dadosResumo,
        theme: 'plain',
        styles: {
          fontSize: 8.5,
          cellPadding: 1.5,
          textColor: [45, 50, 55],
        },
        columnStyles: {
          0: { cellWidth: 38 },
          1: { cellWidth: 110 },
          2: { cellWidth: 44 },
          3: { cellWidth: 'auto' },
        },
      })

      let currentY = doc.lastAutoTable.finalY + 6

      // Insights gerados pelo Python (se disponíveis)
      const insightsPython = this.resultadoEtl?.estatisticas?.insights || []
      if (insightsPython.length > 0) {
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(10.5)
        doc.setTextColor(33, 37, 41)
        doc.text('Insights Estatísticos (Python)', 14, currentY)

        autoTable(doc, {
          startY: currentY + 2.5,
          margin: { left: 14, right: 14 },
          body: insightsPython.map((frase, idx) => [idx + 1, frase]),
          theme: 'grid',
          styles: { fontSize: 7.5, cellPadding: 2, textColor: [45, 50, 55], lineColor: [225, 230, 235] },
          columnStyles: { 0: { cellWidth: 10, halign: 'center' }, 1: { cellWidth: 'auto' } },
        })
        currentY = doc.lastAutoTable.finalY + 8
      }

      if (totalConflitos > 0) {
        if (currentY > pageHeight - 45) {
          doc.addPage()
          currentY = 16
        }
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(10.5)
        doc.setTextColor(33, 37, 41)
        doc.text(`Problemas encontrados (${totalConflitos})`, 14, currentY)

        const conflitosBody = []
        this.dados.forEach((reg, index) => {
          if (reg._problemas && reg._problemas.length > 0) {
            reg._problemas.forEach((prob) => {
              conflitosBody.push([reg._numeroLinha || index + 2, reg.codigo_cliente || '—', prob])
            })
          }
        })

        if (conflitosBody.length === 0) {
          this.errosValidacao.forEach((erro, idx) => {
            conflitosBody.push([idx + 1, '—', erro])
          })
        }

        autoTable(doc, {
          startY: currentY + 2.5,
          margin: { left: 14, right: 14 },
          head: [['Linha', 'Código', 'Descrição do problema']],
          body: conflitosBody,
          theme: 'grid',
          headStyles: {
            fillColor: [240, 242, 245],
            textColor: [50, 50, 50],
            fontStyle: 'bold',
            fontSize: 7.5,
            cellPadding: 2,
            lineColor: [215, 220, 225],
          },
          styles: {
            fontSize: 7.5,
            cellPadding: 2,
            textColor: [50, 50, 50],
            lineColor: [225, 230, 235],
          },
          columnStyles: {
            0: { cellWidth: 16, halign: 'center' },
            1: { cellWidth: 30 },
            2: { cellWidth: 'auto' },
          },
        })

        currentY = doc.lastAutoTable.finalY + 8
      }

      if (currentY > pageHeight - 45) {
        doc.addPage()
        currentY = 16
      }

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10.5)
      doc.setTextColor(33, 37, 41)
      doc.text('Dados Processados', 14, currentY)

      const dadosBody = this.dados.map((registro, idx) => [
        idx + 1,
        registro.codigo_cliente || '—',
        registro.nome_cliente || '—',
        registro.consultor || '—',
        registro.segmento || '—',
        registro.nivel_cliente || '—',
        typeof registro.faturamento_anual === 'number'
          ? registro.faturamento_anual.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
          : registro.faturamento_anual || '—',
        Array.isArray(registro.servicos_contratados)
          ? registro.servicos_contratados.join(', ')
          : registro.servicos_contratados || '—',
        registro.data_contratacao || '—',
        [registro.cidade, registro.uf].filter(Boolean).join('/') || '—',
      ])

      autoTable(doc, {
        startY: currentY + 2.5,
        margin: { left: 14, right: 14, bottom: 12 },
        head: [['#', 'Código', 'Cliente', 'Consultor', 'Segmento', 'Nível', 'Faturamento (R$)', 'Serviços', 'Data', 'Cidade/UF']],
        body: dadosBody,
        theme: 'grid',
        headStyles: {
          fillColor: [240, 242, 245],
          textColor: [40, 40, 40],
          fontStyle: 'bold',
          fontSize: 7.5,
          cellPadding: 2.5,
          lineColor: [210, 215, 220],
        },
        styles: {
          fontSize: 7.5,
          cellPadding: 2,
          textColor: [45, 50, 55],
          lineColor: [230, 232, 235],
        },
        alternateRowStyles: {
          fillColor: [250, 251, 252],
        },
        columnStyles: {
          0: { cellWidth: 9, halign: 'center' },
          1: { cellWidth: 22 },
          2: { cellWidth: 44 },
          3: { cellWidth: 32 },
          4: { cellWidth: 24 },
          5: { cellWidth: 12, halign: 'center' },
          6: { cellWidth: 28, halign: 'right' },
          7: { cellWidth: 42 },
          8: { cellWidth: 22, halign: 'center' },
          9: { cellWidth: 28 },
        },
      })

      const totalPaginas = doc.getNumberOfPages()
      for (let i = 1; i <= totalPaginas; i++) {
        doc.setPage(i)
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(8)
        doc.setTextColor(140, 140, 140)
        doc.text(`Página ${i} de ${totalPaginas}`, pageWidth - 14, pageHeight - 6, { align: 'right' })
      }

        const nomeBase = this.arquivo?.name ? this.arquivo.name.replace(/\.[^/.]+$/, '') : 'dados'
        doc.save(`relatorio_${nomeBase}.pdf`)
        useUiStore().mostrarToast({
          tipo: 'success',
          titulo: 'Relatório gerado',
          mensagem: `Download de relatorio_${nomeBase}.pdf iniciado.`,
        })
      } catch (erro) {
        console.error('Erro ao gerar relatório PDF:', erro)
        useUiStore().mostrarToast({
          tipo: 'error',
          titulo: 'Falha ao gerar PDF',
          mensagem: 'Não foi possível gerar o relatório em PDF.',
        })
      } finally {
        this.gerandoPdf = false
      }
    },

    formatarTexto(valor) {
      if (!valor) return ''
      const limpo = String(valor).trim().replace(/\s+/g, ' ')
      if (!limpo) return ''
      return limpo
        .toLowerCase()
        .split(' ')
        .map((palavra, i) =>
          i > 0 && PARTICULAS.has(palavra)
            ? palavra
            : palavra.charAt(0).toUpperCase() + palavra.slice(1)
        )
        .join(' ')
    },

    padronizarSegmento(segmento, estrito = false) {
      if (!segmento) return ''
      const chave = normalizarChaveSimples(segmento)
      if (MAPA_SEGMENTOS[chave]) return MAPA_SEGMENTOS[chave]
      return estrito ? '' : this.formatarTexto(segmento)
    },

    tratarServicos(servicos) {
      if (!servicos) return []
      return String(servicos)
        .split(/[;,]/)
        .map((s) => s.trim())
        .filter((s) => s !== '')
    },

    aguardar(tempo) {
      return new Promise((resolve) => setTimeout(resolve, tempo))
    },

    limparArquivo() {
      this.arquivo = null
      this.dados = []
      this.etapa = 0
      this.mensagem = 'Aguardando anexo do arquivo'
      this.erro = ''
      this.erroEnvio = ''
      this.errosValidacao = []
      this.processando = false
      this.enviandoBackend = false
      this.gerandoPdf = false
      this.resultadoEtl = null
    },
  },
})
