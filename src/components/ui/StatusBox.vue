<template>
  <div v-if="visible" class="ev-status" :class="`ev-status--${status}`" role="status">
    <i :class="iconClass"></i>
    <span>{{ message }}</span>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  status: { type: String, default: 'info' }, // info | loading | success | error
  message: { type: String, default: '' },
  visible: { type: Boolean, default: false }
});

const iconClass = computed(() => {
  const map = {
    info: 'pi pi-info-circle',
    loading: 'pi pi-spin pi-spinner',
    success: 'pi pi-check-circle',
    error: 'pi pi-times-circle'
  };
  return map[props.status] || 'pi pi-info-circle';
});
</script>
