<template>
  <div class="ev-shell">
    <AppSidebar :active="activeView" @navigate="activeView = $event" />
    <div class="ev-main">
      <AppTopbar :title="pageTitle" subtitle="Không gian giáo viên · EDUVERSE AI" />
      <main class="ev-content">
        <HomeView v-if="activeView === 'home'" @navigate="activeView = $event" />
        <LessonPlanView v-else-if="activeView === 'lesson'" />
        <div v-else class="ev-card">
          <h2>{{ pageTitle }}</h2>
          <StatusBox status="info" message="Tính năng đang được phát triển. Hãy tiếp tục với Soạn giáo án." visible />
        </div>
      </main>
    </div>
    <Toast />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import AppSidebar from './components/layout/AppSidebar.vue';
import AppTopbar from './components/layout/AppTopbar.vue';
import HomeView from './views/HomeView.vue';
import LessonPlanView from './views/LessonPlanView.vue';
import StatusBox from './components/ui/StatusBox.vue';

const activeView = ref('home');
const titles = { home: 'Tổng quan', catalog: 'Tra cứu học liệu', curriculum: 'Bản đồ chương trình', lesson: 'Soạn giáo án', practice: 'Tạo bài tập', exam: 'Tạo đề kiểm tra', saved: 'Nguồn đã lưu' };
const pageTitle = computed(() => titles[activeView.value] || 'EDUVERSE AI');
</script>
