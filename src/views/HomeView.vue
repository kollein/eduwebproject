<template>
  <div>
    <section class="ev-hero">
      <div>
        <span class="ev-pill ev-pill--blue">PHIÊN BẢN 1.0 · SOẠN GIÁO ÁN AI</span>
        <h2>Chào mừng bạn đến với EDUVERSE AI!</h2>
        <p>Chọn lớp và môn học ở thanh phía trên. EDUVERSE sẽ đọc nội dung sách giáo khoa từ nguồn công khai và soạn khung giáo án theo yêu cầu cần đạt mà bạn nhập.</p>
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

    <StatusBox status="info" message="Hiện tại đang tập trung phát triển chức năng Soạn giáo án. Các chức năng còn lại sẽ được bổ sung trong phiên bản kế tiếp." visible />
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router';
import StatusBox from '../components/ui/StatusBox.vue';

const router = useRouter();
const go = (key) => router.push(key === 'home' ? '/' : `/${key}`);

const actions = [
  { key: 'catalog', title: 'Tra cứu học liệu', desc: 'Tạo liên kết tìm sách và bài học theo lớp, môn.', icon: '🔎', tint: 'sky' },
  { key: 'curriculum', title: 'Bản đồ chương trình', desc: 'Xem môn học, mạch nội dung và yêu cầu cần đạt.', icon: '🗺️', tint: 'blue' },
  { key: 'lesson', title: 'Soạn giáo án', desc: 'Đọc SGK từ nguồn công khai và lập khung bài dạy.', icon: '📖', tint: 'purple' },
  { key: 'practice', title: 'Tạo bài tập', desc: 'Thiết kế theo mạch kiến thức và đặc trưng môn học.', icon: '✏️', tint: 'orange' },
  { key: 'exam', title: 'Tạo đề kiểm tra', desc: 'Chọn căn cứ, phạm vi, ma trận và hướng dẫn chấm.', icon: '📝', tint: 'teal' },
  { key: 'saved', title: 'Nguồn đã lưu', desc: 'Quản lý đường dẫn nguồn đã đánh dấu.', icon: '🔖', tint: 'pink' }
];
</script>
