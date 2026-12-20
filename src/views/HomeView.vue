<template>
  <div>
    <section class="ev-hero">
      <div>
        <span class="ev-pill ev-pill--blue">PHIÊN BẢN 1.0 · SOẠN GIÁO ÁN AI</span>
        <h2>Chào mừng bạn đến với EDUVERSE AI!</h2>
        <p>Chọn một chức năng để bắt đầu: soạn kế hoạch bài dạy, tạo bài tập từ nội dung OCR, tạo đề kiểm tra hoặc quản lý kho nguồn đã lưu.</p>
        <Button label="Soạn giáo án cho lựa chọn này" icon="pi pi-arrow-right" iconPos="right" @click="go('lesson')" />
      </div>
      <div class="ev-hero__robot">🤖</div>
    </section>

    <div class="ev-section-head">
      <h2>Bạn muốn làm gì hôm nay?</h2>
      <span class="ev-muted">Chọn một chức năng</span>
    </div>
    <div class="ev-grid">
      <div v-for="card in actions" :key="card.key" class="ev-card ev-action-card" @click="go(card.key)">
        <div class="ev-action-icon" :class="`tint-${card.tint}`">{{ card.icon }}</div>
        <h3>{{ card.title }}</h3>
        <p>{{ card.desc }}</p>
      </div>
    </div>

    <StatusBox status="info" message="EDUVERSE hỗ trợ soạn giáo án theo template, tạo bài tập bám sát nội dung OCR từ sách, tạo đề kiểm tra và quản lý kho OCR đã lưu." visible />
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router';
import StatusBox from '../components/ui/StatusBox.vue';

const router = useRouter();
const go = (key) => router.push(key === 'home' ? '/' : `/${key}`);

const actions = [
  { key: 'lesson', title: 'Soạn giáo án', desc: 'Soạn kế hoạch bài dạy theo template 2345/5512, bám sát nội dung OCR.', icon: '📖', tint: 'purple' },
  { key: 'practice', title: 'Tạo bài tập', desc: 'Tạo phiếu bài tập theo môn học từ nội dung sách đã quét.', icon: '✏️', tint: 'orange' },
  { key: 'exam', title: 'Tạo đề kiểm tra', desc: 'Chuẩn bị đề kiểm tra theo phạm vi và yêu cầu của bài học.', icon: '📝', tint: 'teal' },
  { key: 'saved', title: 'Nguồn đã lưu', desc: 'Tìm kiếm, xem, sửa và rescan nội dung trong kho OCR.', icon: '🔖', tint: 'pink' }
];
</script>
