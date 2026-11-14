\po <template>
  <aside class="plan-legend" role="note" aria-label="Keterangan kolom perencanaan">
    <p class="plan-legend-title">Alur data perencanaan</p>
    <ul class="plan-legend-list">
      <li>
        <strong>Baseline</strong> — capaian acuan sebelum usulan Target PK (bukan hasil mengisi target).
        Harus tersedia sebagai referensi unit.
      </li>
      <li>
        <strong>Target Renstra</strong> — referensi master untuk tahun {{ tahun }} (informasi, bukan status persetujuan).
      </li>
      <li>
        <strong>Target PK</strong> — usulan unit; setelah disetujui super admin nilai masuk database PK.
      </li>
      <li>
        <strong>Status</strong> — hanya proses usulan PK: belum diusulkan → diusulkan → disetujui / ditolak.
      </li>
      <li>
        Capaian <strong>tahun berjalan</strong> dicatat di
        <NuxtLink :to="pemantauanLink" class="plan-legend-link">Pemantauan Sasaran Strategis</NuxtLink>,
        bukan di halaman ini.
      </li>
    </ul>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const props = defineProps<{ tahun: string }>()
const route = useRoute()

const pemantauanLink = computed(
  () => `/${String(route.params.slug ?? '')}/pemantauan-kinerja/sasaran-strategis`,
)
</script>

<style scoped>
.plan-legend {
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  font-size: 0.75rem;
  line-height: 1.55;
  color: #475569;
}

.plan-legend-title {
  margin: 0 0 0.35rem;
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #64748b;
}

.plan-legend-list {
  margin: 0;
  padding-left: 1.1rem;
}

.plan-legend-list li + li {
  margin-top: 0.35rem;
}

.plan-legend-link {
  color: var(--sv-brand-700, #2663a3);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 2px;
}
</style>
