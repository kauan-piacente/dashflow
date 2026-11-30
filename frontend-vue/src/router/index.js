import { createRouter, createWebHistory } from 'vue-router'
import { obterTokenSalvo } from '../services/api'

const AppLayout = () => import('../layout/AppLayout.vue')
const Home = () => import('../views/Home.vue')
const Login = () => import('../views/Login.vue')
const Register = () => import('../views/Register.vue')
const Dashboard = () => import('../views/Dashboard.vue')
const Upload = () => import('../views/Upload.vue')
const Insights = () => import('../views/Insights.vue')
const Historic = () => import('../views/Historic.vue')
const Profile = () => import('../views/Profile.vue')
const NotFound = () => import('../views/NotFound.vue')

const routes = [
  { path: '/', component: Home, meta: { title: 'Início' } },
  { path: '/login', component: Login, meta: { guestOnly: true, title: 'Entrar' } },
  { path: '/register', component: Register, meta: { guestOnly: true, title: 'Criar conta' } },
  {
    path: '/',
    component: AppLayout,
    meta: { requiresAuth: true },
    children: [
      { path: 'dashboard', component: Dashboard, meta: { title: 'Dashboard' } },
      { path: 'upload', component: Upload, meta: { title: 'Importar Planilha' } },
      { path: 'insights', component: Insights, meta: { title: 'Insights' } },
      { path: 'historic', component: Historic, meta: { title: 'Histórico' } },
      { path: 'profile', component: Profile, meta: { title: 'Perfil' } },
    ],
  },
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFound, meta: { title: 'Página não encontrada' } },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    }
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth' }
    }
    return { top: 0 }
  },
})

router.beforeEach((to) => {
  const autenticado = Boolean(obterTokenSalvo())
  if (to.matched.some((r) => r.meta.requiresAuth) && !autenticado) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  if (to.matched.some((r) => r.meta.guestOnly) && autenticado) {
    return { path: '/dashboard' }
  }
  return true
})

router.afterEach((to) => {
  const titulo = to.meta?.title
  document.title = titulo ? `${titulo} — Dashflow` : 'Dashflow'
})

export default router
