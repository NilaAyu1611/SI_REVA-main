<template>
  <div class="max-w-lg mx-auto">
    <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-200" :class="forced ? 'bg-amber-50' : 'bg-slate-50'">
        <h1 class="text-lg font-semibold text-slate-800">
          {{ forced ? "Wajib ganti password" : "Ubah Password" }}
        </h1>
        <p class="text-sm text-slate-600 mt-1 leading-relaxed">
          <template v-if="forced">
            Buat password baru minimal 8 karakter sebelum melanjutkan ke dashboard.
          </template>
          <template v-else>
            Password awal mengikuti standar eselon unit (diatur User Admin di Kelola User). Jika lupa,
            hubungi <strong>User Admin</strong> untuk reset ke password standar eselon.
          </template>
        </p>
      </div>
      <form class="p-5 space-y-4" @submit.prevent="submit">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Password lama</label>
          <input
            v-model="currentPassword"
            type="password"
            required
            autocomplete="current-password"
            class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Password baru</label>
          <input
            v-model="newPassword"
            type="password"
            required
            minlength="8"
            autocomplete="new-password"
            class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
          />
          <p class="text-xs text-slate-500 mt-1">Minimal 8 karakter. Pilih password yang mudah Anda ingat.</p>
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">Ulangi password baru</label>
          <input
            v-model="confirmPassword"
            type="password"
            required
            minlength="8"
            autocomplete="new-password"
            class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
          />
        </div>
        <p v-if="errorMessage" class="text-sm text-red-600">{{ errorMessage }}</p>
        <button
          type="submit"
          :disabled="loading"
          class="w-full px-4 py-2 bg-[#1F4F85] hover:bg-blue-900 text-white rounded-lg font-medium text-sm disabled:opacity-50"
        >
          {{ loading ? "Menyimpan..." : "Simpan dan lanjut" }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

import { computed, ref } from "vue";
import { useAuthUser } from "@/composables/useAuthUser";
import { getRoleHomePath, resolveRoleSlug } from "@/utils/roles";

const { authUser, refreshAuthProfile, setAuthUser } = useAuthUser();
const forced = computed(() => !!authUser.value?.must_change_password);

const currentPassword = ref("");
const newPassword = ref("");
const confirmPassword = ref("");
const loading = ref(false);
const errorMessage = ref("");

async function submit() {
  errorMessage.value = "";
  if (newPassword.value.length < 8) {
    errorMessage.value = "Password baru minimal 8 karakter.";
    return;
  }
  if (newPassword.value !== confirmPassword.value) {
    errorMessage.value = "Konfirmasi password baru tidak sama.";
    return;
  }
  const userId = authUser.value?.id;
  if (!userId) {
    errorMessage.value = "Sesi login tidak ditemukan. Silakan login ulang.";
    return;
  }
  loading.value = true;
  try {
    const response = await fetch("/api/auth/change-password", {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
      body: JSON.stringify({
        user_id: userId,
        current_password: currentPassword.value,
        new_password: newPassword.value,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.statusMessage || result.message || "Gagal mengubah password");
    }
    const updated = await refreshAuthProfile();
    const user = updated ?? authUser.value;
    if (user) {
      setAuthUser({ ...user, must_change_password: false });
    }
    const role = resolveRoleSlug(user);
    await navigateTo(`/${role}${getRoleHomePath(role)}`, { replace: true });
  } catch (err: any) {
    errorMessage.value = err.message || "Terjadi kesalahan.";
  } finally {
    loading.value = false;
  }
}
</script>
