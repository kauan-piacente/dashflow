<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'

const router = useRouter()
const authStore = useAuthStore()

const form = reactive({
  nome: '',
  telefone: '',
  email: '',
  senha: '',
})

const erro = ref('')
const sucesso = ref('')

async function registrar() {
  erro.value = ''
  sucesso.value = ''

  if (!/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(form.senha)) {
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
  <main class="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#f7f8f3] px-5 py-6 text-[#233f47] sm:px-8">
    <RouterLink
      class="absolute left-6 top-6 inline-flex items-center gap-2 text-xs text-[#557174] no-underline transition-colors hover:text-[#233f47] sm:left-10 sm:top-8"
      to="/"
    >
      <span class="text-base transition-transform duration-200 hover:-translate-x-1" aria-hidden="true">←</span>
      Voltar para a home
    </RouterLink>

    <section class="w-full max-w-2xl">
      <div class="mb-5 text-center">
        <h1 class="text-4xl font-extrabold tracking-tight text-[#284b50] sm:text-5xl">Dashflow</h1>
        <p class="mt-2 text-sm text-[#6c7e7d]">Comece a transformar seus dados em decisões.</p>
      </div>

      <form
        class="mx-auto w-full rounded-2xl border border-[#dfe7e1] bg-white p-6 shadow-[0_18px_50px_rgba(40,75,80,0.08)] sm:p-8"
        @submit.prevent="registrar"
      >
        <div class="mb-6">
          <p class="mb-2 text-[0.58rem] font-bold tracking-[0.14em] text-[#6b8b8a]">NOVO ACESSO</p>
          <h2 class="text-2xl font-semibold text-[#233f47]">Crie sua conta</h2>
          <p class="mt-1.5 text-sm text-[#718281]">Preencha seus dados para começar no Dashflow.</p>
        </div>

        <div class="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
          <div>
            <label class="mb-1.5 block text-xs font-bold text-[#3d5558]" for="name">NOME</label>
            <input
              id="name"
              v-model="form.nome"
              class="h-11 w-full rounded-lg border border-[#d4dfda] bg-[#fbfcf9] px-3 text-sm text-[#203941] outline-none placeholder:text-sm placeholder:text-[#9aa8a5] focus:border-[#638b89] focus:ring-2 focus:ring-[#638b89]/20"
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
              class="h-11 w-full rounded-lg border border-[#d4dfda] bg-[#fbfcf9] px-3 text-sm text-[#203941] outline-none placeholder:text-sm placeholder:text-[#9aa8a5] focus:border-[#638b89] focus:ring-2 focus:ring-[#638b89]/20"
              name="phone"
              type="tel"
              autocomplete="tel"
              placeholder="(00) 00000-0000"
            />
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-bold text-[#3d5558]" for="email">EMAIL</label>
            <input
              id="email"
              v-model="form.email"
              class="h-11 w-full rounded-lg border border-[#d4dfda] bg-[#fbfcf9] px-3 text-sm text-[#203941] outline-none placeholder:text-sm placeholder:text-[#9aa8a5] focus:border-[#638b89] focus:ring-2 focus:ring-[#638b89]/20"
              name="email"
              type="email"
              autocomplete="email"
              placeholder="seu@email.com"
              required
            />
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-bold text-[#3d5558]" for="password">SENHA</label>
            <input
              id="password"
              v-model="form.senha"
              class="h-11 w-full rounded-lg border border-[#d4dfda] bg-[#fbfcf9] px-3 text-sm text-[#203941] outline-none placeholder:text-sm placeholder:text-[#9aa8a5] focus:border-[#638b89] focus:ring-2 focus:ring-[#638b89]/20"
              name="password"
              type="password"
              autocomplete="new-password"
              placeholder="Mín. 8 caracteres (letras e números)"
              minlength="8"
              required
            />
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
          class="mt-6 flex h-11 w-full cursor-pointer items-center justify-between rounded-lg border-0 bg-[#284b50] px-4 text-sm font-bold text-white transition duration-200 hover:bg-[#1f3d42] disabled:cursor-not-allowed disabled:opacity-60"
          type="submit"
          :disabled="authStore.carregando"
        >
          <span>{{ authStore.carregando ? 'Criando conta...' : 'Criar minha conta' }}</span>
          <span class="text-lg" aria-hidden="true">→</span>
        </button>

        <p class="mt-5 text-center text-xs text-[#718281]">
          Já possui uma conta?
          <RouterLink class="font-bold text-[#284b50] no-underline hover:underline" to="/login">Entrar</RouterLink>
        </p>
      </form>
    </section>
  </main>
</template>
