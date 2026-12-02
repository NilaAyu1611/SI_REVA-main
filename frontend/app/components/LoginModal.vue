<template>
  <Teleport v-if="redirecting" to="body">
    <div
      class="fixed inset-0 z-[120] flex flex-col items-center justify-center gap-3 bg-white text-slate-800"
      role="status"
      aria-live="polite"
    >
      <div
        class="h-10 w-10 animate-spin rounded-full border-4 border-[#1F4F85]/20 border-t-[#1F4F85]"
        aria-hidden="true"
      />
      <p class="text-sm font-medium">Masuk ke aplikasi…</p>
    </div>
  </Teleport>

  <Teleport to="body">
    <Transition name="modal" mode="out-in">
      <div
        v-if="modelValue"
        class="fixed inset-0 z-[100] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-modal-title"
      >
        <div
          class="login-modal-backdrop absolute inset-0 bg-slate-950/45 backdrop-blur-sm"
          aria-hidden="true"
          @click="closeModal"
        />

        <div
          class="relative bg-white rounded-2xl shadow-xl w-full max-w-xl max-h-[92vh] overflow-y-auto z-10"
        >
          <button
            class="absolute top-4 right-4 text-slate-500 hover:text-slate-700 z-20 transition-colors"
            type="button"
            @click="closeModal"
            aria-label="Tutup"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="w-5 h-5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fill-rule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clip-rule="evenodd"
              />
            </svg>
          </button>

          <div class="p-3 sm:p-4 md:p-6">
            <div
              class="grid grid-cols-1 md:grid-cols-[0.9fr_1.1fr] gap-4 md:gap-6 items-center"
            >
              <div
                class="bg-slate-50 rounded-xl p-4 md:p-5 flex flex-col items-center text-center gap-3"
              >
                <img
                  :src="illustrasiImage"
                  class="max-w-45 sm:max-w-55 md:max-w-65 w-full"
                  alt="Login illustration"
                />
                <p class="text-xs text-slate-500">
                  Sistem Informasi Rencana dan Evaluasi Kinerja
                </p>
              </div>

              <div class="space-y-3 md:space-y-4">
                <div class="space-y-1.5">
                  <h1 id="login-modal-title" class="text-xl font-bold text-slate-900">Login</h1>
                  <p class="text-sm text-slate-600">
                    Disini kamu bisa login ke akun kamu
                  </p>
                </div>

                <form
                  @submit.prevent="handleLogin"
                  class="space-y-3 md:space-y-4"
                >
                  <div class="flex flex-col gap-2 md:gap-4 w-full">
                    <div class="flex flex-col gap-1.5">
                      <label
                        class="text-sm font-semibold text-slate-800"
                        for="login-username"
                        >Email / Username</label
                      >
                      <input
                        id="login-username"
                        v-model="usernameOrEmail"
                        type="text"
                        placeholder="Enter text..."
                        :class="[
                          'transition-all duration-200 w-full py-2 px-3 rounded-lg border focus:outline-none',
                          errors.usernameOrEmail
                            ? 'border-red-400 focus:border-red-500'
                            : 'border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100',
                        ]"
                      />
                      <span
                        v-if="errors.usernameOrEmail"
                        class="text-xs text-red-500"
                        >{{ errors.usernameOrEmail }}</span
                      >
                    </div>

                    <div class="flex flex-col gap-2 w-full">
                      <div class="flex flex-col gap-1.5">
                        <label
                          class="text-sm font-semibold text-slate-800"
                          for="login-password"
                          >Password</label
                        >
                        <input
                          id="login-password"
                          v-model="password"
                          type="password"
                          placeholder="Enter text..."
                          :class="[
                            'transition-all duration-200 w-full py-2 px-3 rounded-lg border focus:outline-none',
                            errors.password
                              ? 'border-red-400 focus:border-red-500'
                              : 'border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100',
                          ]"
                        />
                        <span
                          v-if="errors.password"
                          class="text-xs text-red-500"
                          >{{ errors.password }}</span
                        >
                      </div>

                      <Button
                        hierarchy="link"
                        class="self-start text-xs text-blue-600 hover:text-blue-700"
                        >Forgot Password</Button
                      >
                      <span class="text-xs text-slate-500"
                        >Jika Anda lupa kata sandi, silakan hubungi admin
                        sireva.</span
                      >
                    </div>
                  </div>

                  <UiAlert
                    v-if="serverError"
                    variant="critical"
                    :title="serverError"
                    class="text-left"
                  />

                  <div class="flex flex-col gap-2.5 md:gap-4 w-full pt-1">
                    <Button
                      hierarchy="primary"
                      type="submit"
                      :loading="loading"
                      :disabled="!formValid || loading"
                      class="w-full bg-[#1F4F85]! border-[#1F4F85]! text-white! hover:bg-[#183d68]!"
                    >
                      Masuk
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount } from "vue";
import { Button } from "@idds/vue";
import UiAlert from "@/components/UI/UiAlert.vue";
import { completeLoginSession } from "@/utils/authPostLogin";

