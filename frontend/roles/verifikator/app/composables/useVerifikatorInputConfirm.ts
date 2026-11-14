import { reactive } from 'vue'
import {
  buildVerifikatorInputConfirmCopy,
  type VerifikatorInputLockScope,
} from '@/utils/verifikatorInputAccessKeys'

type ConfirmState = {
  open: boolean
  eyebrow: string
  title: string
  message: string
  hint: string
  confirmText: string
  variant: 'primary' | 'danger'
}

const dialogState = reactive<ConfirmState>({
  open: false,
  eyebrow: 'Konfirmasi',
  title: '',
  message: '',
  hint: '',
  confirmText: 'Ya, lanjutkan',
  variant: 'primary',
})

let resolvePending: ((ok: boolean) => void) | null = null

export function useVerifikatorInputConfirmState() {
  return dialogState
}

export function requestVerifikatorInputConfirm(
  open: boolean,
  scope: VerifikatorInputLockScope = 'unit',
  label?: string,
): Promise<boolean> {
  if (resolvePending) {
    resolvePending(false)
    resolvePending = null
  }
  const copy = buildVerifikatorInputConfirmCopy(open, scope, label)
  Object.assign(dialogState, { ...copy, open: true })
  return new Promise<boolean>((resolve) => {
    resolvePending = resolve
  })
}

export function resolveVerifikatorInputConfirm(ok: boolean) {
  dialogState.open = false
  if (resolvePending) {
    resolvePending(ok)
    resolvePending = null
  }
}
