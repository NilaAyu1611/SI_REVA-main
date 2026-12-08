<template>
  <div class="space-y-6 max-w-6xl mx-auto">
    <div class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
      <div>
        <h1 class="text-xl font-bold text-slate-800 tracking-tight">Dashboard Pengguna</h1>
        <p class="text-sm text-slate-500 mt-1">
          Ringkasan status akun SI-REVA. Klik baris untuk mengelola user di Master User.
        </p>
      </div>
      <NuxtLink
        :to="masterUserHref"
        class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1F4F85] text-white text-sm font-semibold hover:bg-blue-900 transition-colors shadow-sm"
      >
        <IconUserPlus :size="18" :stroke="'2'" />
        Kelola di Master User
      </NuxtLink>
    </div>

    <div v-if="pending" class="text-sm text-slate-500 py-8 text-center">Memuat data pengguna...</div>
    <div v-else-if="loadError" class="text-sm text-red-600 py-4">{{ loadError }}</div>

    <template v-else>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          class="bg-white rounded-xl border border-slate-200 shadow-sm p-5 text-left ring-2 ring-transparent hover:ring-[#1F4F85]/20 transition-all"
          :class="statusFilter === 'all' ? 'ring-[#1F4F85]/40' : ''"
          @click="statusFilter = 'all'"
        >
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Akun</span>
            <span class="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
              <IconUsers :size="20" :stroke="'2'" />
            </span>
          </div>
          <p class="text-3xl font-bold text-slate-800 mt-3 tabular-nums">{{ stats.total }}</p>
        </button>

        <button
          type="button"
          class="bg-white rounded-xl border border-slate-200 shadow-sm p-5 text-left ring-2 ring-transparent hover:ring-emerald-500/20 transition-all"
          :class="statusFilter === 'active' ? 'ring-emerald-500/40' : ''"
          @click="statusFilter = 'active'"
        >
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold uppercase tracking-wide text-emerald-700">Aktif</span>
            <span class="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <IconCircleCheck :size="20" :stroke="'2'" />
            </span>
          </div>
          <p class="text-3xl font-bold text-emerald-700 mt-3 tabular-nums">{{ stats.active }}</p>
          <p class="text-xs text-slate-500 mt-1">Dapat login ke sistem</p>
        </button>

        <button
          type="button"
          class="bg-white rounded-xl border border-slate-200 shadow-sm p-5 text-left ring-2 ring-transparent hover:ring-rose-500/20 transition-all"
          :class="statusFilter === 'inactive' ? 'ring-rose-500/40' : ''"
          @click="statusFilter = 'inactive'"
        >
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold uppercase tracking-wide text-rose-700">Non Aktif</span>
            <span class="w-9 h-9 rounded-lg bg-rose-50 flex items-center justify-center text-rose-600">
              <IconCircleX :size="20" :stroke="'2'" />
            </span>
          </div>
          <p class="text-3xl font-bold text-rose-700 mt-3 tabular-nums">{{ stats.inactive }}</p>
          <p class="text-xs text-slate-500 mt-1">Login dinonaktifkan</p>
        </button>
      </div>

      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-4 py-3 border-b border-slate-100 flex justify-end bg-slate-50/50">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari nama, username, unit..."
            class="w-full sm:w-72 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1F4F85] bg-white"
          />
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-slate-100 bg-slate-50">
                <th class="px-4 py-2.5 font-semibold w-12">No</th>
                <th class="px-4 py-2.5 font-semibold">Nama</th>
                <th class="px-4 py-2.5 font-semibold">Username</th>
                <th class="px-4 py-2.5 font-semibold">Unit Kerja</th>
                <th class="px-4 py-2.5 font-semibold w-28">Status</th>
                <th class="px-4 py-2.5 font-semibold w-20" />
              </tr>
            </thead>
            <tbody>
              <tr v-if="!filteredUsers.length">
                <td colspan="6" class="px-4 py-10 text-center text-slate-500">Tidak ada data sesuai filter.</td>
              </tr>
              <tr
                v-for="(user, index) in filteredUsers"
                :key="user.id"
                class="border-b border-slate-50 hover:bg-blue-50/40 cursor-pointer transition-colors group"
                @click="goToUser(user.id)"
              >
                <td class="px-4 py-2.5 text-slate-500 tabular-nums">{{ index + 1 }}</td>
                <td class="px-4 py-2.5 font-medium text-slate-800">{{ user.nama }}</td>
                <td class="px-4 py-2.5 text-slate-600 text-sm">{{ user.username }}</td>
                <td class="px-4 py-2.5 text-slate-600 max-w-[14rem] truncate" :title="user.unit_kerja">{{ user.unit_kerja }}</td>
                <td class="px-4 py-2.5">
                  <span
                    class="text-xs font-medium"
                    :class="user.is_active ? 'text-emerald-700' : 'text-slate-500'"
                  >
                    {{ user.is_active ? '● Aktif' : '○ Non aktif' }}
                  </span>
                </td>
                <td class="px-4 py-2.5 text-right">
                  <span class="text-xs font-medium text-[#1F4F85] group-hover:underline">Kelola</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="px-4 py-2.5 border-t border-slate-100 text-xs text-slate-500 bg-slate-50/50">
          Menampilkan {{ filteredUsers.length }} dari {{ stats.total }} akun
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import {
  IconUsers,
  IconUserPlus,
  IconCircleCheck,
  IconCircleX,
} from '@tabler/icons-vue';

interface UserApiRow {
  id: number;
  username: string | null;
  alias: string | null;
  unit_kerja: string | null;
  role: string | null;
  is_active?: boolean;
}

type StatusFilter = 'all' | 'active' | 'inactive';

const route = useRoute();
const slug = computed(() => String(route.params.slug || 'user_admin').toLowerCase());

const { data, pending, error } = useFetch<UserApiRow[]>('/api/users', { default: () => [] });

const statusFilter = ref<StatusFilter>('all');
const searchQuery = ref('');

const loadError = computed(() => {
  if (!error.value) return '';
  return error.value instanceof Error ? error.value.message : 'Gagal memuat data user.';
});

const normalizedUsers = computed(() => {
  const list = Array.isArray(data.value) ? data.value : [];
  return list.map((u) => ({
    id: u.id,
    nama: (u.alias || u.username || '-').trim(),
    username: u.username || '-',
    unit_kerja: u.unit_kerja || '-',
    role: (u.role || '-').replace(/_/g, ' '),
    is_active: u.is_active !== false,
  }));
});

const stats = computed(() => {
  const all = normalizedUsers.value;
  const active = all.filter((u) => u.is_active).length;
  return {
    total: all.length,
    active,
    inactive: all.length - active,
  };
});

const filteredUsers = computed(() => {
  let rows = normalizedUsers.value;
  if (statusFilter.value === 'active') rows = rows.filter((u) => u.is_active);
  if (statusFilter.value === 'inactive') rows = rows.filter((u) => !u.is_active);

  const q = searchQuery.value.trim().toLowerCase();
  if (!q) {
    return [...rows].sort((a, b) => a.nama.localeCompare(b.nama, 'id', { sensitivity: 'base' }));
  }
  return rows
    .filter(
      (u) =>
        u.nama.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.unit_kerja.toLowerCase().includes(q),
    )
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id', { sensitivity: 'base' }));
});

const masterUserHref = computed(() => `/${slug.value}/master-user`);

function goToUser(id: number) {
  navigateTo(`${masterUserHref.value}?userId=${id}`);
}
</script>
