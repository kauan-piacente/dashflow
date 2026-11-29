<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PasswordInput from '../components/PasswordInput.vue'
import ProfileSkeleton from '../components/skeletons/ProfileSkeleton.vue'
import { useAuthStore } from '../stores/authStore'
import { useAnalyticsStore } from '../stores/analyticsStore'
import { useUploadStore } from '../stores/uploadStore'
import { useUiStore } from '../stores/uiStore'

const router = useRouter()
const authStore = useAuthStore()
const analyticsStore = useAnalyticsStore()
const uploadStore = useUploadStore()
const uiStore = useUiStore()

const profile = reactive({
  name: authStore.usuario?.nome || '',
  phone: authStore.usuario?.telefone || '',
  email: authStore.usuario?.email || '',
})

const password = reactive({
  current: '',
  next: '',
  confirm: '',
})

const carregandoInicial = ref(!authStore.usuario)
const profileMessage = ref('')
const profileError = ref('')
const passwordMessage = ref('')
const passwordError = ref('')
const salvandoPerfil = ref(false)
const salvandoSenha = ref(false)

const inputClass =
  'h-11 w-full rounded-lg border border-[#d4dfda] bg-[#fbfcf9] px-3 text-sm text-[#203941] outline-none placeholder:text-sm placeholder:text-[#9aa8a5] focus:border-[#638b89] focus:ring-2 focus:ring-[#638b89]/20'

onMounted(async () => {
  try {
    const dados = await authStore.carregarPerfil()
    if (dados) {
      profile.name = dados.nome || ''
      profile.phone = dados.telefone || ''
      profile.email = dados.email || ''
    }
  } finally {
    carregandoInicial.value = false
  }
})

async function saveProfile() {
  profileMessage.value = ''
  profileError.value = ''

  const emailAtual = (authStore.usuario?.email || '').trim().toLowerCase()
  const novoEmail = profile.email.trim().toLowerCase()

  if (emailAtual && novoEmail !== emailAtual) {
    const confirmado = await uiStore.confirmar({
      titulo: 'Alterar e-mail de acesso',
      mensagem: 'Ao salvar um novo e-mail, seus próximos acessos deverão ser feitos com o novo endereço.',
      detalhe: `Novo e-mail: ${novoEmail}`,
      textoConfirmar: 'Salvar alteração',
      textoCancelar: 'Cancelar',
      variante: 'warning',
    })
    if (!confirmado) return
  }

  salvandoPerfil.value = true
  try {
    await authStore.atualizarPerfil({
      nome: profile.name,
      email: profile.email,
      telefone: profile.phone,
    })
    profileMessage.value = 'Dados atualizados com sucesso.'
    uiStore.mostrarToast({
      tipo: 'success',
      titulo: 'Perfil atualizado',
      mensagem: 'Suas informações foram salvas.',
    })
    setTimeout(() => (profileMessage.value = ''), 4000)
  } catch (e) {
    profileError.value = e.message || 'Erro ao atualizar perfil.'
  } finally {
    salvandoPerfil.value = false
  }
}

async function changePassword() {
  passwordMessage.value = ''
  passwordError.value = ''

  if (!/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(password.next)) {
    passwordError.value = 'A nova senha precisa ter de 8 a 72 caracteres com letras e números.'
    return
  }
  if (password.next !== password.confirm) {
    passwordError.value = 'A confirmação não é igual à nova senha.'
    return
  }

  const confirmado = await uiStore.confirmar({
    titulo: 'Alterar senha da conta',
    mensagem: 'Tem certeza de que deseja atualizar sua senha de acesso?',
    textoConfirmar: 'Atualizar senha',
    textoCancelar: 'Cancelar',
    variante: 'warning',
  })
  if (!confirmado) return

  salvandoSenha.value = true
  try {
    const resp = await authStore.alterarSenha({
      senhaAtual: password.current,
      novaSenha: password.next,
    })
    password.current = ''
    password.next = ''
    password.confirm = ''
    passwordMessage.value = resp?.mensagem || 'Senha alterada com sucesso.'
    uiStore.mostrarToast({
      tipo: 'success',
      titulo: 'Senha atualizada',
      mensagem: passwordMessage.value,
    })
    setTimeout(() => (passwordMessage.value = ''), 4000)
  } catch (e) {
    passwordError.value = e.message || 'Erro ao alterar senha.'
  } finally {
    salvandoSenha.value = false
  }
}

