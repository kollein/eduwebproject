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

    <div v-if="recentItems.length" class="ev-recent-section">
      <div class="ev-section-head">
        <h2>Thao tác gần đây</h2>
        <span class="ev-muted">Mở nhanh để tiếp tục chỉnh sửa</span>
      </div>
      <div class="ev-recent-list">
        <button v-for="item in recentItems" :key="item.type + item.id" class="ev-card ev-recent-item" @click="openRecent(item)">
          <span class="ev-recent-item__icon" :class="`tint-${item.tint}`">{{ item.icon }}</span>
          <span class="ev-recent-item__body"><strong>{{ item.title }}</strong><small>{{ item.subtitle }} · {{ formatDate(item.date) }}</small></span>
          <i class="pi pi-arrow-right ev-recent-item__arrow"></i>
        </button>
      </div>
    </div>

    <StatusBox status="info" message="EDUVERSE hỗ trợ soạn giáo án theo template, tạo bài tập bám sát nội dung OCR từ sách, tạo đề kiểm tra và quản lý kho OCR đã lưu." visible />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import StatusBox from '../components/ui/StatusBox.vue';

const router = useRouter();
const go = (key) => router.push(key === 'home' ? '/' : `/${key}`);
const recentItems = ref([]);

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(String(value).replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
};

const openRecent = (item) => {
  if (item.type === 'lesson') router.push(`/lesson/${item.id}/edit`);
  else if (item.type === 'practice') router.push(`/practice/${item.id}/edit`);
  else router.push('/saved');
};

const loadRecent = async () => {
  const [plansRes, practicesRes, ocrRes] = await Promise.all([
    fetch('/api/lesson-plans'), fetch('/api/practice-sets'), fetch('/api/ocr-cache')
  ]);
  const plans = await plansRes.json().catch(() => []);
  const practices = await practicesRes.json().catch(() => []);
  const ocr = await ocrRes.json().catch(() => []);
  recentItems.value = [
    ...(Array.isArray(plans) ? plans.slice(0, 5).map((p) => ({ type: 'lesson', id: p.id, title: p.lesson_name, subtitle: `${p.grade} · Giáo án`, date: p.created_at, icon: '📖', tint: 'purple' })) : []),
    ...(Array.isArray(practices) ? practices.slice(0, 5).map((p) => ({ type: 'practice', id: p.id, title: p.lesson_name, subtitle: `${p.grade} · Bài tập`, date: p.created_at, icon: '✏️', tint: 'orange' })) : []),
    ...(Array.isArray(ocr) ? ocr.slice(0, 5).map((p) => ({ type: 'ocr', id: p.url, title: p.label || p.url.split('/').pop(), subtitle: 'Kho OCR', date: p.updated_at, icon: '🔖', tint: 'pink' })) : [])
  ].sort((a, b) => new Date(String(b.date).replace(' ', 'T')) - new Date(String(a.date).replace(' ', 'T'))).slice(0, 8);
};

onMounted(loadRecent);

const actions = [
  { key: 'lesson', title: 'Soạn giáo án', desc: 'Soạn kế hoạch bài dạy theo template 2345/5512, bám sát nội dung OCR.', icon: '📖', tint: 'purple' },
  { key: 'practice', title: 'Tạo bài tập', desc: 'Tạo phiếu bài tập theo môn học từ nội dung sách đã quét.', icon: '✏️', tint: 'orange' },
  { key: 'exam', title: 'Tạo đề kiểm tra', desc: 'Chuẩn bị đề kiểm tra theo phạm vi và yêu cầu của bài học.', icon: '📝', tint: 'teal' },
  { key: 'saved', title: 'Nguồn đã lưu', desc: 'Tìm kiếm, xem, sửa và rescan nội dung trong kho OCR.', icon: '🔖', tint: 'pink' }
];
</script>
