<template>
  <div v-if="content" class="ev-mt-lg">
    <div class="ev-card-head">
      <i class="pi pi-file-edit"></i>
      <span class="ev-card-head__title">Kết quả</span>
      <div class="ev-row ev-row--tight" style="margin-left: auto;">
        <Button label="Tải file Word" icon="pi pi-download" severity="secondary" outlined size="small" :loading="exporting" @click="exportDocx" />
        <Button label="Sao chép" icon="pi pi-copy" text size="small" @click="copy" />
      </div>
    </div>
    <div class="ev-result">
      <pre class="ev-result__pre">{{ content }}</pre>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useToast } from 'primevue/usetoast';
import { downloadLessonPlanDocx } from '../../utils/docxExport';

const props = defineProps({
  content: { type: String, default: '' },
  fileName: { type: String, default: 'giao-an' }
});

const toast = useToast();
const exporting = ref(false);

const copy = async () => {
  try {
    await navigator.clipboard.writeText(props.content);
    toast.add({ severity: 'success', summary: 'Đã sao chép', detail: 'Nội dung giáo án đã được sao chép vào clipboard.', life: 3000 });
  } catch (e) {
    toast.add({ severity: 'error', summary: 'Không thể sao chép', detail: 'Trình duyệt không cho phép truy cập clipboard.', life: 4000 });
  }
};

const exportDocx = async () => {
  exporting.value = true;
  try {
    await downloadLessonPlanDocx(props.content, props.fileName);
    toast.add({ severity: 'success', summary: 'Đã tải file Word', detail: `${props.fileName}.docx`, life: 3000 });
  } catch (e) {
    toast.add({ severity: 'error', summary: 'Lỗi tải file', detail: 'Không thể tạo file Word. Vui lòng thử lại.', life: 4000 });
  } finally {
    exporting.value = false;
  }
};
</script>
