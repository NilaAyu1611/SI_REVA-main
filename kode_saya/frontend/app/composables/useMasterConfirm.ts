import { reactive } from 'vue'

export type MasterConfirmOptions = {
  title: string
  message: string
  hint?: string
  confirmText?: string
  cancelText?: string
  variant?: 'danger' | 'primary'
  eyebrow?: string
}

export function useMasterConfirm() {
  const dlg = reactive({
    open: false,
    title: '',
    message: '',
    hint: '',
    confirmText: 'Ya, lanjutkan',
    cancelText: 'Batal',
    variant: 'danger' as 'danger' | 'primary',
    eyebrow: 'Konfirmasi',
    loading: false,
    _resolve: null as ((v: boolean) => void) | null,
  })

  function ask(options: MasterConfirmOptions): Promise<boolean> {
    dlg.title = options.title
    dlg.message = options.message
    dlg.hint = options.hint ?? ''
    dlg.confirmText = options.confirmText ?? 'Ya, lanjutkan'
    dlg.cancelText = options.cancelText ?? 'Batal'
    dlg.variant = options.variant ?? 'danger'
    dlg.eyebrow = options.eyebrow ?? 'Konfirmasi'
    dlg.open = true
    return new Promise((resolve) => {
      dlg._resolve = resolve
    })
  }

  function onConfirm() {
    dlg.open = false
    dlg._resolve?.(true)
    dlg._resolve = null
  }

  function onCancel() {
    dlg.open = false
    dlg._resolve?.(false)
    dlg._resolve = null
  }

  return { dlg, ask, onConfirm, onCancel }
}