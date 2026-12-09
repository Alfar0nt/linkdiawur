<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-unused-vars */
const user = useSupabaseUser()
const supabase = useSupabaseClient()
const signingIn = ref(false)
const authError = ref('')
const userEmail = computed(() => user.value?.email ?? '')

const authenticate = async () => {
  authError.value = ''
  signingIn.value = true
  const redirectTo = ['diawur.biz.id', 'www.diawur.biz.id'].includes(window.location.hostname)
    ? 'https://diawur.biz.id/dashboard'
    : `${window.location.origin}/dashboard`
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'github', options: { redirectTo } })
  signingIn.value = false
  if (error) {
    authError.value = error.message
  }
}

const logout = async () => {
  const { error } = await supabase.auth.signOut()
  if (error) {
    authError.value = error.message
  }
}
</script>

<template lang="pug">
div.min-h-screen.bg-zinc-950.text-zinc-100
  header.border-b.border-zinc-800.px-4.py-3
    div.mx-auto.flex.max-w-5xl.flex-wrap.items-center.justify-between.gap-3
      NuxtLink(to="/dashboard" class="text-lg font-semibold text-emerald-300") Diawur Link
      div(v-if="user" class="flex flex-wrap items-center gap-3")
        span.text-sm.text-zinc-300 {{ userEmail }}
        AppButton(type="button" variant="ghost" size="sm" @click="logout") Log out
  AppToast
  main(v-if="user")
    ShortlinkList
  div(v-if="!user" class="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center gap-4 px-4 text-center")
    h1.text-2xl.font-semibold Manage your shortlinks
    p.text-zinc-400 Sign in with GitHub to continue.
    p(v-if="authError" role="alert" class="text-red-300") {{ authError }}
    AppButton(type="button" :loading="signingIn" @click="authenticate") Authenticate with GitHub
</template>

<style lang="scss">
@import "~/assets/dashboard.scss";
</style>
