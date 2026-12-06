<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="user-modal-root user-modal-root-top"
      role="dialog"
      aria-modal="true"
      aria-labelledby="eselon-password-title"
      @click.self="close"
    >
      <div class="user-modal-panel user-modal-panel-sm">
        <header class="user-modal-header">
          <div>
            <p class="user-modal-eyebrow">Kebijakan akun</p>
            <h2 id="eselon-password-title" class="user-modal-title">Password standar eselon</h2>
          </div>
          <button type="button" class="user-modal-close" aria-label="Tutup" @click="close">
            <IconX :size="20" :stroke="'2'" />
          </button>
        </header>

        <div class="user-modal-body space-y-5">
          <p class="text-sm text-slate-600 leading-relaxed">
            Dipakai saat menambah user atau reset password (kecuali diisi manual). Tidak mengubah password akun yang
            sudah ada.
          </p>

          <div v-if="pending" class="text-sm text-slate-500 py-4 text-center">Memuat...</div>
          <div v-else-if="loadError" class="text-sm text-red-600">{{ loadError }}</div>

          <form v-else class="space-y-5" @submit.prevent="save">
            <section v-for="tier in tiers" :key="tier.key" class="space-y-2">
              <div>
                <h3 class="text-sm font-semibold text-slate-800">{{ tier.label }}</h3>
                <p class="text-xs text-slate-500 mt-0.5">{{ tier.description }}</p>
              </div>
              <input
                v-model="form[tier.key]"
                type="text"
                autocomplete="off"
                class="form-control w-full"
                :placeholder="tier.placeholder"
              />
            </section>

            <footer class="user-modal-footer !px-0 !pb-0 !border-0 !bg-transparent">
              <button type="button" class="btn-secondary" :disabled="saving" @click="close">Batal</button>
              <button type="submit" class="btn-primary" :disabled="saving">
                {{ saving ? "Menyimpan..." : "Simpan" }}
              </button>
            </footer>
          </form>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { IconX } from "@tabler/icons-vue";
import type { EselonPasswordSettingsDto } from "@/composables/useEselonPasswordSettings";
import { useEselonPasswordSettings } from "@/composables/useEselonPasswordSettings";

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ (e: "update:open", value: boolean): void; (e: "saved"): void }>();

const toast = useToast();
const { settings, pending, error, refresh } = useEselonPasswordSettings();

const form = reactive({ eselon_i: "", eselon_ii: "" });

const tiers = computed(() => [
  {
    key: "eselon_i" as const,
    label: settings.value?.eselon_i?.label ?? "Eselon I",
    description:
      settings.value?.eselon_i?.description ??
      "Unit level 0–1 (LAN, Setama, Deputi, dan setara).",
    placeholder: "Password Eselon I",
  },
  {
    key: "eselon_ii" as const,
    label: settings.value?.eselon_ii?.label ?? "Eselon II",
    description:
      settings.value?.eselon_ii?.description ??
      "Unit level 2 (Biro, Direktorat, Pusat, dan setara).",
    placeholder: "Password Eselon II",
  },
]);

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) syncFormFromSettings();
  },
);

watch(settings, () => {
  if (props.open) syncFormFromSettings();
});

function syncFormFromSettings() {
  const value = settings.value;
  if (!value) return;
  form.eselon_i = value.eselon_i?.password ?? "";
  form.eselon_ii = value.eselon_ii?.password ?? "";
}

const loadError = computed(() => {
  const err = error.value as { message?: string } | null;
  return err?.message ?? "";
});

const saving = ref(false);

function close() {
  emit("update:open", false);
}

async function save() {
  if (saving.value) return;
  const eselonI = form.eselon_i.trim();
  const eselonIi = form.eselon_ii.trim();
  if (eselonI.length < 4 || eselonIi.length < 4) {
    toast.error("Password eselon minimal 4 karakter.");
    return;
  }
  saving.value = true;
  try {
    await $fetch<EselonPasswordSettingsDto>("/api/settings/eselon-passwords", {
      method: "PUT",
      headers: { "X-Requested-With": "XMLHttpRequest" },
      body: { eselon_i: eselonI, eselon_ii: eselonIi },
    });
    await refresh();
    emit("saved");
    toast.success("Password standar eselon disimpan.");
    close();
  } catch (e: any) {
    toast.error(e?.data?.message || e?.message || "Gagal menyimpan.");
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.user-modal-root {
  --sv-brand-900: #0e3359;
  --sv-brand-800: #1d5691;
  --sv-brand-700: #2c78c8;
  position: fixed;
  inset: 0;
  z-index: 70;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgb(15 23 42 / 0.35);
  backdrop-filter: blur(3px);
}

.user-modal-panel {
  width: 100%;
  max-width: 28rem;
  max-height: min(90vh, 44rem);
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 0.625rem;
  border: 1px solid #cbd5e1;
  box-shadow: 0 20px 40px rgb(15 23 42 / 0.12);
  overflow: hidden;
}

.user-modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.25rem;
  background: linear-gradient(180deg, var(--sv-brand-800) 0%, var(--sv-brand-900) 100%);
  color: #f8fafc;
}

.user-modal-eyebrow {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgb(248 250 252 / 0.75);
}

.user-modal-title {
  margin: 0.25rem 0 0;
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.3;
}

.user-modal-close {
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  border-radius: 0.375rem;
  border: 1px solid rgb(255 255 255 / 0.2);
  background: rgb(255 255 255 / 0.08);
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.user-modal-close:hover {
  background: rgb(255 255 255 / 0.18);
}

.user-modal-body {
  padding: 1.125rem 1.25rem;
  overflow-y: auto;
}

.user-modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding-top: 0.5rem;
}

.form-control {
  width: 100%;
  height: 2.375rem;
  padding: 0 0.75rem;
  font-size: 0.875rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
}

.form-control:focus {
  outline: none;
  border-color: var(--sv-brand-700);
  box-shadow: 0 0 0 3px rgb(44 120 200 / 0.18);
}

.btn-primary,
.btn-secondary {
  height: 2.375rem;
  padding: 0 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 0.5rem;
  cursor: pointer;
}

.btn-primary {
  border: 1px solid var(--sv-brand-800);
  background: var(--sv-brand-700);
  color: #fff;
}

.btn-primary:hover:not(:disabled) {
  background: var(--sv-brand-800);
}

.btn-primary:disabled {
  opacity: 0.55;
  cursor: wait;
}

.btn-secondary {
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #475569;
}

.btn-secondary:hover:not(:disabled) {
  background: #f1f5f9;
}
</style>
