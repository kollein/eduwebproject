<template>
  <div class="ev-shell">
    <AppSidebar :active="activeView" @navigate="navigateTo($event)" />
    <div class="ev-main">
      <AppTopbar :title="pageTitle" subtitle="Không gian giáo viên · EDUVERSE AI" />
      <main class="ev-content">
        <router-view />
      </main>
    </div>
    <Toast />
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppSidebar from './components/layout/AppSidebar.vue';
import AppTopbar from './components/layout/AppTopbar.vue';

const route = useRoute();
const router = useRouter();

const activeView = computed(() => route.path.split('/')[1] || 'home');
const pageTitle = computed(() => route.meta.title || 'EDUVERSE AI');
const navigateTo = (key) => router.push(key === 'home' ? '/' : `/${key}`);
</script>
