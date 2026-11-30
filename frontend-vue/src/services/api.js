import axios from 'axios'

export const TOKEN_KEY = 'dashflow_token'
const USER_KEY = 'dashflow_usuario'

let handlerNaoAutorizado = null

export function registrarHandlerNaoAutorizado(fn) {
  handlerNaoAutorizado = typeof fn === 'function' ? fn : null
}

export function tokenExpirado(token) {
  if (!token || typeof token !== 'string') return true
  const partes = token.split('.')
  if (partes.length !== 3) return true
  try {
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/')
    const pad = base64.length % 4 === 0 ? base64 : base64 + '='.repeat(4 - (base64.length % 4))
    const payload = JSON.parse(atob(pad))
    if (typeof payload?.exp !== 'number') return false
    return payload.exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

export function obterTokenSalvo() {
  const token = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || ''
  if (!token) return ''
  if (tokenExpirado(token)) {
    limparSessao()
    return ''
  }
  return token
}

export function obterUsuarioSalvo() {
  const bruto = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY)
  if (!bruto) return null
  try {
    return JSON.parse(bruto)
  } catch {
    return null
  }
}

export function salvarSessao(token, usuario, lembrar = true) {
  limparSessao()
  const storage = lembrar ? localStorage : sessionStorage
  if (token) storage.setItem(TOKEN_KEY, token)
  if (usuario) storage.setItem(USER_KEY, JSON.stringify(usuario))
}

export function limparSessao() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(USER_KEY)
}

function ehHtml(texto) {
  return /^\s*</.test(texto) || /<(!doctype|html|head|body)\b/i.test(texto)
}

function ehRotaAuthPublica(url = '') {
  return (
    url.includes('/auth/login') ||
    url.includes('/auth/cadastro') ||
    url.includes('/auth/esqueci-senha') ||
    url.includes('/auth/redefinir-senha')
  )
}

function resolverBaseUrlApi() {
  const bruto = (import.meta.env.VITE_API_URL || '').trim()
  if (!bruto) return '/api'
  const semBarraFinal = bruto.replace(/\/+$/, '')
  return semBarraFinal.endsWith('/api') ? semBarraFinal : `${semBarraFinal}/api`
}

function mensagemPorStatus(status, url = '') {
  switch (status) {
    case 400:
      return 'Verifique os dados informados e tente novamente.'
    case 401:
      if (url.includes('/auth/login')) {
        return 'E-mail ou senha incorretos.'
      }
      if (ehRotaAuthPublica(url)) {
        return 'Não foi possível autorizar esta solicitação no servidor. Tente novamente em instantes.'
      }
      return 'Sua sessão expirou ou o acesso não foi autorizado. Faça login novamente.'
    case 403:
      return 'Você não tem permissão para realizar esta ação.'
    case 404:
      return 'Não foi possível encontrar o recurso solicitado no servidor.'
    case 408:
    case 504:
      return 'O servidor demorou mais do que o esperado para responder. Tente novamente em instantes.'
    case 422:
      return 'Alguns dados enviados são inválidos. Revise as informações e tente novamente.'
    case 429:
      return 'Muitas tentativas seguidas. Aguarde alguns instantes antes de tentar novamente.'
    case 500:
      return 'Ocorreu um erro interno no servidor. Tente novamente em alguns instantes.'
    case 502:
    case 503:
      return 'O servidor está temporariamente indisponível ou iniciando. Aguarde alguns segundos e tente novamente.'
    default:
      return ''
  }
}

export function extrairMensagemErro(erro, padrao = 'Ocorreu um erro ao comunicar com o servidor.') {
  if (!erro) return padrao

  const status = erro.response?.status
  const url = erro.config?.url || ''
  const dados = erro.response?.data

  if (dados) {
    if (typeof dados === 'string') {
      const texto = dados.trim()
      if (texto && !ehHtml(texto)) return texto
    } else if (typeof dados === 'object') {
      if (dados.erro && dados.mensagem && dados.erro !== dados.mensagem) {
        return `${dados.mensagem}: ${dados.erro}`
      }
      if (dados.erro) return dados.erro
      if (dados.mensagem) return dados.mensagem
      if (dados.detail) return typeof dados.detail === 'string' ? dados.detail : JSON.stringify(dados.detail)
      if (dados.message && dados.message !== 'No message available') return dados.message
    }
  }

  if (status) {
    const porStatus = mensagemPorStatus(status, url)
    if (porStatus) return porStatus
  }

  if (erro.code === 'ECONNABORTED') {
    return 'O servidor demorou mais do que o esperado para responder. Tente novamente em instantes.'
  }

  if (!erro.response) {
    return import.meta.env.DEV
      ? 'Não foi possível conectar ao servidor backend local (verifique se o Spring Boot está em execução na porta 8080).'
      : 'Não foi possível conectar ao servidor. Verifique sua conexão com a internet ou aguarde alguns segundos enquanto o serviço inicia.'
  }

  return padrao
}

const api = axios.create({
  baseURL: resolverBaseUrlApi(),
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = obterTokenSalvo()
  if (token && !ehRotaAuthPublica(config.url || '')) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => {
    if (typeof response.data === 'string' && ehHtml(response.data)) {
      return Promise.reject({
        config: response.config,
        response: {
          status: 502,
          data: { mensagem: 'A API retornou HTML em vez de JSON. Verifique a variável VITE_API_URL.' },
        },
      })
    }
    return response
  },
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''

    if (status === 401 && !ehRotaAuthPublica(url)) {
      if (handlerNaoAutorizado) {
        handlerNaoAutorizado()
      } else {
        limparSessao()
        if (window.location.pathname !== '/login') {
          window.location.assign('/login')
        }
      }
    }
    return Promise.reject(error)
  }
)

export default api