async function logout() {
  const confirmado = await uiStore.confirmar({
    titulo: 'Sair da conta',
    mensagem: 'Deseja realmente encerrar sua sessão neste dispositivo?',
    textoConfirmar: 'Sair',
    textoCancelar: 'Continuar conectado',
    variante: 'warning',
  })
  if (!confirmado) return

  authStore.logout()
  analyticsStore.limpar()
  uploadStore.limparArquivo()
  uiStore.mostrarToast({
    tipo: 'info',
    mensagem: 'Sua sessão foi encerrada com segurança.',
  })
  router.push('/login')
}
</script>

<template>
  <main class="min-h-[calc(100dvh-72px)] bg-white text-[#233f47]">
    <div class="mx-auto w-full max-w-2xl px-4 pb-10 pt-5 sm:px-8 sm:pt-7">
      <nav class="mb-6 flex items-center justify-between sm:mb-8">
        <RouterLink
          class="inline-flex min-h-9 items-center gap-2 text-xs font-medium text-[#557174] no-underline transition-colors hover:text-[#233f47]"
          to="/dashboard"
        >
          <span class="text-base" aria-hidden="true">←</span>
          Voltar ao dashboard
        </RouterLink>
      </nav>

      <header class="mb-6">
        <p class="mb-2 text-[0.58rem] font-bold tracking-[0.14em] text-[#6b8b8a]">MINHA CONTA</p>
        <h1 class="text-2xl font-extrabold tracking-tight text-[#284b50] sm:text-4xl">Perfil</h1>
        <p class="mt-2 text-sm text-[#6c7e7d]">Mantenha seus dados de acesso atualizados.</p>
      </header>

      <ProfileSkeleton v-if="carregandoInicial" />

      <div v-else class="flex flex-col gap-6">
        <!-- Dados pessoais -->
        <form
          class="w-full rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-[0_18px_50px_rgba(40,75,80,0.08)] sm:p-8"
          @submit.prevent="saveProfile"
        >
          <div class="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="mb-2 text-[0.58rem] font-bold tracking-[0.14em] text-[#6b8b8a]">DADOS PESSOAIS</p>
              <h2 class="text-xl font-semibold text-[#233f47] sm:text-2xl">Suas informações</h2>
              <p class="mt-1.5 text-sm text-[#718281]">Esses dados são usados para identificar sua conta.</p>
            </div>
            <span
              v-if="authStore.usuario?.perfil"
              class="rounded-full bg-[#e8efea] px-3 py-1 text-[11px] font-bold text-[#284b50]"
            >
              {{ authStore.usuario.perfil }}
            </span>
          </div>

          <div class="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
            <div class="sm:col-span-2">
              <label class="mb-1.5 block text-xs font-bold text-[#3d5558]" for="name">NOME</label>
              <input
                id="name"
                v-model="profile.name"
                :class="inputClass"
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
                v-model="profile.phone"
                :class="inputClass"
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
                v-model="profile.email"
                :class="inputClass"
                name="email"
                type="email"
                autocomplete="email"
                placeholder="seu@email.com"
                required
              />
            </div>
          </div>

          <p
            v-if="profileError"
            class="mt-4 rounded-lg border border-[#e6c9c4] bg-[#fbf1ef] px-3 py-2 text-xs font-semibold text-[#8a3d33]"
            role="alert"
          >
            {{ profileError }}
          </p>
          <p
            v-if="profileMessage"
            class="mt-4 rounded-lg border border-[#dfe7e1] bg-[#e8efea] px-3 py-2 text-xs font-semibold text-[#3d5558]"
            role="status"
          >
            {{ profileMessage }}
          </p>

          <button
            class="mt-6 flex h-11 w-full cursor-pointer items-center justify-between rounded-lg border-0 bg-[#284b50] px-4 text-sm font-bold text-white transition duration-200 hover:bg-[#1f3d42] disabled:opacity-60"
            type="submit"
            :disabled="salvandoPerfil"
          >
            <span>{{ salvandoPerfil ? 'Salvando...' : 'Salvar alterações' }}</span>
            <span class="text-lg" aria-hidden="true">→</span>
          </button>
        </form>

        <!-- Alterar senha -->
        <form
          class="w-full rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-[0_18px_50px_rgba(40,75,80,0.08)] sm:p-8"
          @submit.prevent="changePassword"
        >
          <div class="mb-6">
            <p class="mb-2 text-[0.58rem] font-bold tracking-[0.14em] text-[#6b8b8a]">SEGURANÇA</p>
            <h2 class="text-xl font-semibold text-[#233f47] sm:text-2xl">Alterar senha</h2>
            <p class="mt-1.5 text-sm text-[#718281]">Use de 8 a 72 caracteres com letras e números.</p>
          </div>

          <div class="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
            <div class="sm:col-span-2">
              <label class="mb-1.5 block text-xs font-bold text-[#3d5558]" for="current-password">SENHA ATUAL</label>
              <PasswordInput
                id="current-password"
                v-model="password.current"
                name="current-password"
                autocomplete="current-password"
                placeholder="Digite sua senha atual"
                required
              />
            </div>

            <div>
              <label class="mb-1.5 block text-xs font-bold text-[#3d5558]" for="new-password">NOVA SENHA</label>
              <PasswordInput
                id="new-password"
                v-model="password.next"
                name="new-password"
                autocomplete="new-password"
                placeholder="Crie uma nova senha"
                :minlength="8"
                required
              />
            </div>

            <div>
              <label class="mb-1.5 block text-xs font-bold text-[#3d5558]" for="confirm-password">CONFIRMAR NOVA SENHA</label>
              <PasswordInput
                id="confirm-password"
                v-model="password.confirm"
                name="confirm-password"
                autocomplete="new-password"
                placeholder="Repita a nova senha"
                :minlength="8"
                required
              />
            </div>
          </div>

          <p
            v-if="passwordError"
            class="mt-4 rounded-lg border border-[#e6c9c4] bg-[#fbf1ef] px-3 py-2 text-xs font-semibold text-[#8a3d33]"
            role="alert"
          >
            {{ passwordError }}
          </p>
          <p
            v-if="passwordMessage"
            class="mt-4 rounded-lg border border-[#dfe7e1] bg-[#e8efea] px-3 py-2 text-xs font-semibold text-[#3d5558]"
            role="status"
          >
            {{ passwordMessage }}
          </p>

          <button
            class="mt-6 flex h-11 w-full cursor-pointer items-center justify-between rounded-lg border-0 bg-[#284b50] px-4 text-sm font-bold text-white transition duration-200 hover:bg-[#1f3d42] disabled:opacity-60"
            type="submit"
            :disabled="salvandoSenha"
          >
            <span>{{ salvandoSenha ? 'Atualizando...' : 'Atualizar senha' }}</span>
            <span class="text-lg" aria-hidden="true">→</span>
          </button>
        </form>

        <!-- Sair da conta -->
        <section
          class="flex w-full flex-col gap-4 rounded-2xl border border-[#dfe7e1] bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-8"
        >
          <div>
            <h2 class="text-lg font-semibold text-[#233f47]">Sair da conta</h2>
            <p class="mt-1 text-sm text-[#718281]">Encerre sua sessão neste dispositivo.</p>
          </div>
          <button
            class="h-11 w-full shrink-0 cursor-pointer rounded-lg border border-[#d4dfda] bg-white px-5 text-sm font-bold text-[#284b50] transition duration-200 hover:bg-[#f7f8f3] sm:w-auto"
            type="button"
            @click="logout"
          >
            Sair
          </button>
        </section>
      </div>
    </div>
  </main>
</template>
