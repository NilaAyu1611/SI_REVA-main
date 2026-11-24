<template>
  <div class="relative" ref="rootRef">
    <button
      type="button"
      class="relative p-2 rounded-full hover:bg-blue-800 transition-colors"
      aria-label="Notifikasi"
      :aria-expanded="open"
      @click="toggle"
    >
      <IconBell :size="20" class="text-white" :stroke="1.5" />
      <span
        v-if="unreadCount > 0"
        class="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center leading-none"
      >
        {{ unreadCount > 9 ? '9+' : unreadCount }}
      </span>
    </button>

    <div
      v-if="open"
      class="absolute right-0 mt-2 w-[min(22rem,calc(100vw-2rem))] bg-white rounded-2xl shadow-2xl border border-slate-200 z-[200] overflow-hidden"
    >
      <div class="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
        <p class="text-sm font-bold text-slate-800">Notifikasi</p>
        <button
          v-if="unreadCount > 0"
          type="button"
          class="text-xs font-semibold text-blue-600 hover:text-blue-800"
          @click="markAllRead"
        >
          Tandai semua dibaca
        </button>
      </div>

      <div v-if="loading && !items.length" class="px-4 py-8 text-center text-sm text-slate-500">
        Memuat…
      </div>
      <div v-else-if="!items.length" class="px-4 py-8 text-center text-sm text-slate-500">
        Belum ada pemberitahuan.
      </div>
      <ul v-else class="max-h-80 overflow-y-auto divide-y divide-slate-100">
        <li v-for="n in items" :key="n.id">
          <NuxtLink
            v-if="n.linkPath"
            :to="n.linkPath"
            class="block w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors"
            :class="n.unread ? 'bg-blue-50/40' : ''"
            @click="onItemClick(n)"
          >
            <p class="text-xs font-bold text-slate-800">{{ n.title }}</p>
            <p class="text-xs text-slate-600 mt-0.5 line-clamp-3">{{ n.body }}</p>
            <p class="text-[10px] text-slate-400 mt-1">{{ formatWhen(n.createdAt) }}</p>
          </NuxtLink>
          <button
            v-else
            type="button"
            class="block w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors"
            :class="n.unread ? 'bg-blue-50/40' : ''"
            @click="onItemClick(n)"
          >
            <p class="text-xs font-bold text-slate-800">{{ n.title }}</p>
            <p class="text-xs text-slate-600 mt-0.5 line-clamp-3">{{ n.body }}</p>
            <p class="text-[10px] text-slate-400 mt-1">{{ formatWhen(n.createdAt) }}</p>
          </button>
        </li>
      </ul>

      <p class="px-4 py-2 text-[10px] text-slate-400 border-t border-slate-100">
        Pemberitahuan otomatis sesuai peran dan aktivitas Anda.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { IconBell } from '@tabler/icons-vue'
import { useNotifications, type AppNotification } from '@/composables/useNotifications'

const { items, unreadCount, loading, open, refresh, markRead, markAllRead } = useNotifications()
const rootRef = ref<HTMLElement | null>(null)

function toggle() {
  open.value = !open.value
  if (open.value) void refresh()
}

function onItemClick(n: AppNotification) {
  if (n.unread) void markRead(n.id)
  open.value = false
}

function formatWhen(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

function handleClickOutside(event: MouseEvent) {
  if (rootRef.value && !rootRef.value.contains(event.target as Node)) {
    open.value = false
  }
}

onMounted(() => document.addEventListener('mousedown', handleClickOutside))
onUnmounted(() => document.removeEventListener('mousedown', handleClickOutside))
</script>