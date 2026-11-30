<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PasswordInput from '../components/PasswordInput.vue'
import { useAuthStore } from '../stores/authStore'
import { useUiStore } from '../stores/uiStore'
import { validarSenha } from '../utils/validators'

const router = useRouter()
const authStore = useAuthStore()
const uiStore = useUiStore()

const form = reactive({
  nome: '',
  telefone: '',
  email: '',
  senha: '',
})

const erro = ref('')
const sucesso = ref('')

const requisitosSenha = computed(() => [
  { ok: form.senha.length >= 8 && form.senha.length <= 72, texto: '8+ caracteres' },
  { ok: /[A-Za-z]/.test(form.senha), texto: '1 letra' },
  { ok: /\d/.test(form.senha), texto: '1 número' },
])

async function registrar() {
  erro.value = ''
  sucesso.value = ''

  if (!validarSenha(form.senha)) {
    erro.value = 'A senha deve ter de 8 a 72 caracteres, incluindo letras e números.'
    return
  }

  try {
    const criado = await authStore.cadastrar({
      nome: form.nome,
      email: form.email,
      senha: form.senha,
      telefone: form.telefone,
    })

    if (criado.status === 'APROVADO') {
      uiStore.mostrarToast({
        tipo: 'success',
        titulo: 'Conta criada',
        mensagem: 'Cadastro realizado com sucesso!',
      })
      router.push('/dashboard')
    } else {
      sucesso.value = 'Cadastro realizado! Aguarde a aprovação do administrador para acessar.'
    }
  } catch (e) {
    erro.value = e.message || 'Não foi possível criar a conta.'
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

    <section class="flex w-full max-w-2xl flex-1 flex-col justify-center px-4 pb-10 pt-3 sm:px-8 sm:pt-4">
      <div class="mb-5 text-center">
        <h1 class="font-baloo text-4xl font-extrabold leading-none tracking-tight text-[#284b50] sm:text-5xl">
          Dashflow
        </h1>
        <p class="mt-2 text-sm text-[#557174]">Comece a transformar seus dados em decisões.</p>
      </div>

      <form
        class="mx-auto w-full rounded-2xl border border-[#dfe7e1] bg-white p-6 shadow-[0_18px_50px_rgba(40,75,80,0.08)] sm:p-8"
        @submit.prevent="registrar"
      >
        <div class="mb-6">
          <p class="mb-2 text-xs font-bold tracking-[0.14em] text-[#3c6e71]">NOVO ACESSO</p>
          <h2 class="text-2xl font-semibold text-[#233f47]">Crie sua conta</h2>
          <p class="mt-1.5 text-sm text-[#557174]">Preencha seus dados para começar no Dashflow.</p>
        </div>

        <div class="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
          <div>
            <label class="mb-1.5 block text-xs font-bold text-[#3d5558]" for="name">NOME</label>
            <input
              id="name"
              v-model="form.nome"
              class="h-11 w-full rounded-lg border border-[#d4dfda] bg-[#fbfcf9] px-3 text-sm text-[#203941] outline-none placeholder:text-sm placeholder:text-[#6c7e7d] focus:border-[#284b50] focus:ring-2 focus:ring-[#284b50]/20"
              name="name"
              type="text"
              autocomplete="name"
              placeholder="Seu nome completo"
              required
            />
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-bold text-[#3d5558]" for="phone">TELEFONE</label>
            <input
              id="phone"
              v-model="form.telefone"
              class="h-11 w-full rounded-lg border border-[#d4dfda] bg-[#fbfcf9] px-3 text-sm text-[#203941] outline-none placeholder:text-sm placeholder:text-[#6c7e7d] focus:border-[#284b50] focus:ring-2 focus:ring-[#284b50]/20"
              name="phone"
              type="tel"
              autocomplete="tel"
              placeholder="(00) 00000-0000"
            />
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-bold text-[#3d5558]" for="email">E-MAIL</label>
            <input
              id="email"
              v-model="form.email"
              class="h-11 w-full rounded-lg border border-[#d4dfda] bg-[#fbfcf9] px-3 text-sm text-[#203941] outline-none placeholder:text-sm placeholder:text-[#6c7e7d] focus:border-[#284b50] focus:ring-2 focus:ring-[#284b50]/20"
              name="email"
              type="email"
              autocomplete="email"
              placeholder="seu@email.com"
              required
            />
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-bold text-[#3d5558]" for="password">SENHA</label>
            <PasswordInput
              id="password"
              v-model="form.senha"
              name="password"
              autocomplete="new-password"
              placeholder="Mín. 8 caracteres (letras e números)"
              :minlength="8"
              required
            />
            <div v-if="form.senha" class="mt-2 flex flex-wrap gap-1.5" aria-live="polite">
              <span
                v-for="req in requisitosSenha"
                :key="req.texto"
                class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors"
                :class="req.ok ? 'bg-green-50 text-green-700' : 'bg-[#f2f5f3] text-[#557174]'"
              >
                <span aria-hidden="true">{{ req.ok ? '✓' : '•' }}</span>
                {{ req.texto }}
              </span>
            </div>
          </div>
        </div>

        <p
          v-if="erro"
          class="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
          role="alert"
        >
          {{ erro }}
        </p>

        <p
          v-if="sucesso"
          class="mt-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs font-semibold text-green-700"
          role="status"
        >
          {{ sucesso }}
        </p>

        <button
          class="mt-6 flex h-11 w-full cursor-pointer items-center justify-between rounded-lg border-0 bg-[#284b50] px-4 text-sm font-bold text-white transition duration-200 hover:bg-[#1f3d42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          type="submit"
          :disabled="authStore.carregando"
        >
          <span>{{ authStore.carregando ? 'Criando conta...' : 'Criar minha conta' }}</span>
          <span class="text-lg" aria-hidden="true">→</span>
        </button>

        <p class="mt-5 text-center text-xs text-[#557174]">
          Já possui uma conta?
          <RouterLink class="font-bold text-[#284b50] no-underline hover:underline" to="/login">Entrar</RouterLink>
        </p>
      </form>
    </section>
  </main>
</template>
