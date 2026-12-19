import { createRouter, createWebHistory } from 'vue-router';
import HomeView from '../views/HomeView.vue';
import LessonPlanView from '../views/LessonPlanView.vue';
import OcrCacheView from '../views/OcrCacheView.vue';

const titles = {
  home: 'Tổng quan',
  catalog: 'Tra cứu học liệu',
  curriculum: 'Bản đồ chương trình',
  lesson: 'Soạn giáo án',
  practice: 'Tạo bài tập',
  exam: 'Tạo đề kiểm tra',
  saved: 'Nguồn đã lưu'
};

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: titles.home } },
    {
      path: '/lesson',
      name: 'lesson',
      component: LessonPlanView,
      meta: { title: titles.lesson }
    },
    {
      path: '/lesson/saved',
      name: 'lesson-saved',
      component: LessonPlanView,
      meta: { title: titles.lesson, subView: 'list' }
    },
    {
      path: '/lesson/:id/edit',
      name: 'lesson-edit',
      component: LessonPlanView,
      meta: { title: titles.lesson, subView: 'edit' }
    },
    { path: '/catalog', name: 'catalog', component: HomeView, meta: { title: titles.catalog } },
    { path: '/curriculum', name: 'curriculum', component: HomeView, meta: { title: titles.curriculum } },
    { path: '/practice', name: 'practice', component: HomeView, meta: { title: titles.practice } },
    { path: '/exam', name: 'exam', component: HomeView, meta: { title: titles.exam } },
    { path: '/saved', name: 'saved', component: OcrCacheView, meta: { title: titles.saved } },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
});

export default router;
