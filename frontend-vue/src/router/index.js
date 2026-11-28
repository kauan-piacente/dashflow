import { createRouter, createWebHistory } from 'vue-router'

import Home from '../views/Home.vue'
import Login from '../views/Login.vue'
import Register from '../views/Register.vue'
import Dashboard from '../views/Dashboard.vue'
import Upload from '../views/Upload.vue'
import Insights from '../views/Insights.vue'
import Historic from '../views/Historic.vue'
import Profile from '../views/Profile.vue'
import AppLayout from '../layout/AppLayout.vue'
import { obterTokenSalvo } from '../services/api'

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
]

const router = createRouter({
  history: createWebHistory(),
  routes,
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
