<template>
  <MasterConfirmDialog
    :open="state.open"
    :eyebrow="state.eyebrow"
    :title="state.title"
    :message="state.message"
    :hint="state.hint"
    :confirm-text="state.confirmText"
    cancel-text="Batal"
    :variant="state.variant === 'danger' ? 'danger' : 'primary'"
    @update:open="onOpenChange"
    @confirm="resolveVerifikatorInputConfirm(true)"
    @cancel="resolveVerifikatorInputConfirm(false)"
  />
</template>

<script setup lang="ts">
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import {
  resolveVerifikatorInputConfirm,
  useVerifikatorInputConfirmState,
} from '~/composables/useVerifikatorInputConfirm'

const state = useVerifikatorInputConfirmState()

function onOpenChange(open: boolean) {
  if (!open) resolveVerifikatorInputConfirm(false)
}
</script>
