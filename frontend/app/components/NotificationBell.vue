<template>
  <div ref="rootRef" class="notif-root">
    <button
      type="button"
      class="notif-bell"
      aria-label="Notifikasi"
      :aria-expanded="open"
      @click="toggle"
    >
      <IconBell :size="20" class="notif-bell__icon" :stroke="1.75" />
      <span v-if="unreadCount > 0" class="notif-bell__badge">
        {{ unreadCount > 9 ? '9+' : unreadCount }}
      </span>
    </button>

    <Transition name="notif-drop">
      <div v-if="open" class="notif-panel">
        <header class="notif-panel__head">
          <div>
            <p class="notif-panel__title">Notifikasi</p>
            <p v-if="unreadCount > 0" class="notif-panel__sub">{{ unreadCount }} belum dibaca</p>
          </div>
          <button
            v-if="unreadCount > 0"
            type="button"
            class="notif-panel__mark"
            @click="markAllRead"
          >
            Tandai semua dibaca
          </button>
        </header>

        <div v-if="loading && !items.length" class="notif-panel__empty">Memuat…</div>
        <div v-else-if="loadError" class="notif-panel__empty notif-panel__empty--error">
          <p>{{ loadError }}</p>
        </div>
        <div v-else-if="!items.length" class="notif-panel__empty">
          <p>Belum ada pemberitahuan.</p>
          <p class="notif-panel__hint">
            Notifikasi muncul setelah ada usulan PK, laporan pemantauan, atau laporan kinerja dari
            unit.
          </p>
        </div>

        <ul v-if="items.length" class="notif-list" role="list">
          <li v-for="n in items" :key="n.id">
            <NuxtLink
              v-if="n.linkPath"
              :to="n.linkPath"
              class="notif-item"
              :class="[
                `notif-item--${n.visual?.tone ?? 'neutral'}`,
                { 'notif-item--unread': n.unread },
              ]"
              @click="onItemClick(n)"
            >
              <span class="notif-item__main">
                <span class="notif-item__row">
                  <span class="notif-item__chip">{{ n.visual?.chip ?? 'Info' }}</span>
                  <time class="notif-item__time">{{ formatWhen(n.createdAt) }}</time>
                </span>
                <span class="notif-item__title">{{ n.displayTitle ?? n.title }}</span>
                <span class="notif-item__body">{{ n.displayBody ?? n.body }}</span>
              </span>
              <span v-if="n.unread" class="notif-item__dot" aria-hidden="true" />
            </NuxtLink>
            <button
              v-else
              type="button"
              class="notif-item"
              :class="[
                `notif-item--${n.visual?.tone ?? 'neutral'}`,
                { 'notif-item--unread': n.unread },
              ]"
              @click="onItemClick(n)"
            >
              <span class="notif-item__main">
                <span class="notif-item__row">
                  <span class="notif-item__chip">{{ n.visual?.chip ?? 'Info' }}</span>
                  <time class="notif-item__time">{{ formatWhen(n.createdAt) }}</time>
                </span>
                <span class="notif-item__title">{{ n.displayTitle ?? n.title }}</span>
                <span class="notif-item__body">{{ n.displayBody ?? n.body }}</span>
              </span>
              <span v-if="n.unread" class="notif-item__dot" aria-hidden="true" />
            </button>
          </li>
        </ul>

        <footer
          v-if="showPushPrompt"
          class="notif-panel__push"
        >
          <p class="notif-panel__push-text">
            Terima pemberitahuan di HP saat aplikasi ditutup (Chrome Android).
          </p>
          <button
            type="button"
            class="notif-panel__push-btn"
            :disabled="!canEnablePush || pushBusy"
            @click="onEnablePush"
          >
            {{ pushBusy ? 'Mendaftarkan…' : subscribedPush ? 'Sudah aktif' : 'Aktifkan di perangkat' }}
          </button>
          <p v-if="pushMessage" class="notif-panel__push-msg">{{ pushMessage }}</p>
        </footer>

        <footer
          v-if="!showPushPrompt && showPushFooter"
          class="notif-panel__push notif-panel__push--compact"
        >
          <span v-if="subscribedPush" class="notif-panel__push-ok">Notifikasi perangkat aktif</span>
        </footer>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { IconBell } from '@tabler/icons-vue'
import { formatNotificationWhen } from '@/utils/notificationDisplay'
import { useNotifications, type AppNotification } from '@/composables/useNotifications'
import { useWebPush } from '@/composables/useWebPush'

const { items, unreadCount, loading, loadError, open, refresh, markRead, markAllRead } =
  useNotifications()
const {
  showPrompt: showPushPrompt,
  canEnable: canEnablePush,
  subscribed: subscribedPush,
  busy: pushBusy,
  message: pushMessage,
  enablePush,
  refreshStatus: refreshPushStatus,
} = useWebPush()
const showPushFooter = computed(() => subscribedPush.value)
const rootRef = ref<HTMLElement | null>(null)

function toggle() {
  open.value = !open.value
  if (open.value) {
    void refresh()
    void refreshPushStatus()
  }
}

async function onEnablePush() {
  const ok = await enablePush()
  if (ok) void refreshPushStatus()
}

function onItemClick(n: AppNotification) {
  if (n.unread) void markRead(n.id)
  open.value = false
}

function formatWhen(iso: string): string {
  return formatNotificationWhen(iso)
}

function handleClickOutside(event: MouseEvent) {
  if (rootRef.value && !rootRef.value.contains(event.target as Node)) {
    open.value = false
  }
}

