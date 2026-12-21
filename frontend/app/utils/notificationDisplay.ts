import type { Component } from 'vue'
import {
  IconCircleCheck,
  IconClipboardCheck,
  IconRefresh,
  IconSend,
  IconShieldCheck,
  IconX,
} from '@tabler/icons-vue'
import type { AppNotification } from '@/composables/useNotifications'

export type NotificationTone = 'success' | 'danger' | 'info' | 'warn' | 'neutral'

export type NotificationVisual = {
  icon: Component
  tone: NotificationTone
  chip: string
}

const DEFAULT_VISUAL: NotificationVisual = {
  icon: IconClipboardCheck,
  tone: 'neutral',
  chip: 'Info',
}

export function notificationVisual(kind: string): NotificationVisual {
  switch (kind) {
    case 'pk_approved':
      return { icon: IconCircleCheck, tone: 'success', chip: 'Disetujui' }
    case 'pk_rejected':
      return { icon: IconX, tone: 'danger', chip: 'Ditolak' }
    case 'pk_submitted':
      return { icon: IconSend, tone: 'info', chip: 'Antrian verifikator' }
    case 'pk_reverify':
      return { icon: IconRefresh, tone: 'warn', chip: 'Verifikasi ulang' }
    case 'pk_baseline_admin_edit':
      return { icon: IconShieldCheck, tone: 'warn', chip: 'Baseline' }
    case 'laporan_submitted':
      return { icon: IconSend, tone: 'info', chip: 'Laporan diajukan' }
    case 'laporan_approved':
      return { icon: IconCircleCheck, tone: 'success', chip: 'Laporan disetujui' }
    case 'laporan_rejected':
      return { icon: IconX, tone: 'danger', chip: 'Laporan dikembalikan' }
    case 'laporan_kinerja_saved':
      return { icon: IconClipboardCheck, tone: 'info', chip: 'Laporan kinerja' }
    default:
      return DEFAULT_VISUAL
  }
}

/** Hilangkan literal "null" dari notifikasi lama / data belum lengkap. */
export function sanitizeNotificationText(text: string): string {
  return text
    .replace(/"null"/gi, 'indikator')
    .replace(/\bnull\b/gi, 'indikator')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

export function formatNotificationWhen(iso: string): string {
  try {
    const d = new Date(iso)
    const now = Date.now()
    const diffMs = now - d.getTime()
    if (diffMs < 60_000) return 'Baru saja'
    if (diffMs < 3600_000) return `${Math.floor(diffMs / 60_000)} menit lalu`
    if (diffMs < 86_400_000) return `${Math.floor(diffMs / 3600_000)} jam lalu`
    return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(d)
  } catch {
    return iso
  }
}

/** Notifikasi ditujukan per jenis — selaras backend notifyRole / notifyUsersInUnit. */
export function notificationVisibleForRole(kind: string, roleSlug: string): boolean {
  const role = roleSlug.toLowerCase()
  switch (kind) {
    case 'pk_submitted':
      return role === 'verifikator' || role === 'super_admin' || role === 'user_admin'
    case 'pk_approved':
    case 'pk_rejected':
    case 'pk_reverify':
      return (
        role === 'unit_kerja' ||
        role === 'pimpinan' ||
        role === 'super_admin' ||
        role === 'user_admin'
      )
    case 'pk_baseline_admin_edit':
      return true
    case 'laporan_submitted':
      return role === 'verifikator' || role === 'super_admin' || role === 'user_admin'
    case 'laporan_approved':
    case 'laporan_rejected':
      return (
        role === 'unit_kerja' ||
        role === 'pimpinan' ||
        role === 'super_admin' ||
        role === 'user_admin'
      )
    case 'laporan_kinerja_saved':
      return role === 'pimpinan' || role === 'user_admin' || role === 'super_admin'
    default:
      return true
  }
}

export function decorateNotification(
  n: AppNotification,
  roleSlug: string,
): AppNotification & { displayTitle: string; displayBody: string; visual: NotificationVisual } {
  return {
    ...n,
    displayTitle: sanitizeNotificationText(n.title),
    displayBody: sanitizeNotificationText(n.body),
    visual: notificationVisual(n.kind),
    linkPath: n.linkPath,
  }
}