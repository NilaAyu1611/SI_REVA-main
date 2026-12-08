import { ref, computed } from 'vue'
import type { LevelLaporanRecord, LaporanTriwulan, KinerjaIntegrationLevel } from '@/utils/kinerjaIntegrationStore'
import { listLevelLaporan } from '@/utils/kinerjaIntegrationStore'

export interface LevelLaporanSync {
  level: KinerjaIntegrationLevel
  recordId: number | string
  tahun: string
  triwulan: LaporanTriwulan
  unitKerja: string
  targetPkDisetujui: number | null
  realisasi: number | null
  linkReferensi: string
  analisa: string
  analisaPencapaian?: string
  analisaPermasalahan?: string
  rencanaTindakLanjut?: string
  analisisCapaianKinerja?: string[]
  usulanTargetTahunDepan?: number | null
  usulanTargetAlasan?: string
  capaianAksi: Array<{ id: string; uraian: string; capaian: string }>
  status: string
  catatanVerifikator?: string
  updatedAt: string
}

export function useLaporanSync() {
  const isSyncing = ref(false)
  const syncError = ref<string | null>(null)
  const lastSyncTime = ref<string | null>(null)

  /**
   * Convert LevelLaporanRecord dari localStorage ke format yang bisa dikirim ke backend.
   */
  function formatForSync(record: LevelLaporanRecord): LevelLaporanSync {
    return {
      level: record.level,
      recordId: record.recordId,
      tahun: String(record.tahun),
      triwulan: record.triwulan,
      unitKerja: record.unitKerja,
      targetPkDisetujui: record.targetPkDisetujui,
      realisasi: record.realisasi,
      linkReferensi: record.linkReferensi,
      analisa: record.analisa,
      analisaPencapaian: record.analisaPencapaian,
      analisaPermasalahan: record.analisaPermasalahan,
      rencanaTindakLanjut: record.rencanaTindakLanjut,
      analisisCapaianKinerja: record.analisisCapaianKinerja,
      usulanTargetTahunDepan: record.usulanTargetTahunDepan,
      usulanTargetAlasan: record.usulanTargetAlasan,
      capaianAksi: (record.capaianAksi ?? []).map((line) => ({
        id: line.id,
        uraian: line.uraian,
        capaian: line.capaian,
      })),
      status: record.status,
      catatanVerifikator: record.catatanVerifikator,
      updatedAt: record.updatedAt,
    }
  }

  /**
   * Sinkronisasi semua laporan level dari localStorage ke backend.
   * Hanya kirim laporan yang sudah diisi (status !== 'draft' atau ada realisasi).
   */
  async function syncAllLaporan() {
    isSyncing.value = true
    syncError.value = null

    try {
      const allLaporans = listLevelLaporan()

      if (!allLaporans.length) {
        console.log('No laporan to sync')
        return { success: true, synced: 0 }
      }

      // Filter: hanya kirim yang perlu disinkronisasi
      const toSync = allLaporans
        .filter((lap) => {
          // Sinkronisasi jika: sudah diajukan/approved/ditolak, atau ada realisasi
          return (
            lap.status !== 'draft' ||
            lap.realisasi != null ||
            (lap.capaianAksi?.length ?? 0) > 0
          )
        })
        .map(formatForSync)

      if (!toSync.length) {
        console.log('No laporan to sync after filtering')
        return { success: true, synced: 0 }
      }

      // POST ke backend
      const response = await $fetch('/api/laporan-kinerja-triwulan/sync', {
        method: 'POST',
        body: toSync,
      })

      lastSyncTime.value = new Date().toISOString()
      console.log('Sync successful:', response)
      return response
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      syncError.value = `Gagal sinkronisasi: ${message}`
      console.error('Sync error:', error)
      throw error
    } finally {
      isSyncing.value = false
    }
  }

  /**
   * Sinkronisasi laporan spesifik (saat user save di form).
   */
  async function syncSingleLaporan(record: LevelLaporanRecord) {
    if (record.status === 'draft' && !record.realisasi && !record.capaianAksi?.length) {
      // Skip draft tanpa data
      return { success: true, synced: 0, message: 'Draft tidak ada perubahan, skip sync' }
    }

    try {
      const formatted = formatForSync(record)
      const response = await $fetch('/api/laporan-kinerja-triwulan/sync', {
        method: 'POST',
        body: [formatted],
      })
      lastSyncTime.value = new Date().toISOString()
      return response
    } catch (error) {
      console.error('Single sync error:', error)
      throw error
    }
  }

  return {
    isSyncing: computed(() => isSyncing.value),
    syncError: computed(() => syncError.value),
    lastSyncTime: computed(() => lastSyncTime.value),
    syncAllLaporan,
    syncSingleLaporan,
  }
}
