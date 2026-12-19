<template>
  <div class="ev-card">
    <div class="flex items-center gap-2 mb-4">
      <i class="pi pi-link"></i>
      <span class="font-semibold">Nguồn tài liệu</span>
    </div>
    <label class="ev-field-label">URL sách giáo khoa (OLM)</label>
    <InputText v-model="model" class="w-full" placeholder="https://olm.vn/..." />
    <div v-if="previewUrl" class="mt-3 flex items-center gap-2 text-xs text-gray-500">
      <i class="pi pi-eye"></i>
      <span class="truncate">{{ previewUrl }}</span>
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
