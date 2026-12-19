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
