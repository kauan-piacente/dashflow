<script setup>
import HeaderLogged from '../components/HeaderLogged.vue'
</script>

<template>
  <div class="min-h-dvh bg-white">
    <HeaderLogged />
    <main class="pb-24 md:pb-10">
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>
  </div>
</template>
