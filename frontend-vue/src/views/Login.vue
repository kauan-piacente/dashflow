<script setup>
import { onUnmounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PasswordInput from '../components/PasswordInput.vue'
import { useAuthStore } from '../stores/authStore'
import { useUiStore } from '../stores/uiStore'
import { destinoSeguroRedirect, validarSenha } from '../utils/validators'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const uiStore = useUiStore()

const form = reactive({
  email: '',
  senha: '',
  lembrar: true,
})

const erro = ref('')

// Recuperação de senha
const recuperando = ref(false)
const etapaRecuperacao = ref(1)
const recForm = reactive({
  email: '',
  codigo: '',
  novaSenha: '',
})
const recMensagem = ref('')
const recErro = ref('')
const codigoTeste = ref('')
let recTimer = null

onUnmounted(() => {
  if (recTimer) clearTimeout(recTimer)
})

async function entrar() {
  erro.value = ''
  try {
    await authStore.login(form.email, form.senha, form.lembrar)
    uiStore.mostrarToast({
      tipo: 'success',
      titulo: 'Acesso liberado',
      mensagem: `Bem-vindo, ${authStore.nomeUsuario}!`,
    })
    router.push(destinoSeguroRedirect(route.query.redirect))
  } catch (e) {
    erro.value = e.message || 'E-mail ou senha incorretos.'
  }
}

function abrirRecuperacao() {
  recuperando.value = true
  etapaRecuperacao.value = 1
  recForm.email = form.email
  recForm.codigo = ''
  recForm.novaSenha = ''
  recMensagem.value = ''
  recErro.value = ''
  codigoTeste.value = ''
}

async function solicitarCodigo() {
  recErro.value = ''
  recMensagem.value = ''
  codigoTeste.value = ''
  try {
    const resp = await authStore.solicitarRecuperacao(recForm.email)
    recMensagem.value = resp.mensagem || 'Código gerado. Verifique seu e-mail.'
    if (resp.codigoTeste) {
      codigoTeste.value = resp.codigoTeste
      recForm.codigo = resp.codigoTeste
    }
    etapaRecuperacao.value = 2
  } catch (e) {
    recErro.value = e.message
  }
}

async function confirmarRedefinicao() {
  recErro.value = ''
  recMensagem.value = ''
  if (recTimer) clearTimeout(recTimer)

  if (!/^\d{6}$/.test(recForm.codigo.trim())) {
    recErro.value = 'Informe o código numérico de 6 dígitos.'
    return
  }
  if (!validarSenha(recForm.novaSenha)) {
    recErro.value = 'A nova senha deve ter de 8 a 72 caracteres, incluindo letras e números.'
    return
  }

  try {
    const resp = await authStore.redefinirSenha({
      email: recForm.email,
      codigo: recForm.codigo.trim(),
      novaSenha: recForm.novaSenha,
    })
    recMensagem.value = resp.mensagem || 'Senha redefinida com sucesso!'
    form.email = recForm.email
    form.senha = ''
    uiStore.mostrarToast({
      tipo: 'success',
      titulo: 'Senha atualizada',
      mensagem: 'Você já pode entrar com sua nova senha.',
    })
    recTimer = setTimeout(() => {
      recuperando.value = false
    }, 1500)
  } catch (e) {
    recErro.value = e.message
  }
}
</script>

<template>
  <main class="flex min-h-dvh flex-col items-center bg-[#f7f8f3] text-[#233f47]">
    <nav class="flex w-full max-w-5xl items-center justify-between px-5 pt-5 sm:px-10 sm:pt-7" aria-label="Navegação auxiliar">
      <RouterLink
        class="inline-flex min-h-10 items-center gap-2 text-xs font-medium text-[#557174] no-underline transition-colors hover:text-[#233f47] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50]"
        to="/"
      >
        <span class="text-base" aria-hidden="true">←</span>
        Voltar para a home
      </RouterLink>
    </nav>

    <section class="flex w-full max-w-5xl flex-col items-center px-5 pb-6 pt-3 sm:pb-8 sm:pt-4" aria-label="Dashflow">
      <h1 class="font-baloo m-0 text-4xl font-extrabold leading-none tracking-tight text-[#284b50] sm:text-6xl">
        Dashflow
      </h1>
      <p class="mt-2 max-w-md text-center text-sm leading-6 text-[#557174]">
        Sua rotina de dados mais simples, organizada e inteligente.
      </p>
    </section>

    <section class="flex w-full flex-1 items-start justify-center px-4 pb-12 sm:px-6">
      <!-- Formulário principal de Login -->
      <form
        v-if="!recuperando"
        class="flex w-full max-w-md flex-col rounded-2xl border border-[#dfe7e1] bg-white p-6 shadow-[0_18px_50px_rgba(40,75,80,0.08)] sm:p-10"
        @submit.prevent="entrar"
      >
        <p class="mb-2 text-xs font-bold tracking-[0.14em] text-[#3c6e71]">ACESSO À SUA CONTA</p>
        <h2 class="m-0 text-2xl font-semibold text-[#233f47]">Bem-vindo de volta!</h2>
        <p class="mb-6 mt-2 text-sm leading-6 text-[#557174]">Entre para continuar acompanhando seus dados.</p>

        <label class="mb-1.5 text-xs font-bold text-[#3d5558]" for="email">E-MAIL</label>
        <input
          id="email"
          v-model="form.email"
          class="mb-5 h-11 w-full rounded-lg border border-[#d4dfda] bg-[#fbfcf9] px-3 text-sm text-[#203941] outline-none placeholder:text-sm placeholder:text-[#6c7e7d] focus:border-[#284b50] focus:ring-2 focus:ring-[#284b50]/20"
          name="email"
          type="email"
          autocomplete="email"
          placeholder="seu@email.com"
          required
        />

        <label class="mb-1.5 text-xs font-bold text-[#3d5558]" for="password">SENHA</label>
        <PasswordInput
          id="password"
          v-model="form.senha"
          name="password"
          autocomplete="current-password"
          placeholder="Digite sua senha"
          required
        />

        <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label class="flex min-h-9 cursor-pointer items-center gap-2 text-xs text-[#557174]" for="remember">
            <input
              id="remember"
              v-model="form.lembrar"
              class="m-0 h-4 w-4 accent-[#284b50]"
              name="remember"
              type="checkbox"
            />
            <span>Lembre de mim</span>
          </label>
          <button
            type="button"
            @click="abrirRecuperacao"
            class="min-h-9 cursor-pointer border-0 bg-transparent p-0 text-xs font-medium text-[#557174] hover:text-[#233f47] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50]"
          >
            Esqueci a senha
          </button>
        </div>

        <p
          v-if="erro"
          class="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
          role="alert"
        >
          {{ erro }}
        </p>

        <button
          class="mt-6 flex h-11 w-full cursor-pointer items-center justify-between rounded-lg border-0 bg-[#284b50] px-4 text-sm font-bold text-white transition duration-200 hover:bg-[#1f3d42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          type="submit"
          :disabled="authStore.carregando"
        >
          <span>{{ authStore.carregando ? 'Entrando...' : 'Entrar' }}</span>
          <span class="text-lg" aria-hidden="true">→</span>
        </button>

        <p class="mt-6 text-center text-xs text-[#557174]">
          Ainda não tem uma conta?
          <RouterLink class="font-bold text-[#284b50] no-underline hover:underline" to="/register">
            Criar cadastro
          </RouterLink>
        </p>
      </form>

      <!-- Fluxo de Recuperação de Senha -->
      <div
        v-else
        class="flex w-full max-w-md flex-col rounded-2xl border border-[#dfe7e1] bg-white p-6 shadow-[0_18px_50px_rgba(40,75,80,0.08)] sm:p-10"
      >
        <p class="mb-2 text-xs font-bold tracking-[0.14em] text-[#3c6e71]">RECUPERAÇÃO DE ACESSO</p>
        <h2 class="m-0 text-2xl font-semibold text-[#233f47]">Redefinir senha</h2>
        <p class="mb-6 mt-2 text-sm leading-6 text-[#557174]">
          {{
            etapaRecuperacao === 1
              ? 'Informe o e-mail da sua conta para gerar um código temporário.'
              : 'Digite o código recebido e escolha sua nova senha.'
          }}
        </p>

        <form v-if="etapaRecuperacao === 1" @submit.prevent="solicitarCodigo" class="flex flex-col">
          <label class="mb-1.5 text-xs font-bold text-[#3d5558]" for="rec-email">E-MAIL</label>
          <input
            id="rec-email"
            v-model="recForm.email"
            type="email"
            required
            placeholder="seu@email.com"
            class="h-11 w-full rounded-lg border border-[#d4dfda] bg-[#fbfcf9] px-3 text-sm text-[#203941] outline-none placeholder:text-[#6c7e7d] focus:border-[#284b50] focus:ring-2 focus:ring-[#284b50]/20"
          />

          <p
            v-if="recErro"
            class="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
            role="alert"
          >
            {{ recErro }}
          </p>

          <button
            type="submit"
            :disabled="authStore.carregando"
            class="mt-6 flex h-11 w-full cursor-pointer items-center justify-between rounded-lg bg-[#284b50] px-4 text-sm font-bold text-white transition hover:bg-[#1f3d42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] focus-visible:ring-offset-2 disabled:opacity-60"
          >
            <span>{{ authStore.carregando ? 'Enviando...' : 'Gerar código' }}</span>
            <span aria-hidden="true">→</span>
          </button>
        </form>

        <form v-else @submit.prevent="confirmarRedefinicao" class="flex flex-col gap-4">
          <div
            v-if="codigoTeste"
            class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
          >
            Ambiente local: código de verificação <strong>{{ codigoTeste }}</strong>
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-bold text-[#3d5558]" for="rec-codigo">CÓDIGO (6 DÍGITOS)</label>
            <input
              id="rec-codigo"
              v-model="recForm.codigo"
              type="text"
              inputmode="numeric"
              maxlength="6"
              autocomplete="one-time-code"
              required
              placeholder="000000"
              class="h-11 w-full rounded-lg border border-[#d4dfda] bg-[#fbfcf9] px-3 text-sm text-[#203941] outline-none placeholder:text-[#6c7e7d] focus:border-[#284b50] focus:ring-2 focus:ring-[#284b50]/20"
            />
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-bold text-[#3d5558]" for="rec-senha">NOVA SENHA</label>
            <PasswordInput
              id="rec-senha"
              v-model="recForm.novaSenha"
              name="rec-senha"
              autocomplete="new-password"
              placeholder="Mín. 8 caracteres (letras e números)"
              :minlength="8"
              required
            />
          </div>

          <p
            v-if="recErro"
            class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
            role="alert"
          >
            {{ recErro }}
          </p>
          <p
            v-if="recMensagem"
            class="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs font-semibold text-green-700"
            role="status"
          >
            {{ recMensagem }}
          </p>

          <button
            type="submit"
            :disabled="authStore.carregando"
            class="mt-2 flex h-11 w-full cursor-pointer items-center justify-between rounded-lg bg-[#284b50] px-4 text-sm font-bold text-white transition hover:bg-[#1f3d42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] focus-visible:ring-offset-2 disabled:opacity-60"
          >
            <span>{{ authStore.carregando ? 'Redefinindo...' : 'Salvar nova senha' }}</span>
            <span aria-hidden="true">→</span>
          </button>
        </form>

        <button
          type="button"
          @click="recuperando = false"
          class="mt-5 min-h-9 cursor-pointer border-0 bg-transparent text-xs font-semibold text-[#557174] hover:text-[#284b50] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50]"
        >
          ← Voltar ao login
        </button>
      </div>
    </section>
  </main>
</template>
