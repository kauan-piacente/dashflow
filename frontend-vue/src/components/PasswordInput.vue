<script setup>
import { ref } from 'vue'

defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  id: {
    type: String,
    required: true,
  },
  name: {
    type: String,
    default: '',
  },
  autocomplete: {
    type: String,
    default: 'current-password',
  },
  placeholder: {
    type: String,
    default: 'Digite sua senha',
  },
  required: {
    type: Boolean,
    default: false,
  },
  minlength: {
    type: [Number, String],
    default: undefined,
  },
  maxlength: {
    type: [Number, String],
    default: undefined,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const visivel = ref(false)
</script>

<template>
  <div class="relative">
    <input
      :id="id"
      :name="name || id"
      :value="modelValue"
      :type="visivel ? 'text' : 'password'"
      :autocomplete="autocomplete"
      :placeholder="placeholder"
      :required="required"
      :minlength="minlength"
      :maxlength="maxlength"
      :disabled="disabled"
      @input="emit('update:modelValue', $event.target.value)"
      class="h-11 w-full rounded-lg border border-[#d4dfda] bg-[#fbfcf9] pl-3 pr-11 text-sm text-[#203941] outline-none placeholder:text-sm placeholder:text-[#9aa8a5] focus:border-[#638b89] focus:ring-2 focus:ring-[#638b89]/20 disabled:cursor-not-allowed disabled:opacity-60"
    />

    <button
      type="button"
      :aria-label="visivel ? 'Ocultar senha' : 'Mostrar senha'"
      :aria-pressed="visivel"
      :disabled="disabled"
      @click="visivel = !visivel"
      class="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-r-lg text-[#6b8b8a] transition-colors hover:text-[#284b50] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#638b89] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <!-- Olho aberto (mostrar senha) -->
      <svg v-if="!visivel" class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.8"
          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
        />
        <circle cx="12" cy="12" r="3" stroke-width="1.8" />
      </svg>

      <!-- Olho cortado (ocultar senha) -->
      <svg v-else class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.8"
          d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
        />
      </svg>
    </button>
  </div>
</template>
