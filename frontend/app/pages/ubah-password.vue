<script setup lang="ts">
import { useAuthUser } from '@/composables/useAuthUser';
import { resolveRoleSlug } from '@/utils/roles';

const { authUser } = useAuthUser();

if (!authUser.value) {
  await navigateTo('/login', { replace: true });
} else {
  const role = resolveRoleSlug(authUser.value);
  await navigateTo(`/${role}/ubah-password`, { replace: true });
}
</script>
