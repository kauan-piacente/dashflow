import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './tailwind.css'
import App from './App.vue'
import router from './router'
import { registrarHandlerNaoAutorizado } from './services/api'
import { useAuthStore } from './stores/authStore'
import { useUiStore } from './stores/uiStore'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

let redirecionando401 = false
registrarHandlerNaoAutorizado(() => {
  if (redirecionando401) return
  redirecionando401 = true
  const authStore = useAuthStore(pinia)
  const uiStore = useUiStore(pinia)
  authStore.logout()
  uiStore.mostrarToast({
    tipo: 'warning',
    titulo: 'Sessão expirada',
    mensagem: 'Faça login novamente para continuar.',
  })
  const atual = router.currentRoute.value
  if (atual.path !== '/login') {
    const query = atual.fullPath && atual.fullPath !== '/' ? { redirect: atual.fullPath } : undefined
    router.push({ path: '/login', query }).finally(() => {
      redirecionando401 = false
    })
  } else {
    redirecionando401 = false
  }
})

app.mount('#app')
