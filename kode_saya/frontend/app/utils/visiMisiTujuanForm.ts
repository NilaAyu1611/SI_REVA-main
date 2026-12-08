export type VmtFormTipe = 'VISI' | 'MISI' | 'TUJUAN'

export function validateVmtForm(input: {
  tipe: VmtFormTipe
  text: string
  parentId: number | null
  parentOptionsCount: number
}): string | null {
  const text = input.text.trim()
  if (!text) return 'Pernyataan wajib diisi.'
  if (text.length > 2000) return 'Pernyataan maksimal 2000 karakter.'

  if (input.tipe === 'VISI') return null

  if (input.parentOptionsCount === 0) {
    return input.tipe === 'MISI'
      ? 'Belum ada visi. Tambahkan visi terlebih dahulu.'
      : 'Belum ada misi. Tambahkan misi terlebih dahulu.'
  }
  if (input.parentId == null) {
    return input.tipe === 'MISI' ? 'Pilih visi induk.' : 'Pilih misi induk.'
  }
  return null
}

export function apiErrorMessage(err: unknown): string {
  const e = err as { data?: { message?: string; statusMessage?: string }; message?: string }
  return e?.data?.message || e?.data?.statusMessage || e?.message || 'Terjadi kesalahan.'
}
