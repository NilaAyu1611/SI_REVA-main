<template>
  <aside class="int-notice" role="note">
    <p class="int-notice__title">Mode integrasi uji (browser)</p>
    <p class="int-notice__text">
      Usulan Target PK kegiatan disimpan ke <strong>database</strong> (tabel
      <code>pk_usulan_indikator_kegiatan</code>) bila backend &amp; migrasi aktif.
      Cache lokal dipakai sebagai cadangan.
      Buka role Verifikator di tab/jendela lain dengan akun yang sama atau berbeda.
    </p>
  </aside>
</template>

<style scoped>
.int-notice {
  border: 1px dashed var(--sv-brand-200, #9ec4e8);
  background: #f8fbff;
  border-radius: 0.75rem;
  padding: 0.75rem 1rem;
  font-size: 0.8125rem;
  color: #334155;
}
.int-notice__title {
  font-weight: 800;
  font-size: 0.6875rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--sv-brand-800, #1d5691);
  margin-bottom: 0.35rem;
}
.int-notice__text {
  line-height: 1.45;
  margin: 0;
}
</style>
