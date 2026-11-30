import { defineStore } from 'pinia'
import api, {
  TOKEN_KEY,
  extrairMensagemErro,
  limparSessao,
  obterTokenSalvo,
  obterUsuarioSalvo,
  salvarSessao,
} from '../services/api'
import { useAnalyticsStore } from './analyticsStore'
import { useUploadStore } from './uploadStore'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: obterTokenSalvo(),
    usuario: obterUsuarioSalvo(),
    carregando: false,
    erro: '',
  }),

  getters: {
    autenticado: (state) => Boolean(state.token && obterTokenSalvo()),
    nomeUsuario: (state) => state.usuario?.nome || 'Usuário',
    ehAdmin: (state) => state.usuario?.perfil === 'ADMIN',
  },

  actions: {
    async login(email, senha, lembrar = true) {
      this.carregando = true
      this.erro = ''
      try {
        const { data } = await api.post('/auth/login', { email, senha })
        this.token = data.token
        this.usuario = data.usuario
        salvarSessao(data.token, data.usuario, lembrar)
        return data
      } catch (erro) {
        this.erro = extrairMensagemErro(erro, 'Não foi possível realizar o login.')
        throw new Error(this.erro)
      } finally {
        this.carregando = false
      }
    },

    async cadastrar({ nome, email, senha, telefone }) {
      this.carregando = true
      this.erro = ''
      try {
        const { data: usuarioCriado } = await api.post('/auth/cadastro', {
          nome,
          email,
          senha,
          telefone: telefone || null,
        })

        // Se o cadastro já nasce aprovado, faz login automático para entrar direto no dashboard
        if (usuarioCriado.status === 'APROVADO') {
          await this.login(email, senha, true)
        }
        return usuarioCriado
      } catch (erro) {
        this.erro = extrairMensagemErro(erro, 'Não foi possível concluir o cadastro.')
        throw new Error(this.erro)
      } finally {
        this.carregando = false
      }
    },

    async carregarPerfil() {
      if (!this.token) return null
      this.erro = ''
      try {
        const { data } = await api.get('/auth/me')
        this.usuario = data
        const lembrar = Boolean(localStorage.getItem(TOKEN_KEY))
        salvarSessao(this.token, data, lembrar)
        return data
      } catch (erro) {
        if (erro.response?.status === 401) {
          this.logout()
          return null
        }
        this.erro = extrairMensagemErro(erro, 'Não foi possível carregar os dados do perfil.')
        throw new Error(this.erro)
      }
    },

    async atualizarPerfil({ nome, email, telefone }) {
      this.carregando = true
      this.erro = ''
      try {
        const { data } = await api.put('/auth/me', {
          nome,
          email,
          telefone: telefone ? telefone.trim() : null,
        })
        this.token = data.token
        this.usuario = data.usuario
        const lembrar = Boolean(localStorage.getItem(TOKEN_KEY))
        salvarSessao(data.token, data.usuario, lembrar)
        return data
      } catch (erro) {
        this.erro = extrairMensagemErro(erro, 'Não foi possível atualizar o perfil.')
        throw new Error(this.erro)
      } finally {
        this.carregando = false
      }
    },

    async alterarSenha({ senhaAtual, novaSenha }) {
      this.carregando = true
      this.erro = ''
      try {
        const { data } = await api.put('/auth/senha', { senhaAtual, novaSenha })
        return data
      } catch (erro) {
        this.erro = extrairMensagemErro(erro, 'Não foi possível alterar a senha.')
        throw new Error(this.erro)
      } finally {
        this.carregando = false
      }
    },

    async solicitarRecuperacao(email) {
      this.carregando = true
      this.erro = ''
      try {
        const { data } = await api.post('/auth/esqueci-senha', { email })
        return data
      } catch (erro) {
        this.erro = extrairMensagemErro(erro, 'Não foi possível solicitar a recuperação de senha.')
        throw new Error(this.erro)
      } finally {
        this.carregando = false
      }
    },

    async redefinirSenha({ email, codigo, novaSenha }) {
      this.carregando = true
      this.erro = ''
      try {
        const { data } = await api.post('/auth/redefinir-senha', {
          email,
          codigo,
          novaSenha,
        })
        return data
      } catch (erro) {
        this.erro = extrairMensagemErro(erro, 'Não foi possível redefinir a senha.')
        throw new Error(this.erro)
      } finally {
        this.carregando = false
      }
    },

    logout() {
      this.token = ''
      this.usuario = null
      this.erro = ''
      limparSessao()
      useAnalyticsStore().limpar()
      useUploadStore().limparArquivo()
    },
  },
})
