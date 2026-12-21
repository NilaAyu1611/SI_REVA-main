<template>
  <div
    ref="refDropdown"
    class="relative min-w-0"
    :class="fullWidth ? 'block w-full max-w-full' : 'inline-block max-w-[16rem]'"
  >
    <!-- Main Toggle Button -->
    <button
      type="button"
      @click="open = !open"
      class="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-sm transition-all hover:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-100"
      :class="
        fullWidth
          ? 'w-full min-w-0 max-w-full'
          : 'w-auto min-w-[8.5rem] max-w-[16rem]'
      "
      :title="currentLabel || placeholder"
    >
      <div class="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
        <component v-if="icon" :is="icon" :size="18" class="flex-shrink-0 text-slate-400" />
        <span class="truncate text-left">{{ currentLabel || placeholder }}</span>
      </div>
      <IconChevronDown :size="16" :class="['transition-transform shrink-0 text-slate-400', open ? 'rotate-180' : '']" />
    </button>

    <!-- Dropdown List -->
    <div
      v-if="open"
      class="absolute left-0 z-[999] mt-2 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1.5 shadow-2xl min-w-[200px]"
      :class="fullWidth ? 'right-0' : 'w-max min-w-full max-w-[20rem]'"
    >
      <button
        v-for="opt in normalizedOptions"
        :key="String(opt.value)"
        type="button"
        @click="select(opt)"
        class="w-full text-left px-4 py-2.5 text-[13px] hover:bg-slate-50 flex items-center justify-between transition-colors"
        :class="opt.value === modelValue ? 'text-blue-600 font-bold bg-blue-50/50' : 'text-slate-700 font-medium'"
      >
        <span class="truncate">{{ opt.label }}</span>
        <IconCheck v-if="opt.value === modelValue" :size="14" stroke-width="3" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, type Component } from 'vue';
import { IconChevronDown, IconCheck } from '@tabler/icons-vue';

interface Option {
  value: any;
  label: string;
}

const props = defineProps({
  icon: { type: [Object, Function] as unknown as () => Component | null, required: false, default: null },
  modelValue: { type: [String, Number, null] as any, required: true },
  options: { type: Array as () => (string | Option)[], required: true },
  placeholder: { type: String, default: 'Pilih...' },
  /** true = isi lebar kontainer (filter bar cascading); false = lebar kompak untuk toolbar */
  fullWidth: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue']);

const open = ref(false);
const refDropdown = ref<HTMLElement | null>(null);

const normalizedOptions = computed<Option[]>(() => {
  return props.options.map(opt => {
    if (typeof opt === 'string') {
      return { value: opt, label: opt };
    }
    return opt;
  });
});

const currentLabel = computed(() => {
  const found = normalizedOptions.value.find(opt => opt.value === props.modelValue);
  return found ? found.label : '';
});

const select = (opt: Option) => {
  emit('update:modelValue', opt.value);
  open.value = false;
};

const handleClickOutside = (event: MouseEvent) => {
  if (refDropdown.value && !refDropdown.value.contains(event.target as Node)) {
    open.value = false;
  }
};

onMounted(() => {
  document.addEventListener('mousedown', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('mousedown', handleClickOutside);
});
</script>
