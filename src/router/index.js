import { createRouter, createWebHistory } from 'vue-router';
import HomeView from '../views/HomeView.vue';
import LessonPlanView from '../views/LessonPlanView.vue';
import OcrCacheView from '../views/OcrCacheView.vue';
import PracticeView from '../views/PracticeView.vue';

const titles = {
  home: 'Trang chủ',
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
    { path: '/practice', name: 'practice', component: PracticeView, meta: { title: titles.practice } },
    { path: '/practice/saved', name: 'practice-saved', component: PracticeView, meta: { title: titles.practice } },
    { path: '/practice/:id/edit', name: 'practice-edit', component: PracticeView, meta: { title: titles.practice } },
    { path: '/exam', name: 'exam', component: HomeView, meta: { title: titles.exam } },
    { path: '/saved', name: 'saved', component: OcrCacheView, meta: { title: titles.saved } },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
});

export default router;
