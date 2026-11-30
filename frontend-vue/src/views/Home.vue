<script setup>
import { computed } from 'vue'
import Header from '../components/Header.vue'
import Footer from '../components/Footer.vue'
import heroImage from '../assets/hero.png'
import { useAuthStore } from '../stores/authStore'

const authStore = useAuthStore()
const destinoPrincipal = computed(() => (authStore.autenticado ? '/dashboard' : '/register'))
const destinoSecundario = computed(() => (authStore.autenticado ? '/upload' : '/login'))
</script>

<template>
  <div class="min-h-screen overflow-x-clip bg-[#f7f8f3] text-[#233f47]">
    <Header />

    <main>
      <section class="mx-auto mb-8 grid max-w-6xl items-center gap-10 px-5 py-8 sm:px-10 sm:py-12 lg:grid-cols-[1.55fr_0.95fr] lg:gap-16 lg:py-16">
        <div>
          <p class="mb-4 text-xs font-bold tracking-[0.16em] text-[#3c6e71] sm:mb-5">DADOS QUE TRABALHAM POR VOCÊ</p>
          <h1 class="max-w-2xl text-3xl font-extrabold leading-[1.1] tracking-tight text-[#284b50] sm:text-5xl lg:text-6xl">
            Clareza para transformar dados em <span class="text-[#3c6e71]">decisões.</span>
          </h1>
          <p class="mt-5 max-w-xl text-sm leading-7 text-[#557174] sm:mt-6 sm:text-lg sm:leading-8">
            Faça upload das suas planilhas, trate as informações e encontre os insights que ajudam seu negócio a avançar.
          </p>
          <div class="mt-7 flex flex-wrap items-center gap-4 sm:mt-8">
            <RouterLink
              class="inline-flex min-h-11 w-full items-center justify-center gap-3 rounded-lg bg-[#284b50] px-5 py-3 text-sm font-bold text-white no-underline transition hover:bg-[#1f3d42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50] focus-visible:ring-offset-2 sm:w-auto"
              :to="destinoPrincipal"
            >
              {{ authStore.autenticado ? 'Ir para o Dashboard' : 'Começar agora' }}
              <span class="text-lg" aria-hidden="true">→</span>
            </RouterLink>
            <a
              class="inline-flex min-h-11 items-center text-sm font-semibold text-[#557174] no-underline hover:text-[#284b50] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#284b50]"
              href="#servicos"
            >
              Conheça os serviços
            </a>
          </div>
          <div class="mt-10 grid grid-cols-3 gap-4 border-t border-[#dfe7e1] pt-5 text-xs text-[#557174] sm:mt-12 sm:flex sm:flex-wrap sm:gap-8 sm:text-sm">
            <p><strong class="block text-base text-[#284b50] sm:text-xl">3 etapas</strong>do dado ao insight</p>
            <p><strong class="block text-base text-[#284b50] sm:text-xl">1 lugar</strong>para sua análise</p>
            <p><strong class="block text-base text-[#284b50] sm:text-xl">+ clareza</strong>nas decisões</p>
          </div>
        </div>

        <div class="relative mx-auto w-full max-w-md lg:max-w-none">
          <div class="absolute -inset-3 rounded-3xl bg-[#e7eee8] sm:-inset-4"></div>
          <div class="relative overflow-hidden rounded-2xl border border-[#dfe7e1] bg-white p-3 shadow-[0_18px_50px_rgba(40,75,80,0.1)]">
            <img
              class="h-auto w-full rounded-xl object-cover"
              :src="heroImage"
              width="800"
              height="600"
              alt="Visualização de dados do Dashflow"
              decoding="async"
            />
            <div class="flex items-center justify-between gap-2 px-2 pb-1 pt-4">
              <div>
                <p class="text-[0.65rem] font-bold tracking-[0.12em] text-[#3c6e71]">VISÃO GERAL</p>
                <p class="mt-1 text-sm font-semibold text-[#284b50]">Seus dados, em perspectiva.</p>
              </div>
              <span class="shrink-0 rounded-full bg-[#e8efea] px-3 py-1 text-xs font-semibold text-[#284b50]">Atualizado</span>
            </div>
          </div>
        </div>
      </section>

      <section id="servicos" class="border-y border-[#dfe7e1] bg-white px-5 py-12 sm:px-10 sm:py-16 lg:py-20">
        <div class="mx-auto max-w-6xl">
          <div class="max-w-xl">
            <p class="mb-3 text-xs font-bold tracking-[0.16em] text-[#3c6e71] sm:mb-4">COMO O DASHFLOW AJUDA</p>
            <h2 class="text-2xl font-bold tracking-tight text-[#284b50] sm:text-4xl">Do arquivo bruto ao próximo passo.</h2>
            <p class="mt-3 text-sm leading-7 text-[#557174] sm:mt-4 sm:text-base">
              Uma jornada objetiva para você gastar menos tempo limpando dados e mais tempo entendendo o que eles dizem.
            </p>
          </div>

          <div class="mt-10 grid gap-8 sm:mt-12 lg:grid-cols-3 lg:gap-0">
            <article class="border-t border-[#cbdad2] pt-5 lg:mr-10">
              <span class="font-baloo text-3xl text-[#557174]">01</span>
              <h3 class="mt-3 text-xl font-semibold text-[#284b50]">Upload simples</h3>
              <p class="mt-2.5 text-sm leading-7 text-[#557174]">Envie planilhas de forma rápida e centralize os arquivos que sua equipe precisa acompanhar.</p>
              <RouterLink class="mt-4 inline-block text-sm font-bold text-[#284b50] no-underline hover:underline" :to="destinoSecundario">
                Começar a enviar →
              </RouterLink>
            </article>
            <article class="border-t border-[#cbdad2] pt-5 lg:mr-10">
              <span class="font-baloo text-3xl text-[#557174]">02</span>
              <h3 class="mt-3 text-xl font-semibold text-[#284b50]">Tratamento inteligente</h3>
              <p class="mt-2.5 text-sm leading-7 text-[#557174]">Organize e prepare os dados para reduzir inconsistências e deixar a análise mais segura.</p>
              <RouterLink class="mt-4 inline-block text-sm font-bold text-[#284b50] no-underline hover:underline" :to="destinoPrincipal">
                Acessar plataforma →
              </RouterLink>
            </article>
            <article class="border-t border-[#cbdad2] pt-5">
              <span class="font-baloo text-3xl text-[#557174]">03</span>
              <h3 class="mt-3 text-xl font-semibold text-[#284b50]">Insights visuais</h3>
              <p class="mt-2.5 text-sm leading-7 text-[#557174]">Enxergue tendências e oportunidades em uma visão clara, feita para apoiar decisões.</p>
              <RouterLink class="mt-4 inline-block text-sm font-bold text-[#284b50] no-underline hover:underline" :to="destinoPrincipal">
                Ver meu dashboard →
              </RouterLink>
            </article>
          </div>
        </div>
      </section>
    </main>

    <Footer />
  </div>
</template>
