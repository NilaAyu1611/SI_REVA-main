export async function requireRaScopedApi(): Promise<void> {
  let capabilities: { scopedActivityYear?: boolean }
  try {
    capabilities = await $fetch('/api/rencana-aksi/capabilities')
  } catch (error) {
    console.error('[rencana-aksi] gagal memeriksa kemampuan backend', error)
    throw new Error('Backend belum mendukung penyimpanan tahun aktivitas. Perbarui dan mulai ulang backend sebelum menyimpan.')
  }
  if (capabilities.scopedActivityYear !== true) {
    throw new Error('Backend belum mendukung penyimpanan tahun aktivitas. Perbarui dan mulai ulang backend sebelum menyimpan.')
  }
}
