<script setup>
import { onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PasswordInput from '../components/PasswordInput.vue'
import ProfileSkeleton from '../components/skeletons/ProfileSkeleton.vue'
import { useAuthStore } from '../stores/authStore'
import { useUiStore } from '../stores/uiStore'
import { labelPerfilUsuario } from '../utils/formatters'
import { validarSenha } from '../utils/validators'

const router = useRouter()
const authStore = useAuthStore()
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
const erroCarregamento = ref('')
const profileMessage = ref('')
const profileError = ref('')
const passwordMessage = ref('')
const passwordError = ref('')
const salvandoPerfil = ref(false)
const salvandoSenha = ref(false)
let profileTimer = null
let passwordTimer = null

const inputClass =
  'h-11 w-full rounded-lg border border-[#d4dfda] bg-[#fbfcf9] px-3 text-sm text-[#203941] outline-none placeholder:text-sm placeholder:text-[#6c7e7d] focus:border-[#284b50] focus:ring-2 focus:ring-[#284b50]/20'

async function carregarDadosPerfil() {
  erroCarregamento.value = ''
  if (!authStore.usuario) carregandoInicial.value = true
  try {
    const dados = await authStore.carregarPerfil()
    if (dados) {
      profile.name = dados.nome || ''
      profile.phone = dados.telefone || ''
      profile.email = dados.email || ''
    }
  } catch (e) {
    if (!authStore.usuario) {
      erroCarregamento.value = e.message || 'Não foi possível carregar os dados do perfil.'
    }
  } finally {
    carregandoInicial.value = false
  }
}

onMounted(carregarDadosPerfil)

onUnmounted(() => {
  if (profileTimer) clearTimeout(profileTimer)
  if (passwordTimer) clearTimeout(passwordTimer)
})

async function saveProfile() {
  profileMessage.value = ''
  profileError.value = ''
  if (profileTimer) clearTimeout(profileTimer)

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
    profileTimer = setTimeout(() => {
      profileMessage.value = ''
    }, 4000)
  } catch (e) {
    profileError.value = e.message || 'Erro ao atualizar perfil.'
  } finally {
    salvandoPerfil.value = false
  }
}

async function changePassword() {
  passwordMessage.value = ''
  passwordError.value = ''
  if (passwordTimer) clearTimeout(passwordTimer)

  if (!validarSenha(password.next)) {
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
    passwordTimer = setTimeout(() => {
      passwordMessage.value = ''
    }, 4000)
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
  uiStore.mostrarToast({
    tipo: 'info',
    mensagem: 'Sua sessão foi encerrada com segurança.',
  })
  router.push('/login')
}
</script>

<template>
  <div class="min-h-[calc(100dvh-72px)] bg-white text-[#233f47]">
    <div class="mx-auto w-full max-w-2xl px-4 pb-10 pt-5 sm:px-8 sm:pt-7">
      <nav class="mb-6 flex items-center justify-between sm:mb-8" aria-label="Navegação auxiliar">
        <RouterLink
          class="inline-flex min-h-9 items-center gap-2 text-xs font-medium text-[#557174] no-underline transition-colors hover:text-[#233f47] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50]"
          to="/dashboard"
        >
          <span class="text-base" aria-hidden="true">←</span>
          Voltar ao dashboard
        </RouterLink>
      </nav>

      <header class="mb-6">
        <p class="mb-2 text-xs font-bold tracking-[0.14em] text-[#3c6e71]">MINHA CONTA</p>
        <h1 class="text-2xl font-extrabold tracking-tight text-[#284b50] sm:text-4xl">Perfil</h1>
        <p class="mt-2 text-sm text-[#557174]">Mantenha seus dados de acesso atualizados.</p>
      </header>

      <ProfileSkeleton v-if="carregandoInicial" />

      <div
        v-else-if="erroCarregamento"
        class="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
        role="alert"
      >
        <p class="text-sm font-semibold text-red-700">{{ erroCarregamento }}</p>
        <button
          type="button"
          @click="carregarDadosPerfil"
          class="mt-4 min-h-10 cursor-pointer rounded-full bg-[#284b50] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#1f3d42]"
        >
          Tentar novamente
        </button>
      </div>

      <div v-else class="flex flex-col gap-6">
        <!-- Dados pessoais -->
        <form
          class="w-full rounded-2xl border border-[#dfe7e1] bg-white p-5 shadow-[0_18px_50px_rgba(40,75,80,0.08)] sm:p-8"
          @submit.prevent="saveProfile"
        >
          <div class="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="mb-2 text-xs font-bold tracking-[0.14em] text-[#3c6e71]">DADOS PESSOAIS</p>
              <h2 class="text-xl font-semibold text-[#233f47] sm:text-2xl">Suas informações</h2>
              <p class="mt-1.5 text-sm text-[#557174]">Esses dados são usados para identificar sua conta.</p>
            </div>
            <span
              v-if="authStore.usuario?.perfil"
              class="rounded-full bg-[#e8efea] px-3 py-1 text-[11px] font-bold text-[#284b50]"
            >
              {{ labelPerfilUsuario(authStore.usuario.perfil) }}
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
              <label class="mb-1.5 block text-xs font-bold text-[#3d5558]" for="email">E-MAIL</label>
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
            class="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
            role="alert"
          >
            {{ profileError }}
          </p>
          <p
            v-if="profileMessage"
            class="mt-4 rounded-lg border border-[#dfe7e1] bg-[#e8efea] px-3 py-2 text-xs font-semibold text-[#284b50]"
            role="status"
          >
            {{ profileMessage }}
          </p>

          <button
            class="mt-6 flex h-11 w-full cursor-pointer items-center justify-between rounded-lg border-0 bg-[#284b50] px-4 text-sm font-bold text-white transition duration-200 hover:bg-[#1f3d42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] focus-visible:ring-offset-2 disabled:opacity-60"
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
            <p class="mb-2 text-xs font-bold tracking-[0.14em] text-[#3c6e71]">SEGURANÇA</p>
            <h2 class="text-xl font-semibold text-[#233f47] sm:text-2xl">Alterar senha</h2>
            <p class="mt-1.5 text-sm text-[#557174]">Use de 8 a 72 caracteres com letras e números.</p>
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
            class="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
            role="alert"
          >
            {{ passwordError }}
          </p>
          <p
            v-if="passwordMessage"
            class="mt-4 rounded-lg border border-[#dfe7e1] bg-[#e8efea] px-3 py-2 text-xs font-semibold text-[#284b50]"
            role="status"
          >
            {{ passwordMessage }}
          </p>

          <button
            class="mt-6 flex h-11 w-full cursor-pointer items-center justify-between rounded-lg border-0 bg-[#284b50] px-4 text-sm font-bold text-white transition duration-200 hover:bg-[#1f3d42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] focus-visible:ring-offset-2 disabled:opacity-60"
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
            <p class="mt-1 text-sm text-[#557174]">Encerre sua sessão neste dispositivo.</p>
          </div>
          <button
            class="h-11 w-full shrink-0 cursor-pointer rounded-lg border border-[#d4dfda] bg-white px-5 text-sm font-bold text-[#284b50] transition duration-200 hover:bg-[#f7f8f3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] sm:w-auto"
            type="button"
            @click="logout"
          >
            Sair
          </button>
        </section>
      </div>
    </div>
  </div>
</template>
