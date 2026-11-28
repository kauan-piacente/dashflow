import axios from 'axios'

const TOKEN_KEY = 'dashflow_token'
const USER_KEY = 'dashflow_usuario'

export function obterTokenSalvo() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || ''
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

export function extrairMensagemErro(erro, padrao = 'Ocorreu um erro ao comunicar com o servidor.') {
  if (!erro) return padrao
  const dados = erro.response?.data
  if (dados) {
    if (typeof dados === 'string' && dados.trim()) return dados
    if (dados.erro && dados.mensagem && dados.erro !== dados.mensagem) {
      return `${dados.mensagem}: ${dados.erro}`
    }
    if (dados.erro) return dados.erro
    if (dados.mensagem) return dados.mensagem
    if (dados.detail) return typeof dados.detail === 'string' ? dados.detail : JSON.stringify(dados.detail)
    if (dados.message) return dados.message
  }
  if (erro.code === 'ECONNABORTED') {
    return 'Tempo limite excedido ao aguardar o processamento no servidor.'
  }
  if (!erro.response) {
    return 'Não foi possível conectar ao servidor backend (verifique se o Spring Boot está em execução na porta 8080).'
  }
  return erro.message || padrao
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 300000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = obterTokenSalvo()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const ehRotaAuthPublica =
      url.includes('/auth/login') ||
      url.includes('/auth/cadastro') ||
      url.includes('/auth/esqueci-senha') ||
      url.includes('/auth/redefinir-senha')

    if (status === 401 && !ehRotaAuthPublica) {
      limparSessao()
      if (window.location.pathname !== '/login') {
        window.location.assign('/login')
      }
    }
    return Promise.reject(error)
  }
)

export default api
