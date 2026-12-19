<template>
  <div class="ev-card">
    <div class="ev-card-head">
      <i class="pi pi-sliders-h"></i>
      <span class="ev-card-head__title">Chọn lớp học &amp; môn</span>
    </div>
    <div class="ev-select-grid">
      <div>
        <label class="ev-field-label">Cấp học</label>
        <Select v-model="level" :options="levelOptions" optionLabel="label" optionValue="value" @change="updateGrade" />
      </div>
      <div>
        <label class="ev-field-label">Khối lớp</label>
        <Select v-model="grade" :options="grades" @change="updateSubject" />
      </div>
      <div>
        <label class="ev-field-label">Môn học</label>
        <Select v-model="subject" :options="subjects" />
      </div>
      <div>
        <label class="ev-field-label">Thời lượng</label>
        <Select v-model="duration" :options="['1 tiết', '2 tiết', '3 tiết', '4 tiết']" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useCurriculum } from '../../composables/useCurriculum';

const duration = ref('1 tiết');

const levelOptions = [
  { value: 'primary', label: 'Tiểu học' },
  { value: 'middle', label: 'THCS' },
  { value: 'high', label: 'THPT' }
];

const { level, grade, subject, grades, subjects, updateGrade, updateSubject } = useCurriculum();

defineExpose({ level, grade, subject, duration });
</script>
