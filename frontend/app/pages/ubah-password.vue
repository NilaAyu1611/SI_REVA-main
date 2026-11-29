<script setup lang="ts">
import { useAuthUser } from '@/composables/useAuthUser';
import { resolveRoleSlug } from '@/utils/roles';
import { navigateToPublicLogin } from '@/utils/authPublicLogin';

const { authUser } = useAuthUser();

if (!authUser.value) {
  await navigateToPublicLogin();
} else {
  const role = resolveRoleSlug(authUser.value);
  await navigateTo(`/${role}/ubah-password`, { replace: true });
}
</script>
