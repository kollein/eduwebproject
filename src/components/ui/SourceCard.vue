<template>
  <div class="ev-card">
    <div class="ev-card-head">
      <i class="pi pi-link"></i>
      <span class="ev-card-head__title">Nguồn tài liệu</span>
    </div>
    <label class="ev-field-label">URL sách giáo khoa (OLM)</label>
    <InputText v-model="model" placeholder="https://olm.vn/..." />
    <div v-if="previewUrl" class="ev-preview-url">
      <i class="pi pi-eye"></i>
      <span class="ev-preview-url__text">{{ previewUrl }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  sourceUrl: { type: String, default: '' }
});
const emit = defineEmits(['update:sourceUrl']);

const model = computed({
  get: () => props.sourceUrl,
  set: (v) => emit('update:sourceUrl', v)
});

const previewUrl = computed(() => props.sourceUrl.trim() || '');
</script>
