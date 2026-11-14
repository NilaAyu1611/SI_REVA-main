<script setup lang="ts">
const route = useRoute();
await navigateTo(`/${route.params.slug}/ubah-password`, { replace: true });
</script>
