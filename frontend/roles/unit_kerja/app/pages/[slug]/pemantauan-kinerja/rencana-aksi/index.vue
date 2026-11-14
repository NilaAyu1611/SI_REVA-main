<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

const route = useRoute()
const slug = String(route.params.slug ?? '')

await navigateTo(`/${slug}/pemantauan-kinerja/sasaran-kegiatan`, { replace: true })
</script>