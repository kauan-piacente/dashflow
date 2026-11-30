export const CORES_NIVEL = {
  A: '#284b50',
  B: '#3c6e71',
  C: '#8cb3ad',
}

export function formatarMoedaCurta(valor) {
  if (valor === null || valor === undefined) return '—'
  const num = Number(valor)
  if (!Number.isFinite(num)) return '—'
  const abs = Math.abs(num)
  const sinal = num < 0 ? '-' : ''
  if (abs >= 1_000_000) {
    return `${sinal}R$ ${(abs / 1_000_000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} mi`
  }
  if (abs >= 1_000) {
    return `${sinal}R$ ${(abs / 1_000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mil`
  }
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function formatarInteiro(valor) {
  return Number(valor || 0).toLocaleString('pt-BR')
}

export function formatarMes(ym) {
  if (!ym || !ym.includes('-')) return ym || ''
  const [ano, mes] = ym.split('-')
  const nomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
  const idx = Number(mes) - 1
  return `${nomes[idx] || mes}/${ano}`
}

export function formatarMesCurtoAno(ym) {
  if (!ym || !ym.includes('-')) return ym || ''
  const [ano, mes] = ym.split('-')
  const nomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
  const idx = Number(mes) - 1
  return `${nomes[idx] || mes}/${ano.slice(-2)}`
}

export function labelStatusLote(status) {
  if (status === 'PROCESSADO') return 'Processado'
  if (status === 'ERRO') return 'Erro'
  if (status === 'PROCESSANDO') return 'Processando'
  return status || '—'
}

export function labelPerfilUsuario(perfil) {
  if (perfil === 'ADMIN') return 'Administrador'
  if (perfil === 'USER') return 'Usuário'
  return perfil || '—'
}
