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
  { path: '/', component: Home },
  { path: '/login', component: Login, meta: { guestOnly: true } },
  { path: '/register', component: Register, meta: { guestOnly: true } },
  {
    path: '/',
    component: AppLayout,
    meta: { requiresAuth: true },
    children: [
      { path: 'dashboard', component: Dashboard },
      { path: 'upload', component: Upload },
      { path: 'insights', component: Insights },
      { path: 'historic', component: Historic },
      { path: 'profile', component: Profile },
    ],
  },
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFound },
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

export default router
