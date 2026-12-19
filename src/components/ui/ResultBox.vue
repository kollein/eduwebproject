<template>
  <div v-if="content" class="mt-6">
    <div class="flex items-center gap-2 mb-3">
      <i class="pi pi-file-edit"></i>
      <span class="font-semibold">Kết quả</span>
      <Button label="Sao chép" icon="pi pi-copy" text size="small" @click="copy" />
    </div>
    <div class="ev-result">
      <pre class="ev-result__pre">{{ content }}</pre>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  content: { type: String, default: '' }
});

const copy = async () => {
  try {
    await navigator.clipboard.writeText(props.content);
  } catch (e) {
    /* clipboard không khả dụng */
  }
};
</script>
