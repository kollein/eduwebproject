<template>
  <div class="ev-stack">
    <StatusBox status="info" message="Dán URL sách giáo khoa (ví dụ trang OLM có #page=7), nhập tên bài và yêu cầu cần đạt. Hệ thống sẽ đọc nội dung nguồn rồi tạo khung giáo án và lưu vào SQLite." visible />
    <SelectPanel ref="selectPanel" />

    <SourceCard v-model:source-url="sourceUrl" />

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
      <Button label="Tạo khung giáo án" icon="pi pi-magic" :loading="loading" @click="generateLesson" />
      <StatusBox :status="flowStatus" :message="flowMessage" :visible="!!flowMessage" />
    </div>

    <ResultBox :content="generated" />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import SelectPanel from '../components/layout/SelectPanel.vue';
import SourceCard from '../components/ui/SourceCard.vue';
import StatusBox from '../components/ui/StatusBox.vue';
import ResultBox from '../components/ui/ResultBox.vue';
import { useCurriculum } from '../composables/useCurriculum';

const toast = useToast();
const { level, grade, subject, levelLabel } = useCurriculum();

const selectPanel = ref(null);
const lessonName = ref('Ôn tập các số đến 1000');
const duration = ref('1 tiết');
const goal = ref('Nhận biết được các số nhỏ hơn 1000');
const content = ref('Biết được số nào lớn hơn số nào nhỏ hơn, số liền sau/liền trước');
const sourceUrl = ref('https://olm.vn/thu-vien-so/doc-sach/shs-toan-tap-2.4491468836#page=125');
const generated = ref('');
const loading = ref(false);
const flowStatus = ref('info');
const flowMessage = ref('');

const generateLesson = async () => {
  if (!lessonName.value || !goal.value) {
    toast.add({ severity: 'warn', summary: 'Thiếu thông tin', detail: 'Vui lòng nhập tên bài và yêu cầu cần đạt', life: 3000 });
    return;
  }

  const dur = selectPanel.value?.duration || duration.value;
  loading.value = true;
  flowStatus.value = 'loading';
  flowMessage.value = 'Đang tải nội dung sách...';
  try {
    const fetchRes = await fetch('/api/fetch-book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: sourceUrl.value })
    });
    const bookData = await fetchRes.json().catch(() => ({}));
    if (!fetchRes.ok) {
      throw new Error(bookData.error || `Không thể đọc nội dung sách (HTTP ${fetchRes.status}).`);
    }

    const bookContent = typeof bookData.content === 'string'
      ? bookData.content.trim()
      : bookData.results?.[0]?.content?.trim() || '';
    if (!bookContent) {
      throw new Error('Nguồn không trả về nội dung văn bản. Hãy kiểm tra URL hoặc dùng liên kết tài liệu/PDF công khai.');
    }

    const excerpt = bookContent.slice(0, 800);
    const suffix = bookContent.length > 800 ? '...' : '';
    generated.value = `KHUNG GIÁO ÁN\n${levelLabel()} - ${grade.value} - ${subject.value}\nBài: ${lessonName.value}\nThời lượng: ${dur}\n\nYÊU CẦU CẦN ĐẠT\n${goal.value}\n\nNỘI DUNG TỪ SÁCH\n${excerpt}${suffix}\n\nTIẾN TRÌNH\n1. Khởi động\n2. Hình thành kiến thức\n3. Luyện tập\n4. Vận dụng\n5. Đánh giá`;

    flowStatus.value = 'loading';
    flowMessage.value = 'Đang lưu giáo án...';
    const saveRes = await fetch('/api/lesson-plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        level: level.value,
        grade: grade.value,
        subject: subject.value,
        lesson_name: lessonName.value,
        duration: dur,
        goal: goal.value,
        content: content.value,
        source_url: sourceUrl.value,
        generated_content: generated.value
      })
    });
    const saveData = await saveRes.json().catch(() => ({}));
    if (!saveRes.ok) {
      throw new Error(saveData.error || `Không thể lưu giáo án (HTTP ${saveRes.status}).`);
    }

    flowStatus.value = 'success';
    flowMessage.value = 'Đã lưu giáo án vào cơ sở dữ liệu.';
    toast.add({ severity: 'success', summary: 'Thành công', detail: 'Đã lưu giáo án vào cơ sở dữ liệu', life: 4000 });
  } catch (err) {
    flowStatus.value = 'error';
    flowMessage.value = err.message;
    toast.add({ severity: 'error', summary: 'Lỗi', detail: err.message, life: 5000 });
  } finally {
    loading.value = false;
  }
};
</script>
