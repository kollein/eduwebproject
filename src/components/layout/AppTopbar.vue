<template>
  <header class="ev-topbar">
    <div>
      <div class="ev-topbar__crumb">EDUVERSE AI / KHÔNG GIAN GIÁO VIÊN</div>
      <div class="ev-topbar__title">{{ title }}</div>
    </div>
    <div class="flex items-center gap-3">
      <div class="ev-avatar">👩‍🏫</div>
    </div>
  </header>
</template>

<script setup>
defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' }
});
</script>
