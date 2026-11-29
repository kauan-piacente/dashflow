import { defineStore } from 'pinia'
import api, { extrairMensagemErro } from '../services/api'

export const useAnalyticsStore = defineStore('analytics', {
  state: () => ({
    lotes: [],
    lotesCarregados: false,
    loteAtual: null,
    carregando: false,
    carregandoLotes: false,
    verificandoSaude: false,
    erro: '',
    statusServicos: {
      backend: false,
      pythonEtl: false,
      verificado: false,
    },
  }),

  getters: {
    estatisticas: (state) => state.loteAtual?.estatisticas || null,
    resumo: (state) => state.loteAtual?.estatisticas?.resumo || null,
    temDados: (state) => Boolean(state.loteAtual?.estatisticas),
  },

  actions: {
    async verificarSaude(forcar = false) {
      if (this.statusServicos.verificado && !forcar) {
        return this.statusServicos
      }
      this.verificandoSaude = true
      try {
        const { data } = await api.get('/uploads/saude')
        this.statusServicos = {
          backend: Boolean(data?.backend),
          pythonEtl: Boolean(data?.pythonEtl),
          verificado: true,
        }
      } catch {
        this.statusServicos = {
          backend: false,
          pythonEtl: false,
          verificado: true,
        }
      } finally {
        this.verificandoSaude = false
      }
      return this.statusServicos
    },

    async carregarLotes(forcar = false) {
      if (this.lotesCarregados && !forcar) {
        return this.lotes
      }
      this.carregandoLotes = true
      try {
        const { data } = await api.get('/uploads/lotes')
        this.lotes = Array.isArray(data) ? data : []
        this.lotesCarregados = true
        return this.lotes
      } catch (erro) {
        this.erro = extrairMensagemErro(erro, 'Não foi possível carregar o histórico de planilhas.')
        return []
      } finally {
        this.carregandoLotes = false
      }
    },

    async carregarUltimoLote(forcar = false) {
      if (this.loteAtual && !forcar) {
        return this.loteAtual
      }
      this.carregando = true
      this.erro = ''
      try {
        const { data } = await api.get('/uploads/ultimo')
        this.loteAtual = data
        return data
      } catch (erro) {
        if (erro.response?.status === 404) {
          this.loteAtual = null
          this.erro = ''
          return null
        }
        this.erro = extrairMensagemErro(erro, 'Não foi possível carregar os dados do dashboard.')
        return null
      } finally {
        this.carregando = false
      }
    },

    async carregarLotePorId(id) {
      if (!id) return null
      if (this.loteAtual?.loteId === id && this.loteAtual?.estatisticas) {
        return this.loteAtual
      }
      this.carregando = true
      this.erro = ''
      try {
        const { data } = await api.get(`/uploads/${id}`)
        this.loteAtual = data
        return data
      } catch (erro) {
        this.erro = extrairMensagemErro(erro, 'Não foi possível carregar as estatísticas desta planilha.')
        throw new Error(this.erro)
      } finally {
        this.carregando = false
      }
    },

    definirLoteAtual(respostaUpload) {
      if (!respostaUpload) return
      this.loteAtual = {
        loteId: respostaUpload.loteId ?? null,
        arquivoNome: respostaUpload.arquivoNome,
        enviadoEm: respostaUpload.enviadoEm || new Date().toISOString(),
        status: respostaUpload.status || 'PROCESSADO',
        totalLinhas: respostaUpload.totalLinhas ?? 0,
        linhasValidas: respostaUpload.linhasValidas ?? 0,
        linhasInvalidas: respostaUpload.linhasInvalidas ?? 0,
        linhasComAviso: respostaUpload.linhasComAviso ?? 0,
        mensagem: respostaUpload.mensagem || null,
        estatisticas: respostaUpload.estatisticas || null,
      }
      this.erro = ''
    },

    async excluirLote(id) {
      try {
        await api.delete(`/uploads/${id}`)
        this.lotes = this.lotes.filter((l) => l.id !== id)
        if (this.loteAtual?.loteId === id) {
          this.loteAtual = null
          await this.carregarUltimoLote(true)
        }
      } catch (erro) {
        const msg = extrairMensagemErro(erro, 'Não foi possível excluir a planilha.')
        throw new Error(msg)
      }
    },

    limpar() {
      this.lotes = []
      this.lotesCarregados = false
      this.loteAtual = null
      this.erro = ''
      this.verificandoSaude = false
      this.statusServicos = { backend: false, pythonEtl: false, verificado: false }
    },
  },
})
