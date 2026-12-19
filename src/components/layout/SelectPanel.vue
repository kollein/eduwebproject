<template>
  <div class="ev-card">
    <div class="flex items-center gap-2 mb-4">
      <i class="pi pi-sliders-h"></i>
      <span class="font-semibold">Chọn lớp học & môn</span>
    </div>
    <div class="ev-select-grid">
      <div>
        <label class="ev-field-label">Cấp học</label>
        <Dropdown v-model="level" :options="levelOptions" optionLabel="label" optionValue="value" @change="updateGrade" class="w-full" />
      </div>
      <div>
        <label class="ev-field-label">Khối lớp</label>
        <Dropdown v-model="grade" :options="grades" @change="updateSubject" class="w-full" />
      </div>
      <div>
        <label class="ev-field-label">Môn học</label>
        <Dropdown v-model="subject" :options="subjects" class="w-full" />
      </div>
      <div>
        <label class="ev-field-label">Thời lượng</label>
        <Dropdown v-model="duration" :options="['1 tiết', '2 tiết', '3 tiết', '4 tiết']" class="w-full" />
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
