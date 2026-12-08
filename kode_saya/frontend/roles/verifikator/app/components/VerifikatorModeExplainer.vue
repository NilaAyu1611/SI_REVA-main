
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { SIDEBAR_MENU_ROUTES } from '@/constants/sidebarMenuRoutes'

defineProps<{
  mode: 'ss' | 'preview' | 'laporan'
  hint?: string
}>()

const route = useRoute()
const ssLink = computed(
  () => `/${route.params.slug}${SIDEBAR_MENU_ROUTES.verifikatorVerifikasiUsulanStrategis}`,
)
</script>

<style scoped>
.vme {
  padding: 0.75rem 1rem;
  border-radius: 0.625rem;
  font-size: 0.8125rem;
  line-height: 1.45;
}
.vme--ss {
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: #1e3a5f;
}
.vme--preview {
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #475569;
}
.vme--laporan {
  border: 1px solid #99f6e4;
  background: #ecfdf5;
  color: #134e4a;
}
.vme-title {
  margin: 0;
  font-weight: 700;
  font-size: 0.8125rem;
}
.vme-list {
  margin: 0.4rem 0 0;
  padding-left: 1.15rem;
}
.vme-list li {
  margin-top: 0.25rem;
}
.vme-hint {
  list-style: none;
  margin-left: -1.15rem;
  margin-top: 0.35rem;
  font-size: 0.75rem;
  color: #64748b;
}
.vme-link {
  font-weight: 700;
  color: #2663a3;
  text-decoration: underline;
}
</style>
