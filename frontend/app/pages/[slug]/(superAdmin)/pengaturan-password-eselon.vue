<script setup lang="ts">
/** Halaman digabung ke Kelola User — redirect agar bookmark lama tetap jalan. */
definePageMeta({ layout: "dashboard" });

const route = useRoute();
await navigateTo(`/${String(route.params.slug || "user_admin")}/master-user`, { replace: true });
</script>