onMounted(() => document.addEventListener('mousedown', handleClickOutside))
onUnmounted(() => document.removeEventListener('mousedown', handleClickOutside))
</script>

<style scoped>
.notif-root {
  position: relative;
}

.notif-bell {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 999px;
  border: none;
  background: transparent;
  cursor: pointer;
  transition: background 0.15s ease;
}

.notif-bell:hover {
  background: rgba(255, 255, 255, 0.12);
}

.notif-bell__icon {
  color: #fff;
}

.notif-bell__badge {
  position: absolute;
  top: 0.15rem;
  right: 0.1rem;
  min-width: 1.05rem;
  height: 1.05rem;
  padding: 0 0.25rem;
  border-radius: 999px;
  background: linear-gradient(135deg, #f43f5e, #e11d48);
  color: #fff;
  font-size: 0.5625rem;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 0 0 2px var(--sv-brand-900, #0b4f8a);
}

.notif-panel {
  position: absolute;
  right: 0;
  margin-top: 0.5rem;
  width: min(24rem, calc(100vw - 1.5rem));
  background: #fff;
  border-radius: 1rem;
  border: 1px solid #e2e8f0;
  box-shadow:
    0 4px 6px -1px rgba(15, 23, 42, 0.08),
    0 20px 40px -12px rgba(15, 23, 42, 0.22);
  z-index: 200;
  overflow: hidden;
}

.notif-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.9rem 1rem;
  background: linear-gradient(180deg, #f8fafc 0%, #fff 100%);
  border-bottom: 1px solid #f1f5f9;
}

.notif-panel__title {
  font-size: 0.9375rem;
  font-weight: 800;
  color: #0f172a;
  letter-spacing: -0.02em;
}

.notif-panel__sub {
  margin-top: 0.15rem;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #64748b;
}

.notif-panel__mark {
  flex-shrink: 0;
  border: none;
  background: #eff6ff;
  color: #1d4ed8;
  font-size: 0.6875rem;
  font-weight: 700;
  padding: 0.35rem 0.55rem;
  border-radius: 0.5rem;
  cursor: pointer;
}

.notif-panel__mark:hover {
  background: #dbeafe;
}

.notif-panel__empty {
  padding: 2rem 1rem;
  text-align: center;
  font-size: 0.8125rem;
  color: #64748b;
}

.notif-panel__empty--error {
  color: #b45309;
}

.notif-panel__hint {
  margin-top: 0.5rem;
  font-size: 0.6875rem;
  line-height: 1.45;
  color: #94a3b8;
}

.notif-panel__push {
  padding: 0.75rem 1rem 1rem;
  border-top: 1px solid #f1f5f9;
  background: #f8fafc;
}

.notif-panel__push--compact {
  padding: 0.5rem 1rem;
  text-align: center;
}

.notif-panel__push-text {
  font-size: 0.6875rem;
  line-height: 1.45;
  color: #64748b;
  margin-bottom: 0.5rem;
}

.notif-panel__push-btn {
  width: 100%;
  border: none;
  border-radius: 0.5rem;
  padding: 0.5rem 0.75rem;
  font-size: 0.75rem;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, #2563eb, #1d4ed8);
  cursor: pointer;
}

.notif-panel__push-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.notif-panel__push-msg {
  margin-top: 0.4rem;
  font-size: 0.625rem;
  color: #b45309;
  line-height: 1.4;
}

.notif-panel__push-ok {
  font-size: 0.6875rem;
  font-weight: 600;
  color: #047857;
}

@media (max-width: 640px) {
  .notif-panel {
    position: fixed;
    top: 4.75rem;
    right: 0.65rem;
    left: 0.65rem;
    width: auto;
    max-width: none;
    margin-top: 0;
  }
}

.notif-list {
  max-height: min(22rem, 55vh);
  overflow-y: auto;
  overscroll-behavior: contain;
  margin: 0;
  padding: 0.35rem 0;
  list-style: none;
}

.notif-list::-webkit-scrollbar {
  width: 6px;
}

.notif-list::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 999px;
}

.notif-item {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  width: 100%;
  text-align: left;
  padding: 0.75rem 1rem;
  border: none;
  background: transparent;
  cursor: pointer;
  text-decoration: none;
  color: inherit;
  position: relative;
  transition: background 0.12s ease;
}

.notif-item:hover {
  background: #f8fafc;
}

.notif-item--unread {
  background: linear-gradient(90deg, rgba(59, 130, 246, 0.07) 0%, transparent 70%);
}

.notif-item__main {
  flex: 1;
  min-width: 0;
}

.notif-item__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.2rem;
}

.notif-item__chip {
  font-size: 0.625rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #64748b;
}

.notif-item--success .notif-item__chip {
  color: #047857;
}

.notif-item--danger .notif-item__chip {
  color: #b91c1c;
}

.notif-item__time {
  font-size: 0.625rem;
  color: #94a3b8;
  white-space: nowrap;
}

.notif-item__title {
  display: block;
  font-size: 0.8125rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.35;
}

.notif-item__body {
  display: block;
  margin-top: 0.2rem;
  font-size: 0.75rem;
  line-height: 1.45;
  color: #475569;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.notif-item__dot {
  position: absolute;
  right: 0.65rem;
  top: 50%;
  transform: translateY(-50%);
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 999px;
  background: #3b82f6;
}

.notif-drop-enter-active,
.notif-drop-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.notif-drop-enter-from,
.notif-drop-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
}
</style>