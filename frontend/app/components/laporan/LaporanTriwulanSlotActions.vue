<template>
  <div class="lap-slot-crud">
    <NuxtLink
      v-if="canBuat"
      :to="buatTo"
      class="lap-slot-crud__btn lap-slot-crud__btn--primary"
    >
      Buat
    </NuxtLink>
    <NuxtLink
      v-if="canLihat"
      :to="lihatTo"
      class="lap-slot-crud__btn"
    >
      Lihat
    </NuxtLink>
    <NuxtLink
      v-if="canEdit"
      :to="editTo"
      class="lap-slot-crud__btn"
    >
      Edit
    </NuxtLink>
    <button
      v-if="canHapus"
      type="button"
      class="lap-slot-crud__btn lap-slot-crud__btn--danger"
      @click="emit('hapus')"
    >
      Hapus
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  canBuat: boolean
  canLihat: boolean
  canEdit: boolean
  canHapus: boolean
  buatTo: string
  lihatTo: string
  editTo: string
}>()

const emit = defineEmits<{ hapus: [] }>()
</script>

<style scoped>
.lap-slot-crud {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.35rem;
}

.lap-slot-crud__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2rem;
  padding: 0 0.65rem;
  border-radius: 0.45rem;
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #475569;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}

.lap-slot-crud__btn:hover {
  border-color: #1e4f83;
  color: #1e4f83;
  background: #f8fafc;
}

.lap-slot-crud__btn--primary {
  color: #fff;
  background: linear-gradient(180deg, #22c55e 0%, #16a34a 100%);
  border-color: #15803d;
}

.lap-slot-crud__btn--primary:hover {
  filter: brightness(1.03);
  color: #fff;
}

.lap-slot-crud__btn--danger {
  color: #b91c1c;
  border-color: #fecaca;
  background: #fff;
}

.lap-slot-crud__btn--danger:hover {
  background: #fef2f2;
}
</style>