<template>
  <div class="ev-stack">
    <StatusBox status="info" message="Nhập tên bài học và các URL trang sách. AI sẽ sử dụng nội dung OCR đã quét để tạo bài tập phù hợp với môn học và khối lớp." visible />
    <SelectPanel ref="selectPanel" />
    <SourceCard v-model:source-urls="sourceUrls" />

    <div class="ev-card">
      <div class="ev-card-head"><i class="pi pi-pencil"></i><span class="ev-card-head__title">Thông tin bài học</span></div>
      <div class="ev-form-grid">
        <div><label class="ev-field-label">Tên bài học</label><InputText v-model="lessonName" placeholder="Nhập tên bài học" /></div>
      </div>
    </div>

    <div class="ev-row">
      <Button label="Tạo bài tập" icon="pi pi-magic" :loading="loading" :disabled="!lessonName || !sourceUrls.length" @click="generatePractice" />
      <StatusBox :status="status" :message="message" :visible="!!message" />
    </div>
    <ResultBox :content="generated" :file-name="`${lessonName || 'bai-tap'} - bai tap`" />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import SelectPanel from '../components/layout/SelectPanel.vue';
import SourceCard from '../components/ui/SourceCard.vue';
import StatusBox from '../components/ui/StatusBox.vue';
import ResultBox from '../components/ui/ResultBox.vue';

const toast = useToast();
const selectPanel = ref(null);
const lessonName = ref('');
const sourceUrls = ref([]);
const generated = ref('');
const loading = ref(false);
const status = ref('info');
const message = ref('');

const cleanGeneratedContent = (value) => {
  if (typeof value !== 'string') return '';
  return value
    .replace(/^\s*```(?:markdown|md|text)?\s*\n?/i, '')
    .replace(/\n?\s*```\s*$/i, '')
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
    status.value = 'success'; message.value = 'Đã tạo bài tập thành công.';
    toast.add({ severity: 'success', summary: 'Đã tạo bài tập', detail: 'Nội dung đã được tạo từ OCR.', life: 4000 });
  } catch (err) {
    status.value = 'error'; message.value = err.message;
    toast.add({ severity: 'error', summary: 'Lỗi tạo bài tập', detail: err.message, life: 5000 });
  } finally { loading.value = false; }
};
</script>
