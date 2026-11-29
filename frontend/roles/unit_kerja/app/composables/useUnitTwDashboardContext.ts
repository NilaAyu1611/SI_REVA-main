import { computed, inject, onMounted, provide, ref, watch, type ComputedRef, type InjectionKey, type Ref } from 'vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { resolveUnitKinerjaScope } from '@/utils/unitKinerjaScope'
import { listLevelLaporan, type KinerjaIntegrationLevel } from '@/utils/kinerjaIntegrationStore'
import { hydrateLevelLaporanFromServer, invalidateLevelLaporanHydrateCache } from '@/utils/levelLaporanApi'
import { loadPemantauanTwCalendar } from '@/utils/pemantauanTwCalendarStore'
import { loadPemantauanTwAccess, type PemantauanTwAccessState } from '@/utils/pemantauanTwAccessStore'
import { useKinerjaIntegrationSync } from '@/composables/useKinerjaIntegrationSync'
import { buildUnitTwDashboardCards, type UnitTwDashboardCard } from '@/utils/unitDashboardTwCards'
import {
  loadUnitDashboardPemantauanSlots,
  type UnitDashboardPemantauanSlot,
} from '@/utils/unitDashboardPemantauanSlots'

export type UnitTwDashboardContext = {
  loading: Ref<boolean>
  cards: ComputedRef<UnitTwDashboardCard[]>
  focusCard: ComputedRef<UnitTwDashboardCard | null>
  otherCards: ComputedRef<UnitTwDashboardCard[]>
  unitName: ComputedRef<string>
  reloadTwContext: () => Promise<void>
}

export const UNIT_TW_DASHBOARD_KEY: InjectionKey<UnitTwDashboardContext> = Symbol('unit-tw-dashboard')

export function provideUnitTwDashboardContext(
  tahun: Ref<number> | ComputedRef<number>,
  slugBase: Ref<string> | ComputedRef<string>,
): UnitTwDashboardContext {
  const tahunRef = computed(() => tahun.value)
  const slugRef = computed(() => slugBase.value)
  const ctx = createUnitTwDashboardContext(tahunRef, slugRef)
  provide(UNIT_TW_DASHBOARD_KEY, ctx)
  return ctx
}

export function useUnitTwDashboardContext(): UnitTwDashboardContext {
  const ctx = inject(UNIT_TW_DASHBOARD_KEY, null)
  if (ctx) return ctx
  throw new Error('useUnitTwDashboardContext: panggil provideUnitTwDashboardContext di induk (BerandaRow) terlebih dahulu.')
}

function createUnitTwDashboardContext(
  tahunRef: ComputedRef<number>,
  slugRef: ComputedRef<string>,
): UnitTwDashboardContext {
  const { authUser } = useAuthUser()
  const loading = ref(false)
  const accessByLevel = ref(new Map<KinerjaIntegrationLevel, PemantauanTwAccessState>())
  const pemantauanSlots = ref<UnitDashboardPemantauanSlot[]>([])
  let warmed = false
  let reloadInFlight: Promise<void> | null = null

  const unitName = computed(() => String(authUser.value?.unit_kerja ?? '').trim())

  const unitKerjaId = computed(() => {
    const u = authUser.value as Record<string, unknown> | null | undefined
    if (u?.unit_kerja_id != null && Number.isFinite(Number(u.unit_kerja_id))) {
      return Number(u.unit_kerja_id)
    }
    const role = (authUser.value as { roles?: { unit_kerja_id?: number }[] } | null)?.roles?.[0]
    if (role?.unit_kerja_id != null) return Number(role.unit_kerja_id)
    return null
  })

  const pemantauanLevels = computed((): KinerjaIntegrationLevel[] => {
    const scope = resolveUnitKinerjaScope(authUser.value)
    const keys = scope.pemantauanKeys
    const out: KinerjaIntegrationLevel[] = []
    if (keys.includes('strategis')) out.push('strategis')
    if (keys.includes('program')) out.push('program')
    if (keys.includes('kegiatan')) out.push('kegiatan')
    return out.length ? out : ['kegiatan']
  })

  const primaryPemantauanLevel = computed((): KinerjaIntegrationLevel => {
    const levels = pemantauanLevels.value
    if (levels.includes('kegiatan')) return 'kegiatan'
    if (levels.includes('program')) return 'program'
    if (levels.includes('strategis')) return 'strategis'
    return 'kegiatan'
  })

  const cards = computed(() =>
    buildUnitTwDashboardCards({
      tahun: tahunRef.value,
      unitName: unitName.value,
      unitKerjaId: unitKerjaId.value,
      pemantauanLevels: pemantauanLevels.value,
      accessByLevel: accessByLevel.value,
      laporan: listLevelLaporan(),
      slugBase: slugRef.value,
      pemantauanSlots: pemantauanSlots.value,
    }),
  )

  const focusCard = computed(() => cards.value.find((c) => c.isFocusRealtime) ?? null)
  const otherCards = computed(() => cards.value.filter((c) => !c.isFocusRealtime))

  async function reloadTwContext() {
    if (import.meta.server) return
    if (reloadInFlight) {
      await reloadInFlight
      return
    }
    if (!warmed) loading.value = true

    reloadInFlight = (async () => {
      try {
        const levels = pemantauanLevels.value
        const tahun = tahunRef.value
        const uid = unitKerjaId.value

        const [, ...levelPairs] = await Promise.all([
          loadPemantauanTwCalendar(tahun),
          ...levels.map(async (level) => {
            const [access] = await Promise.all([
              loadPemantauanTwAccess(level, tahun),
              hydrateLevelLaporanFromServer({ tahun, level, unitKerjaId: uid }),
            ])
            return [level, access] as const
          }),
        ])

        const map = new Map<KinerjaIntegrationLevel, PemantauanTwAccessState>()
        for (const pair of levelPairs) {
          const [level, access] = pair as readonly [KinerjaIntegrationLevel, PemantauanTwAccessState]
          map.set(level, access)
        }
        accessByLevel.value = map

        pemantauanSlots.value = await loadUnitDashboardPemantauanSlots({
          primaryLevel: primaryPemantauanLevel.value,
          tahun,
          unitName: unitName.value,
          unitKerjaId: uid,
        })
      } finally {
        warmed = true
        loading.value = false
        reloadInFlight = null
      }
    })()

    await reloadInFlight
  }

  useKinerjaIntegrationSync(() => {
    invalidateLevelLaporanHydrateCache({
      tahun: tahunRef.value,
      unitKerjaId: unitKerjaId.value,
    })
    void reloadTwContext()
  })

  onMounted(() => {
    void reloadTwContext()
  })

  watch(tahunRef, () => {
    void reloadTwContext()
  })

  return {
    loading,
    cards,
    focusCard,
    otherCards,
    unitName,
    reloadTwContext,
  }
}

export function twRowBadgeLabel(card: UnitTwDashboardCard): string {
  if (card.tone === 'success') return 'Selesai'
  if (card.panelState === 'closed') return 'Ditutup'
  if (card.panelState === 'waiting') return 'Belum buka'
  return 'Laporan'
}

export function twRowBadgeClass(card: UnitTwDashboardCard): string {
  if (card.tone === 'success') return 'uk-tw-ringkas__badge--ok'
  if (card.tone === 'warn') return 'uk-tw-ringkas__badge--warn'
  if (card.tone === 'live') return 'uk-tw-ringkas__badge--live'
  return 'uk-tw-ringkas__badge--muted'
}