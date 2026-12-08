import { ref, computed } from 'vue'

export interface LaporanActionRow {
  id: string | number
  kegiatan: string
  unit: string
  target: number
  capaian: number
  status: string
  createdAt?: string
  approvedAt?: string
}

export interface LaporanAuditEntry {
  id: number
  action: string
  performedBy: string
  performedAt: string
  changes?: Record<string, any>
  notes?: string
}

export function useLaporanActions() {
  const isSuperAdmin = computed(() => {
    // Get from auth store or current user context
    return useAuthStore()?.currentUser?.role === 'super_admin'
  })

  const showEditModal = ref(false)
  const showDeleteConfirm = ref(false)
  const showHistoryModal = ref(false)
  const isLoading = ref(false)

  const editingRow = ref<LaporanActionRow | null>(null)
  const historyData = ref<LaporanAuditEntry[]>([])

  const editForm = ref({
    uraian: '',
    capaian: 0,
    notes: '',
  })

  // ============ EDIT ============
  async function openEditModal(row: LaporanActionRow) {
    editingRow.value = { ...row }
    editForm.value = {
      uraian: row.kegiatan,
      capaian: row.capaian,
      notes: '',
    }
    showEditModal.value = true
  }

  async function saveEdit() {
    if (!editingRow.value) return

    isLoading.value = true
    try {
      const response = await $fetch(`/api/laporan-kinerja-triwulan/${editingRow.value.id}`, {
        method: 'PUT',
        body: {
          uraian: editForm.value.uraian,
          capaian: editForm.value.capaian,
          notes: editForm.value.notes,
          updatedBy: useAuthStore().currentUser?.id,
          updatedAt: new Date().toISOString(),
        },
      })

      useNuxtNotification().success(
        'Laporan berhasil diperbarui',
        'Perubahan telah tersimpan ke sistem'
      )

      showEditModal.value = false
      editingRow.value = null

      // Trigger refresh data
      return response
    } catch (err: any) {
      useNuxtNotification().error(
        'Gagal menyimpan perubahan',
        err.data?.message || err.message
      )
      throw err
    } finally {
      isLoading.value = false
    }
  }

  // ============ DELETE ============
  async function openDeleteConfirm(row: LaporanActionRow) {
    editingRow.value = row
    showDeleteConfirm.value = true
  }

  async function confirmDelete() {
    if (!editingRow.value) return

    isLoading.value = true
    try {
      await $fetch(`/api/laporan-kinerja-triwulan/${editingRow.value.id}`, {
        method: 'DELETE',
        body: {
          deletedBy: useAuthStore().currentUser?.id,
          deletedAt: new Date().toISOString(),
          reason: 'Super Admin delete - urgent correction',
        },
      })

      useNuxtNotification().success(
        'Laporan berhasil dihapus',
        'Data telah ditandai sebagai deleted (audit trail tersimpan)'
      )

      showDeleteConfirm.value = false
      editingRow.value = null

      return true
    } catch (err: any) {
      useNuxtNotification().error(
        'Gagal menghapus laporan',
        err.data?.message || err.message
      )
      throw err
    } finally {
      isLoading.value = false
    }
  }

  // ============ HISTORY/AUDIT TRAIL ============
  async function openHistoryModal(row: LaporanActionRow) {
    editingRow.value = row
    isLoading.value = true

    try {
      const history = await $fetch<LaporanAuditEntry[]>(
        `/api/laporan-kinerja-triwulan/${row.id}/history`
      )

      historyData.value = history || []
      showHistoryModal.value = true
    } catch (err: any) {
      useNuxtNotification().error(
        'Gagal memuat riwayat',
        err.data?.message || err.message
      )
    } finally {
      isLoading.value = false
    }
  }

  // ============ CLOSE MODALS ============
  function closeEditModal() {
    showEditModal.value = false
    editingRow.value = null
    editForm.value = { uraian: '', capaian: 0, notes: '' }
  }

  function closeDeleteConfirm() {
    showDeleteConfirm.value = false
    editingRow.value = null
  }

  function closeHistoryModal() {
    showHistoryModal.value = false
    historyData.value = []
  }

  // ============ VALIDATION ============
  function canEdit(row: LaporanActionRow): boolean {
    if (!isSuperAdmin.value) return false

    // Hanya bisa edit jika < 7 hari dari approved
    if (row.approvedAt) {
      const approvedDate = new Date(row.approvedAt)
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      if (approvedDate < sevenDaysAgo) {
        return false
      }
    }

    return true
  }

  function canDelete(row: LaporanActionRow): boolean {
    return isSuperAdmin.value
  }

  return {
    // State
    showEditModal,
    showDeleteConfirm,
    showHistoryModal,
    isLoading,
    editingRow,
    editForm,
    historyData,
    isSuperAdmin,

    // Methods
    openEditModal,
    saveEdit,
    closeEditModal,
    openDeleteConfirm,
    confirmDelete,
    closeDeleteConfirm,
    openHistoryModal,
    closeHistoryModal,
    canEdit,
    canDelete,
  }
}
