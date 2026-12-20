<template>
  <div class="ev-stack">
    <StatusBox status="info" :message="subView === 'list'
      ? 'Danh sách giáo án đã lưu. Chọn một giáo án để quay lại trang soạn và cập nhật/xóa.'
      : 'Dán URL sách giáo khoa (ví dụ trang OLM có #page=7), nhập tên bài và yêu cầu cần đạt. Hệ thống sẽ đọc nội dung nguồn rồi tạo khung giáo án và lưu vào SQLite.'" visible />

    <div v-if="subView === 'list'" class="ev-card">
      <div class="ev-card-head">
        <i class="pi pi-list"></i>
        <span class="ev-card-head__title">Giáo án đã lưu</span>
        <div class="ev-row ev-row--tight" style="margin-left: auto;">
          <Button label="Quay lại soạn giáo án" icon="pi pi-arrow-left" text size="small" @click="backToEditor" />
        </div>
      </div>
      <StatusBox v-if="listMessage" :status="listStatus" :message="listMessage" :visible="!!listMessage" />
      <div v-if="loadingList" class="ev-url-hint"><i class="pi pi-spin pi-spinner"></i> Đang tải danh sách...</div>
      <div v-else-if="!plans.length" class="ev-url-hint"><i class="pi pi-info-circle"></i> Chưa có giáo án nào được lưu.</div>
      <div v-else>
      <div class="ev-plan-list">
        <div v-for="p in pagedPlans" :key="p.id" class="ev-plan-item">
          <div class="ev-plan-item__main">
            <div class="ev-plan-item__title">{{ p.lesson_name }}</div>
            <div class="ev-plan-item__meta">{{ p.level }} · {{ p.grade }} · {{ p.subject }} · {{ p.duration }} · {{ p.created_at }}</div>
          </div>
          <div class="ev-row ev-row--tight">
            <Button label="Mở để sửa" icon="pi pi-pencil" size="small" @click="openPlan(p)" />
            <Button label="Xóa" icon="pi pi-trash" severity="danger" outlined size="small" @click="removePlan(p)" />
          </div>
        </div>
      </div>
      <Paginator
        v-if="plans.length > planPageSize"
        :rows="planPageSize"
        :totalRecords="plans.length"
        v-model:first="planFirst"
        class="ev-paginator"
      />
      </div>
    </div>

    <template v-else>
    <SelectPanel ref="selectPanel" />

    <SourceCard v-model:source-urls="sourceUrls" />

    <div class="ev-card">
      <div class="ev-card-head">
        <i class="pi pi-pencil"></i>
        <span class="ev-card-head__title">Thông tin bài học</span>
      </div>
      <div class="ev-form-grid">
        <div>
          <label class="ev-field-label">Tên bài học</label>
          <InputText v-model="lessonName" placeholder="Nhập đúng tên bài theo sách" />
        </div>
        <div>
          <label class="ev-field-label">Thời lượng</label>
          <Select v-model="duration" :options="['1 tiết', '2 tiết', '3 tiết', '4 tiết']" />
        </div>
        <div>
          <label class="ev-field-label">Template giáo án</label>
          <Select v-model="template" :options="availableTemplates" optionLabel="label" optionValue="id" placeholder="Chọn template" />
        </div>
      </div>
      <div class="ev-mt">
        <label class="ev-field-label">Yêu cầu cần đạt</label>
        <Textarea v-model="goal" rows="3" placeholder="Ghi yêu cầu cần đạt đã đối chiếu với chương trình/sách giáo viên..." />
      </div>
      <div class="ev-mt">
        <label class="ev-field-label">Nội dung trọng tâm / ghi chú từ nguồn</label>
        <Textarea v-model="content" rows="3" placeholder="Ghi ý chính, hoạt động, ví dụ hoặc số trang mà giáo viên đã xem ở nguồn..." />
      </div>
    </div>

    <div class="ev-row">
      <Button :label="editingId ? 'Cập nhật giáo án' : 'Tạo khung giáo án'" icon="pi pi-magic" :loading="loading" @click="generateLesson" />
      <Button v-if="editingId" label="Hủy chỉnh sửa" icon="pi pi-times" severity="secondary" text @click="cancelEdit" />
      <Button
        label="Rescan OCR"
        icon="pi pi-refresh"
        severity="secondary"
        outlined
        :loading="rescanning"
        :disabled="loading || !sourceUrls.length"
        @click="rescanOcr"
      />
      <Button
        :label="`Giáo án đã lưu (${plans.length})`"
        icon="pi pi-list"
        severity="secondary"
        outlined
        @click="showList"
      />
      <StatusBox :status="flowStatus" :message="flowMessage" :visible="!!flowMessage" />
    </div>

    <ResultBox :content="generated" :file-name="lessonName || 'giao-an'" />
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useToast } from 'primevue/usetoast';
import SelectPanel from '../components/layout/SelectPanel.vue';
import SourceCard from '../components/ui/SourceCard.vue';
import StatusBox from '../components/ui/StatusBox.vue';
import ResultBox from '../components/ui/ResultBox.vue';
import { useCurriculum } from '../composables/useCurriculum';

