import { defineStore } from 'pinia'

let proximoToastId = 1
let resolverModalAtual = null
const timersToast = new Map()

export const useUiStore = defineStore('ui', {
  state: () => ({
    toasts: [],
    modal: {
      aberto: false,
      titulo: '',
      mensagem: '',
      detalhe: '',
      textoConfirmar: 'Confirmar',
      textoCancelar: 'Cancelar',
      variante: 'primary',
    },
  }),

  actions: {
    mostrarToast(opcoes) {
      const config = typeof opcoes === 'string' ? { mensagem: opcoes } : (opcoes || {})
      const id = proximoToastId++
      const toast = {
        id,
        tipo: config.tipo || 'info',
        titulo: config.titulo || '',
        mensagem: config.mensagem || '',
      }

      this.toasts.push(toast)
      if (this.toasts.length > 4) {
        const removido = this.toasts.shift()
        if (removido) this.limparTimer(removido.id)
      }

      const duracao = config.duracao ?? 4200
      if (duracao > 0) {
        const timer = setTimeout(() => {
          this.removerToast(id)
        }, duracao)
        timersToast.set(id, timer)
      }

      return id
    },

    removerToast(id) {
      this.limparTimer(id)
      this.toasts = this.toasts.filter((t) => t.id !== id)
    },

    limparTimer(id) {
      const timer = timersToast.get(id)
      if (timer) {
        clearTimeout(timer)
        timersToast.delete(id)
      }
    },

    confirmar(opcoes = {}) {
      if (resolverModalAtual) {
        resolverModalAtual(false)
        resolverModalAtual = null
      }

      this.modal = {
        aberto: true,
        titulo: opcoes.titulo || 'Confirmar operação',
        mensagem: opcoes.mensagem || 'Deseja continuar com esta ação?',
        detalhe: opcoes.detalhe || '',
        textoConfirmar: opcoes.textoConfirmar || 'Confirmar',
        textoCancelar: opcoes.textoCancelar || 'Cancelar',
        variante: opcoes.variante || 'primary',
      }

      return new Promise((resolve) => {
        resolverModalAtual = resolve
      })
    },

    responderModal(aceito) {
      const resolver = resolverModalAtual
      resolverModalAtual = null
      this.modal.aberto = false
      if (resolver) {
        resolver(Boolean(aceito))
      }
    },
  },
})
