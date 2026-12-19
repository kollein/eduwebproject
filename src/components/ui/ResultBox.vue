<template>
  <div v-if="content" class="ev-mt-lg">
    <div class="ev-card-head">
      <i class="pi pi-file-edit"></i>
      <span class="ev-card-head__title">Kết quả</span>
      <Button label="Sao chép" icon="pi pi-copy" text size="small" @click="copy" />
    </div>
    <div class="ev-result">
      <pre class="ev-result__pre">{{ content }}</pre>
    </div>
  </div>
</template>

<script setup>
import { useToast } from 'primevue/usetoast';

const props = defineProps({
  content: { type: String, default: '' }
});

const toast = useToast();

const copy = async () => {
  try {
    await navigator.clipboard.writeText(props.content);
    toast.add({ severity: 'success', summary: 'Đã sao chép', detail: 'Nội dung giáo án đã được sao chép vào clipboard.', life: 3000 });
  } catch (e) {
    toast.add({ severity: 'error', summary: 'Không thể sao chép', detail: 'Trình duyệt không cho phép truy cập clipboard.', life: 4000 });
  }
};
</script>
