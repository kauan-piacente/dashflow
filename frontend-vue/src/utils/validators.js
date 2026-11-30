export const REGEX_SENHA = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/

export function validarSenha(senha) {
  return REGEX_SENHA.test(String(senha || ''))
}

export function destinoSeguroRedirect(destino, fallback = '/dashboard') {
  if (typeof destino !== 'string') return fallback
  const limpo = destino.trim()
  if (!limpo.startsWith('/') || limpo.startsWith('//') || limpo.startsWith('/\\')) {
    return fallback
  }
  return limpo
}