function loginErrorMessage(error: unknown): string {
  if (error && typeof error === "object") {
    const fetchError = error as {
      data?: { message?: string; statusMessage?: string };
      statusMessage?: string;
      message?: string;
    };
    const api =
      fetchError.data?.message ||
      fetchError.data?.statusMessage ||
      fetchError.statusMessage;
    if (api) return api;
    if (fetchError.message) return fetchError.message;
  }
  const msg = String(
    (error as { message?: string })?.message ?? "",
  ).toLowerCase();
  if (msg.includes("timeout") || msg.includes("aborted")) {
    return "Backend tidak merespons (timeout). Jalankan npm run backend dan pastikan database online.";
  }
  if (msg.includes("fetch") || msg.includes("network")) {
    return "Tidak dapat menghubungi server. Pastikan backend berjalan di port 8081.";
  }
  return "Login gagal. Coba lagi.";
}

const illustrasiImage = "/LANRI-ORG.png";

const props = defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{ "update:modelValue": [value: boolean] }>();

const usernameOrEmail = ref("");
const password = ref("");
const loading = ref(false);
const redirecting = ref(false);
const serverError = ref("");

const showErrors = ref(false);

const usernameRegex = /^[a-zA-Z0-9_.-]{2,}$/;

const errors = computed(() => {
  if (!showErrors.value) {
    return { usernameOrEmail: "", password: "" };
  }
  let usernameOrEmailError = "";
  const user = usernameOrEmail.value.trim();
  if (!user) {
    usernameOrEmailError = "Username wajib diisi";
  } else if (!usernameRegex.test(user)) {
    usernameOrEmailError =
      "Username minimal 2 karakter, hanya huruf, angka, titik, underscore, atau strip";
  }
  const passwordError = !password.value ? "Password wajib diisi" : "";
  return { usernameOrEmail: usernameOrEmailError, password: passwordError };
});

const formValid = computed(() => {
  const user = usernameOrEmail.value.trim();
  return (
    !!user &&
    !!password.value &&
    usernameRegex.test(user)
  );
});

const resetForm = () => {
  usernameOrEmail.value = "";
  password.value = "";
  serverError.value = "";
  showErrors.value = false;
};

let savedScrollY = 0;

function setBodyModalLock(locked: boolean) {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  const body = document.body;
  if (locked) {
    savedScrollY = window.scrollY;
    const scrollbarGap = Math.max(0, window.innerWidth - html.clientWidth);
    body.style.paddingRight = scrollbarGap ? `${scrollbarGap}px` : "";
    body.style.position = "fixed";
    body.style.top = `-${savedScrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    html.classList.add("login-scroll-lock");
    body.classList.add("login-scroll-lock");
  } else {
    html.classList.remove("login-scroll-lock");
    body.classList.remove("login-scroll-lock");
    body.style.position = "";
    body.style.top = "";
    body.style.left = "";
    body.style.right = "";
    body.style.width = "";
    body.style.paddingRight = "";
    window.scrollTo(0, savedScrollY);
  }
  window.dispatchEvent(
    new CustomEvent("sireva-login-modal", { detail: { open: locked } }),
  );
}

function closeModal() {
  emit("update:modelValue", false);
}

watch(
  () => props.modelValue,
  (open) => {
    setBodyModalLock(open);
    if (!open) {
      resetForm();
      redirecting.value = false;
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  setBodyModalLock(false);
});

const handleLogin = async () => {
  showErrors.value = true;
  if (!formValid.value || loading.value || redirecting.value) return;
  loading.value = true;
  serverError.value = "";

  try {
    const data = await $fetch<any>("/api/auth/login", {
      method: "POST",
      timeout: 25_000,
      credentials: "include",
      headers: { "X-Requested-With": "XMLHttpRequest" },
      body: {
        usernameOrEmail: usernameOrEmail.value.trim(),
        password: password.value,
      },
    });
    if (data.success && data.user?.id) {
      redirecting.value = true;
      emit("update:modelValue", false);
      resetForm();
      await completeLoginSession(data.user);
      return;
    }
    if (data.success) {
      serverError.value = "Data user kosong";
    } else {
      serverError.value = data.message || "Login gagal";
    }
  } catch (error: unknown) {
    console.error("Login error:", error);
    serverError.value = loginErrorMessage(error);
  } finally {
    if (!redirecting.value) loading.value = false;
  }
};
</script>

<style>
html.login-scroll-lock,
body.login-scroll-lock {
  overflow: hidden;
}
</style>

<style scoped>
.login-modal-backdrop {
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
.modal-enter-active .relative,
.modal-leave-active .relative {
  transition: transform 0.2s ease;
}
.modal-enter-from .relative,
.modal-leave-to .relative {
  transform: scale(0.95);
}

input:-webkit-autofill,
input:-webkit-autofill:hover,
input:-webkit-autofill:focus {
  -webkit-box-shadow: 0 0 0 1000px #fff inset;
  box-shadow: 0 0 0 1000px #fff inset;
  -webkit-text-fill-color: #0f172a;
}
</style>
