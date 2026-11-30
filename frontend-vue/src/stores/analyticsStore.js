import { defineStore } from 'pinia'
import api, { extrairMensagemErro } from '../services/api'

let seqLoteAtual = 0

export const useAnalyticsStore = defineStore('analytics', {
  state: () => ({
    lotes: [],
    lotesCarregados: false,
    loteAtual: null,
    carregando: false,
    carregandoLotes: false,
    erro: '',
    erroLotes: '',
  }),

  getters: {
    estatisticas: (state) => state.loteAtual?.estatisticas || null,
    resumo: (state) => state.loteAtual?.estatisticas?.resumo || null,
    temDados: (state) => Boolean(state.loteAtual?.estatisticas),
  },

  actions: {
    async carregarLotes(forcar = false) {
      if (this.lotesCarregados && !forcar) {
        return this.lotes
      }
      this.carregandoLotes = true
      this.erroLotes = ''
      try {
        const { data } = await api.get('/uploads/lotes')
        this.lotes = Array.isArray(data) ? data : []
        this.lotesCarregados = true
        return this.lotes
      } catch (erro) {
        this.erroLotes = extrairMensagemErro(erro, 'Não foi possível carregar o histórico de planilhas.')
        return []
      } finally {
        this.carregandoLotes = false
      }
    },

    async carregarUltimoLote(forcar = false) {
      if (this.loteAtual && !forcar) {
        return this.loteAtual
      }
      const seq = ++seqLoteAtual
      this.carregando = true
      this.erro = ''
      try {
        const resp = await api.get('/uploads/ultimo')
        if (seq !== seqLoteAtual) return this.loteAtual
        if (resp.status === 204 || !resp.data) {
          this.loteAtual = null
          return null
        }
        this.loteAtual = resp.data
        return resp.data
      } catch (erro) {
        if (seq !== seqLoteAtual) return this.loteAtual
        if (erro.response?.status === 404) {
          this.loteAtual = null
          this.erro = ''
          return null
        }
        this.erro = extrairMensagemErro(erro, 'Não foi possível carregar os dados do dashboard.')
        return null
      } finally {
        if (seq === seqLoteAtual) {
          this.carregando = false
        }
      }
    },

    async carregarLotePorId(id) {
      if (!id) return null
      if (this.loteAtual?.loteId === id && this.loteAtual?.estatisticas) {
        return this.loteAtual
      }
      const seq = ++seqLoteAtual
      this.carregando = true
      this.erro = ''
      try {
        const { data } = await api.get(`/uploads/${id}`)
        if (seq !== seqLoteAtual) return this.loteAtual
        this.loteAtual = data
        return data
      } catch (erro) {
        if (seq !== seqLoteAtual) return this.loteAtual
        this.erro = extrairMensagemErro(erro, 'Não foi possível carregar as estatísticas desta planilha.')
        throw new Error(this.erro)
      } finally {
        if (seq === seqLoteAtual) {
          this.carregando = false
        }
      }
    },

    definirLoteAtual(respostaUpload) {
      if (!respostaUpload) return
      seqLoteAtual++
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
      seqLoteAtual++
      this.lotes = []
      this.lotesCarregados = false
      this.loteAtual = null
      this.carregando = false
      this.carregandoLotes = false
      this.erro = ''
      this.erroLotes = ''
    },
  },
})
