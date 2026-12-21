<template>
  <section
    class="cascade-home"
    aria-labelledby="cascade-home-title"
  >
    <div class="cascade-home__inner">
      <header class="cascade-home__header">
        <p class="cascade-home__kicker">{{ t('cascadeHomeKicker') }}</p>
        <h2 id="cascade-home-title" class="cascade-home__title">
          {{ t('cascadeHomeTitle') }}
        </h2>
        <p class="cascade-home__lead">
          {{ t('cascadeHomeLead') }}
        </p>
      </header>

      <ol class="cascade-home__flow" role="list">
        <li
          v-for="(step, index) in steps"
          :key="step.id"
          class="cascade-home__step"
        >
          <div class="cascade-home__step-marker" aria-hidden="true">
            <span class="cascade-home__step-num">{{ index + 1 }}</span>
          </div>
          <div class="cascade-home__step-body">
            <p class="cascade-home__step-code">{{ step.code }}</p>
            <h3 class="cascade-home__step-title">{{ t(step.titleKey) }}</h3>
            <p class="cascade-home__step-desc">{{ t(step.descKey) }}</p>
          </div>
        </li>
      </ol>

      <div class="cascade-home__footer">
        <p class="cascade-home__note">{{ t('cascadeHomeNote') }}</p>
        <NuxtLink to="/#cascading-kinerja" class="cascade-home__cta">
          {{ t('cascadeHomeCta') }}
        </NuxtLink>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useI18n } from '@/composables/useI18n'

const { t } = useI18n()

const steps = [
  {
    id: 'lan',
    code: 'LAN RI',
    titleKey: 'cascadeStepLanTitle',
    descKey: 'cascadeStepLanDesc',
  },
  {
    id: 'ss',
    code: 'SS · IS',
    titleKey: 'cascadeStepSsTitle',
    descKey: 'cascadeStepSsDesc',
  },
  {
    id: 'sp',
    code: 'SP · IP',
    titleKey: 'cascadeStepSpTitle',
    descKey: 'cascadeStepSpDesc',
  },
  {
    id: 'sk',
    code: 'SK · IK',
    titleKey: 'cascadeStepSkTitle',
    descKey: 'cascadeStepSkDesc',
  },
  {
    id: 'pk',
    code: 'PK',
    titleKey: 'cascadeStepPkTitle',
    descKey: 'cascadeStepPkDesc',
  },
] as const
</script>

<style scoped>
.cascade-home {
  border-radius: 1.25rem;
  border: 1px solid #e2e8f0;
  background: linear-gradient(180deg, #f8fafc 0%, #ffffff 48%);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}

.cascade-home__inner {
  padding: 2rem 1.5rem 2.25rem;
}

@media (min-width: 768px) {
  .cascade-home__inner {
    padding: 2.5rem 2.25rem 2.75rem;
  }
}

.cascade-home__header {
  max-width: 42rem;
  margin: 0 auto 2rem;
  text-align: center;
}

.cascade-home__kicker {
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #b8860b;
  margin: 0 0 0.5rem;
}

.cascade-home__title {
  margin: 0;
  font-size: clamp(1.35rem, 2.5vw, 1.75rem);
  font-weight: 800;
  letter-spacing: 0.02em;
  color: #0f2744;
  line-height: 1.25;
}

.cascade-home__lead {
  margin: 0.75rem 0 0;
  font-size: 0.9375rem;
  line-height: 1.65;
  color: #475569;
}

.cascade-home__flow {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0;
}

@media (min-width: 1024px) {
  .cascade-home__flow {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.5rem;
    align-items: stretch;
  }
}

.cascade-home__step {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.65rem;
  padding: 1rem 0 1.25rem;
}

@media (min-width: 1024px) {
  .cascade-home__step {
    padding: 0 0.5rem 0;
    min-height: 11rem;
  }
}

@media (max-width: 1023px) {
  .cascade-home__step:not(:last-child) {
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 1.35rem;
  }
}

.cascade-home__step-marker {
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  border-radius: 9999px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0f3d6e;
  color: #fff;
  font-size: 0.75rem;
  font-weight: 800;
}

.cascade-home__step-body {
  flex: 1;
  min-width: 0;
}

.cascade-home__step-code {
  margin: 0 0 0.25rem;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #64748b;
}

.cascade-home__step-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.35;
}

.cascade-home__step-desc {
  margin: 0.4rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.55;
  color: #64748b;
}

@media (min-width: 1024px) {
  .cascade-home__step:not(:last-child) {
    border-right: 1px solid #e2e8f0;
  }
}

.cascade-home__footer {
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  text-align: center;
}

@media (min-width: 640px) {
  .cascade-home__footer {
    flex-direction: row;
    justify-content: space-between;
    text-align: left;
  }
}

.cascade-home__note {
  margin: 0;
  max-width: 36rem;
  font-size: 0.8125rem;
  line-height: 1.6;
  color: #64748b;
  font-style: italic;
}

.cascade-home__cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.65rem 1.25rem;
  border-radius: 0.75rem;
  background: #0f3d6e;
  color: #fff;
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  text-decoration: none;
  transition: background 0.15s ease;
  white-space: nowrap;
}

.cascade-home__cta:hover {
  background: #0b2f56;
}
</style>