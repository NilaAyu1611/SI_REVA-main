/** Kunci buka/tutup input — level unit. */
export function unitInputAccessKey(unitKerjaId: number | null | undefined, unitLabel: string): string {
  if (unitKerjaId != null && Number.isFinite(unitKerjaId) && unitKerjaId > 0) {
    return `unit-id:${unitKerjaId}`
  }
  const label = String(unitLabel ?? '').trim()
  return label ? `unit:${label}` : 'unit:unknown'
}

/** Kunci per baris indikator (IK / record PK). */
export function indicatorInputAccessKey(recordId: number | string, rowKey?: string): string {
  const rid = recordId != null && String(recordId) !== '' && String(recordId) !== '0'
  if (rid) return `ik:${recordId}`
  const rk = String(rowKey ?? '').trim()
  return rk ? `row:${rk}` : 'row:unknown'
}

export function isUnitAccessKey(key: string): boolean {
  return key.startsWith('unit-id:') || key.startsWith('unit:')
}

export function isIndicatorAccessKey(key: string): boolean {
  return key.startsWith('ik:') || key.startsWith('row:')
}

export type VerifikatorInputLockScope = 'global' | 'unit' | 'indikator'

export type VerifikatorInputConfirmCopy = {
  eyebrow: string
  title: string
  message: string
  hint: string
  confirmText: string
  variant: 'primary' | 'danger'
}

export function buildVerifikatorInputConfirmCopy(
  open: boolean,
  scope: VerifikatorInputLockScope = 'unit',
  label?: string,
): VerifikatorInputConfirmCopy {
  const action = open ? 'Buka' : 'Kunci'
  const variant = open ? 'primary' : 'danger'
  const confirmText = open ? 'Ya, buka input' : 'Ya, kunci input'

  switch (scope) {
    case 'global':
      return {
        eyebrow: 'Kunci global · eselon I',
        title: `${action} input untuk semua unit & indikator?`,
        message: open
          ? 'Seluruh unit pada tab perencanaan ini dapat mengisi dan mengajukan usulan (per tahun yang aktif).'
          : 'Semua unit dan indikator pada level ini tidak dapat mengubah usulan sampai kunci global dibuka kembali.',
        hint: 'Berlaku untuk scope halaman ini saja (mis. Sasaran Program 2025).',
        confirmText,
        variant,
      }
    case 'indikator': {
      const ik = label?.trim() || 'indikator ini'
      return {
        eyebrow: 'Kunci per indikator',
        title: `${action} input untuk ${ik}?`,
        message: open
          ? 'Unit hanya dapat mengisi indikator ini jika kunci unit dan kunci global masih terbuka.'
          : 'Unit tidak dapat mengubah usulan untuk indikator ini. Indikator lain di unit yang sama tidak terpengaruh.',
        hint: 'Gunakan untuk menahan satu IK tanpa mengunci seluruh unit.',
        confirmText,
        variant,
      }
    }
    default: {
      const unit = label?.trim() || 'unit ini'
      return {
        eyebrow: 'Kunci per unit',
        title: `${action} input untuk unit «${unit}»?`,
        message: open
          ? 'Semua indikator di unit ini dapat diisi, kecuali yang dikunci per indikator atau kunci global.'
          : 'Seluruh indikator di unit ini tidak dapat diisi sampai unit dibuka kembali.',
        hint: 'Unit tidak melihat perubahan sampai halaman perencanaan mereka dimuat ulang atau disinkronkan.',
        confirmText,
        variant,
      }
    }
  }
}

/** Dialog aplikasi (bukan `window.confirm`) — lihat VerifikatorInputConfirmHost. */
export async function confirmVerifikatorInputToggle(
  open: boolean,
  scope: VerifikatorInputLockScope = 'unit',
  label?: string,
): Promise<boolean> {
  const { requestVerifikatorInputConfirm } = await import('~/composables/useVerifikatorInputConfirm')
  return requestVerifikatorInputConfirm(open, scope, label)
}
