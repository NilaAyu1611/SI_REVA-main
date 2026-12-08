<template>
  <div class="relative inline-block">
    <button
      type="button"
      class="p-1.5 hover:bg-slate-100 rounded"
      :aria-label="`Aksi untuk ${rowLabel}`"
      @click.stop="toggleMenu"
    >
      <IconSettings :size="18" />
    </button>
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="menuOpen" class="fixed inset-0 z-40" @click="menuOpen = false" />
      </Transition>
      <Transition name="dropdown">
        <div v-if="menuOpen" class="absolute top-full right-0 mt-1 bg-white border border-slate-200 rounded shadow-lg z-50 min-w-48">
          <button
            type="button"
            class="block w-full text-left px-4 py-2 hover:bg-slate-50 text-sm"
            @click="() => { $emit('view'); menuOpen = false }"
          >
            👁️ Lihat
          </button>
          <button
            v-if="canEditDelete"
            type="button"
            class="block w-full text-left px-4 py-2 hover:bg-slate-50 text-sm"
            @click="() => { $emit('edit'); menuOpen = false }"
          >
            ✎ Edit
          </button>
          <button
            v-if="canEditDelete"
            type="button"
            class="block w-full text-left px-4 py-2 hover:bg-red-50 text-red-600 text-sm"
            @click="() => { $emit('delete'); menuOpen = false }"
          >
            🗑️ Hapus
          </button>
          <div class="border-t border-slate-200"></div>
          <button
            type="button"
            class="block w-full text-left px-4 py-2 hover:bg-slate-50 text-slate-600 text-sm"
            @click="() => { $emit('history'); menuOpen = false }"
          >
            📋 Riwayat
          </button>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { IconSettings } from '@tabler/icons-vue'

interface Props {
  rowLabel: string
  isSuperAdmin?: boolean
  status?: string
}

const props = withDefaults(defineProps<Props>(), {
  isSuperAdmin: false,
})

defineEmits<{
  view: []
  edit: []
  delete: []
  history: []
}>()

const menuOpen = ref(false)

const canEditDelete = computed(() => {
  return props.isSuperAdmin
})

const toggleMenu = () => {
  menuOpen.value = !menuOpen.value
}
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 150ms ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 150ms ease;
}
.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-2px);
}
</style>
