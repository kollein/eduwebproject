<template>
  <div class="ev-stack">
    <StatusBox status="info" :message="subView === 'list' ? 'Danh sách bài tập đã lưu. Chọn bài để mở, chỉnh sửa hoặc xóa.' : 'Nhập tên bài học và các URL trang sách. AI sẽ sử dụng nội dung OCR đã quét để tạo bài tập phù hợp với môn học và khối lớp.'" visible />
    <div v-if="subView === 'list'" class="ev-card">
      <div class="ev-card-head"><i class="pi pi-list"></i><span class="ev-card-head__title">Bài tập đã lưu</span><Button label="Quay lại tạo bài tập" icon="pi pi-arrow-left" text size="small" style="margin-left:auto" @click="router.push('/practice')" /></div>
      <div v-if="!sets.length" class="ev-url-hint">Chưa có bài tập nào được lưu.</div>
      <div v-else class="ev-plan-list">
        <div v-for="item in sets" :key="item.id" class="ev-plan-item">
          <div class="ev-plan-item__main"><div class="ev-plan-item__title">{{ item.lesson_name }}</div><div class="ev-plan-item__meta">{{ item.level }} · {{ item.grade }} · {{ item.subject }} · {{ item.created_at }}</div></div>
          <div class="ev-row ev-row--tight"><Button label="Mở để sửa" icon="pi pi-pencil" size="small" @click="openSet(item)" /><Button label="Xóa" icon="pi pi-trash" severity="danger" outlined size="small" @click="removeSet(item)" /></div>
        </div>
      </div>
    </div>
    <template v-else>
    <SelectPanel ref="selectPanel" />
    <SourceCard v-model:source-urls="sourceUrls" />

    <div class="ev-card">
      <div class="ev-card-head"><i class="pi pi-pencil"></i><span class="ev-card-head__title">Thông tin bài học</span></div>
      <div class="ev-form-grid">
        <div><label class="ev-field-label">Tên bài học</label><InputText v-model="lessonName" placeholder="Nhập tên bài học" /></div>
      </div>
    </div>

    <div class="ev-row">
      <Button :label="editingId ? 'Cập nhật bài tập' : 'Tạo bài tập'" icon="pi pi-magic" :loading="loading" :disabled="!lessonName || !sourceUrls.length" @click="generatePractice" />
      <Button v-if="editingId" label="Hủy chỉnh sửa" icon="pi pi-times" text @click="router.push('/practice')" />
      <Button :label="`Bài tập đã lưu (${sets.length})`" icon="pi pi-list" severity="secondary" outlined @click="router.push('/practice/saved')" />
      <StatusBox :status="status" :message="message" :visible="!!message" />
    </div>
    <ResultBox :content="generated" :file-name="`${lessonName || 'bai-tap'} - bai tap`" />
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useToast } from 'primevue/usetoast';
import SelectPanel from '../components/layout/SelectPanel.vue';
import SourceCard from '../components/ui/SourceCard.vue';
import StatusBox from '../components/ui/StatusBox.vue';
import ResultBox from '../components/ui/ResultBox.vue';

const toast = useToast();
const router = useRouter();
const route = useRoute();
const subView = ref(route.name === 'practice-saved' ? 'list' : 'editor');
const sets = ref([]);
const editingId = ref(null);

const selectPanel = ref(null);
const lessonName = ref('');
const sourceUrls = ref([]);
const generated = ref('');
const loading = ref(false);
const status = ref('info');
const message = ref('');

const loadSets = async () => {
  const res = await fetch('/api/practice-sets');
  sets.value = await res.json().catch(() => []);
};

const fillSet = (item) => {
  editingId.value = item.id;
  lessonName.value = item.lesson_name || '';
  try { sourceUrls.value = JSON.parse(item.source_urls || '[]'); } catch { sourceUrls.value = []; }
  generated.value = cleanGeneratedContent(item.generated_content || '');
  subView.value = 'editor';
  router.push(`/practice/${item.id}/edit`);
};
const openSet = (item) => fillSet(item);

watch(() => route.name, async (name) => {
  subView.value = name === 'practice-saved' ? 'list' : 'editor';
  if (name === 'practice-saved') await loadSets();
  if (name === 'practice-edit' && route.params.id) {
    const res = await fetch(`/api/practice-sets/${route.params.id}`);
    const item = await res.json().catch(() => null);
    if (item) {
      editingId.value = item.id;
      lessonName.value = item.lesson_name || '';
      try { sourceUrls.value = JSON.parse(item.source_urls || '[]'); } catch { sourceUrls.value = []; }
      generated.value = cleanGeneratedContent(item.generated_content || '');
    }
  }
}, { immediate: true });

const removeSet = async (item) => {
  await fetch(`/api/practice-sets/${item.id}`, { method: 'DELETE' });
  sets.value = sets.value.filter((x) => x.id !== item.id);
  toast.add({ severity: 'success', summary: 'Đã xóa', detail: 'Đã xóa bài tập đã lưu.', life: 3000 });
};
onMounted(async () => { await loadSets(); });

const cleanGeneratedContent = (value) => {
  if (typeof value !== 'string') return '';
  return value
    .replace(/^\s*```(?:markdown|md|text)?\s*\n?/i, '')
    .replace(/\n?\s*```\s*$/i, '')
    .replace(/```(?:text|markdown|md)?/gi, '')
    .replace(/\\\[([\s\S]*?)\\\]/g, '$1')
    .replace(/\\\(([^\n]*?)\\\)/g, '$1')
    .replace(/\\dfrac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2')
    .replace(/\\text\{([^{}]*)\}/g, '$1')
    .replace(/\\([a-zA-Z]+)/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/\s*\\;\s*/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

const generatePractice = async () => {
  loading.value = true;
  status.value = 'loading';
  message.value = 'Đang đọc nội dung OCR và tạo bài tập...';
  try {
    const fetchRes = await fetch('/api/fetch-book', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ urls: sourceUrls.value })
    });
    const book = await fetchRes.json().catch(() => ({}));
    if (!fetchRes.ok) throw new Error(book.error || 'Không thể đọc nguồn OCR.');
    const ocrContent = book.combined || (book.results || []).map((r) => r.content).join('\n\n');
    const panel = selectPanel.value;
    const res = await fetch('/api/generate-practice', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ level: panel?.level, grade: panel?.grade, subject: panel?.subject, lessonName: lessonName.value, sourceUrls: sourceUrls.value, ocrContent })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Không thể tạo bài tập.');
    // Model đôi khi bọc Markdown trong code fence (```text ... ```); bỏ wrapper để hiển thị sạch.
    generated.value = cleanGeneratedContent(data.generated);
    if (editingId.value) {
      await fetch(`/api/practice-sets/${editingId.value}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ level: panel?.level, grade: panel?.grade, subject: panel?.subject, lesson_name: lessonName.value, source_urls: JSON.stringify(sourceUrls.value), generated_content: generated.value }) });
    }
    await loadSets();
    status.value = 'success'; message.value = 'Đã tạo bài tập thành công.';
    toast.add({ severity: 'success', summary: 'Đã tạo bài tập', detail: 'Nội dung đã được tạo từ OCR.', life: 4000 });
  } catch (err) {
    status.value = 'error'; message.value = err.message;
    toast.add({ severity: 'error', summary: 'Lỗi tạo bài tập', detail: err.message, life: 5000 });
  } finally { loading.value = false; }
};
</script>
