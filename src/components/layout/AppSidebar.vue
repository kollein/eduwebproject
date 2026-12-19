<template>
  <aside class="ev-sidebar">
    <div class="ev-sidebar__logo">
      <div class="ev-sidebar__logo-badge">✦</div>
      <div>
        <div class="font-bold text-gray-900">EDUVERSE AI</div>
        <div class="text-xs text-gray-500">Không gian giáo viên</div>
      </div>
    </div>
    <div class="ev-sidebar__label">KHÔNG GIAN LÀM VIỆC</div>
    <nav class="ev-sidebar__nav">
      <a
        v-for="item in navItems"
        :key="item.key"
        class="ev-sidebar__item"
        :class="{ 'ev-sidebar__item--active': item.key === active }"
        @click.prevent="$emit('navigate', item.key)"
      >
        <i :class="item.icon"></i>
        <span>{{ item.label }}</span>
      </a>
    </nav>
    <div class="ev-sidebar__note">✨ <b>Trợ lý luôn đồng hành</b><br>Chọn lớp và môn học. EDUVERSE sẽ chuẩn bị đường dẫn tra cứu phù hợp; bạn không phải tải sách lên lại.</div>
    <div class="ev-sidebar__profile">
      <div class="ev-sidebar__avatar">GV</div>
      <div>
        <b>Không gian giáo viên</b>
        <small>Phiên bản 1.0</small>
      </div>
    </div>
  </aside>
</template>

<script setup>
defineProps({
  active: { type: String, default: 'lesson-plan' }
});
defineEmits(['navigate']);

const navItems = [
  { key: 'home', label: 'Tổng quan', icon: 'pi pi-home' },
  { key: 'catalog', label: 'Tra cứu học liệu', icon: 'pi pi-search' },
  { key: 'curriculum', label: 'Bản đồ chương trình', icon: 'pi pi-sitemap' },
  { key: 'lesson', label: 'Soạn giáo án', icon: 'pi pi-book' },
  { key: 'practice', label: 'Tạo bài tập', icon: 'pi pi-pencil' },
  { key: 'exam', label: 'Tạo đề kiểm tra', icon: 'pi pi-list' },
  { key: 'saved', label: 'Nguồn đã lưu', icon: 'pi pi-bookmark' }
];
</script>
