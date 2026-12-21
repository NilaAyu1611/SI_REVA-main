import type { LampiranFileRef } from '@/utils/laporanLampiran'

export async function uploadLaporanLampiranFile(file: File): Promise<LampiranFileRef> {
  const body = new FormData()
  body.append('file', file)
  return await $fetch<LampiranFileRef>('/api/laporan-lampiran/upload', {
    method: 'POST',
    body,
  })
}

export function isLampiranEmbeddedDataUrl(url: string): boolean {
  return url.trim().toLowerCase().startsWith('data:')
}