const toast = useToast();
const { level, grade, subject, levelLabel } = useCurriculum();

const selectPanel = ref(null);
const lessonName = ref('');
const duration = ref('1 tiết');
const template = ref('');
const templates = ref([]);
const availableTemplates = computed(() => {
  const isPrimary = level.value === 'primary';
  const allowed = isPrimary ? '2345' : '5512';
  const filtered = templates.value.filter((item) => item.id === allowed);
  if (template.value !== allowed) template.value = allowed;
  return filtered;
});
const goal = ref('');
const content = ref('');
const sourceUrls = ref([]);
const generated = ref('');
const loading = ref(false);
const flowStatus = ref('info');
const flowMessage = ref('');
const forceRescan = ref(false);
const rescanning = ref(false);

// Sub-view: đồng bộ với route (/lesson, /lesson/saved, /lesson/:id/edit)
const subView = ref('editor'); // 'editor' | 'list'
const route = useRoute();
const router = useRouter();
const plans = ref([]);
const loadingList = ref(false);
const listStatus = ref('info');
const listMessage = ref('');
const editingId = ref(null);
const planFirst = ref(0);
const planPageSize = 5;
const pagedPlans = computed(() => plans.value.slice(planFirst.value, planFirst.value + planPageSize));

const loadPlanById = async (id) => {
  if (!id) return;
  try {
    const res = await fetch(`/api/lesson-plans/${id}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Không tìm thấy giáo án.');
    editingId.value = data.id;
    fillPlan(data);
    flowStatus.value = 'info';
    flowMessage.value = `Đang chỉnh sửa giáo án #${data.id}. Nhớ bấm "Cập nhật giáo án" sau khi sửa.`;
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Lỗi', detail: err.message, life: 5000 });
    router.push({ name: 'lesson' });
  }
};

const loadPlans = async () => {
  loadingList.value = true;
  try {
    const res = await fetch('/api/lesson-plans');
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Lỗi tải danh sách (HTTP ${res.status}).`);
    plans.value = Array.isArray(data) ? data : [];
  } catch (err) {
    listStatus.value = 'error';
    listMessage.value = err.message;
  } finally {
    loadingList.value = false;
  }
};

const showList = () => router.push({ name: 'lesson-saved' });

const backToEditor = () => router.push({ name: 'lesson' });

const fillPlan = (p) => {
  level.value = p.level || 'primary';
  grade.value = p.grade || 'Lớp 3';
  subject.value = p.subject || 'Toán';
  lessonName.value = p.lesson_name || '';
  duration.value = p.duration || '1 tiết';
  goal.value = p.goal || '';
  content.value = p.content || '';
  try {
    const parsed = JSON.parse(p.source_url || '[]');
    sourceUrls.value = Array.isArray(parsed) ? parsed : (p.source_url ? [p.source_url] : []);
  } catch {
    sourceUrls.value = p.source_url ? [p.source_url] : [];
  }
  generated.value = p.generated_content || '';
  if (p.template) template.value = p.template;
};

const openPlan = (p) => router.push({ name: 'lesson-edit', params: { id: p.id } });

const removePlan = async (p) => {
  try {
    const res = await fetch(`/api/lesson-plans/${p.id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Xóa thất bại (HTTP ${res.status}).`);
    plans.value = plans.value.filter((x) => x.id !== p.id);
    listStatus.value = 'success';
    listMessage.value = `Đã xóa giáo án #${p.id} (${p.lesson_name}).`;
    toast.add({ severity: 'success', summary: 'Đã xóa', detail: `Đã xóa giáo án #${p.id}`, life: 4000 });
  } catch (err) {
    listStatus.value = 'error';
    listMessage.value = err.message;
    toast.add({ severity: 'error', summary: 'Lỗi', detail: err.message, life: 5000 });
  }
};

onMounted(() => {
  loadPlans();
  fetch('/api/lesson-plan-templates')
    .then((r) => r.json())
    .then((data) => {
      templates.value = (Array.isArray(data) ? data : []).map((t) => ({
        id: t.id,
        label: t.id === '5512' ? 'Công văn 5512 (đầy đủ: Mục tiêu – Thiết bị – Tiến trình 4 hoạt động)' : 'Công văn 2345 (Yêu cầu cần đạt – Đồ dùng – Hoạt động chính)'
      }));
      if (templates.value.length && !template.value) template.value = templates.value[0].id;
    })
    .catch(() => {});
});

// Đồng bộ subView/editingId khi URL đổi (reload, back/forward, điều hướng)
watch(() => route.name, (name) => {
  if (name === 'lesson-saved') {
    subView.value = 'list';
    editingId.value = null;
    loadPlans();
  } else if (name === 'lesson-edit') {
    subView.value = 'editor';
    loadPlanById(Number(route.params.id));
  } else if (name === 'lesson') {
    subView.value = 'editor';
    editingId.value = null;
  }
}, { immediate: true });

const cancelEdit = () => {
  editingId.value = null;
  flowStatus.value = 'info';
  flowMessage.value = 'Đã hủy chỉnh sửa.';
  router.push({ name: 'lesson' });
};

const rescanOcr = async () => {
  const images = sourceUrls.value.filter((u) => /\.(png|jpe?g|webp|gif|bmp)(\?.*)?$/i.test(u));
  if (!images.length) {
    toast.add({ severity: 'warn', summary: 'Không có ảnh', detail: 'Rescan chỉ áp dụng cho URL ảnh.', life: 4000 });
    return;
  }
  rescanning.value = true;
  try {
    const res = await fetch('/api/rescan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: images })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Rescan thất bại (HTTP ${res.status}).`);
    }
    const failures = data.failures || [];
    if (failures.length) {
      toast.add({
        severity: 'warn',
        summary: 'Một số ảnh rescan thất bại',
        detail: failures.map((f) => `${f.url.split('/').pop() || f.url}: ${f.error}`).join(' | '),
        life: 8000
      });
    }
    toast.add({
      severity: 'success',
      summary: 'Đã rescan OCR',
      detail: `Cập nhật lại kho OCR cho ${data.results.length} ảnh.`,
      life: 4000
    });
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Lỗi rescan', detail: err.message, life: 5000 });
  } finally {
    rescanning.value = false;
  }
};

const generateLesson = async () => {
  if (!lessonName.value || !goal.value) {
    toast.add({ severity: 'warn', summary: 'Thiếu thông tin', detail: 'Vui lòng nhập tên bài và yêu cầu cần đạt', life: 3000 });
    return;
  }

  const dur = selectPanel.value?.duration || duration.value;
  loading.value = true;
  flowStatus.value = 'loading';
  flowMessage.value = `Đang đọc ${sourceUrls.value.length} nguồn từ kho OCR...`;
  try {
    if (!sourceUrls.value.length) {
      throw new Error('Chưa có nguồn nào. Hãy thêm ít nhất một URL.');
    }
    // Luôn lấy nội dung mới nhất từ kho OCR (ảnh chưa có sẽ được OCR mới)
    const fetchRes = await fetch('/api/fetch-book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: sourceUrls.value, force: forceRescan.value })
    });
    forceRescan.value = false;
    const bookData = await fetchRes.json().catch(() => ({}));
    if (!fetchRes.ok) {
      throw new Error(bookData.error || `Không thể đọc nguồn (HTTP ${fetchRes.status}).`);
    }

    const combined = typeof bookData.combined === 'string' && bookData.combined.trim()
      ? bookData.combined.trim()
      : (bookData.results || []).map((r) => `--- Nguồn: ${r.url} ---\n${r.content}`).join('\n\n');
    if (!combined) {
      throw new Error('Nguồn không trả về nội dung văn bản.');
    }
    const cachedCount = (bookData.results || []).filter((r) => r.cached).length;
    const failures = bookData.failures || [];
    if (cachedCount) {
      toast.add({
        severity: 'info',
        summary: 'Dùng kho OCR',
        detail: `${cachedCount} nguồn lấy từ kho OCR đã lưu (không tốn chi phí model).`,
        life: 6000
      });
    }
    if (failures.length) {
      toast.add({
        severity: 'warn',
        summary: 'Một số nguồn đọc thất bại',
        detail: failures.map((f) => `${f.url.split('/').pop() || f.url}: ${f.error}`).join(' | '),
        life: 8000
      });
    }

    // Gọi LLM soạn giáo án theo template, dùng nội dung OCR từ kho làm nguồn
    flowMessage.value = 'AI đang soạn giáo án theo template (có thể mất 1-3 phút)...';
    const genRes = await fetch('/api/generate-lesson-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        template: template.value,
        level: levelLabel(),
        grade: grade.value,
        subject: subject.value,
        lessonName: lessonName.value,
        duration: dur,
        goal: goal.value,
        content: content.value,
        ocrContent: combined
      })
    });
    const genData = await genRes.json().catch(() => ({}));
    if (!genRes.ok) {
      throw new Error(genData.error || `Soạn giáo án thất bại (HTTP ${genRes.status}).`);
    }
    generated.value = genData.generated;

    flowStatus.value = 'loading';
    flowMessage.value = editingId.value ? 'Đang cập nhật giáo án...' : 'Đang lưu giáo án...';
    const saveRes = await fetch(editingId.value ? `/api/lesson-plans/${editingId.value}` : '/api/lesson-plans', {
      method: editingId.value ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        level: level.value,
        grade: grade.value,
        subject: subject.value,
        lesson_name: lessonName.value,
        duration: dur,
        goal: goal.value,
        content: content.value,
        source_url: JSON.stringify(sourceUrls.value),
        generated_content: generated.value,
        template: template.value || null
      })
    });
    const saveData = await saveRes.json().catch(() => ({}));
    if (!saveRes.ok) {
      throw new Error(saveData.error || `Không thể lưu giáo án (HTTP ${saveRes.status}).`);
    }

    const wasEditing = !!editingId.value;
    editingId.value = null;
    flowStatus.value = 'success';
    flowMessage.value = wasEditing ? 'Đã cập nhật giáo án vào cơ sở dữ liệu.' : 'Đã lưu giáo án vào cơ sở dữ liệu.';
    toast.add({ severity: 'success', summary: 'Thành công', detail: flowMessage.value, life: 4000 });
    if (route.name === 'lesson-edit') router.replace({ name: 'lesson' });
    loadPlans();
  } catch (err) {
    flowStatus.value = 'error';
    flowMessage.value = err.message;
    toast.add({ severity: 'error', summary: 'Lỗi', detail: err.message, life: 5000 });
  } finally {
    loading.value = false;
  }
};
</script>
