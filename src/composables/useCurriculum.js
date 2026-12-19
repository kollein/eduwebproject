import { ref, computed } from 'vue';

export const curriculum = {
  primary: {
    'Lớp 1': { mandatory: ['Tiếng Việt', 'Toán', 'Đạo đức', 'Tự nhiên và Xã hội', 'Giáo dục thể chất', 'Âm nhạc', 'Mĩ thuật', 'Hoạt động trải nghiệm'], optional: ['Ngoại ngữ 1 (tự chọn)', 'Tiếng dân tộc thiểu số (tự chọn)'] },
    'Lớp 2': { mandatory: ['Tiếng Việt', 'Toán', 'Đạo đức', 'Tự nhiên và Xã hội', 'Giáo dục thể chất', 'Âm nhạc', 'Mĩ thuật', 'Hoạt động trải nghiệm'], optional: ['Ngoại ngữ 1 (tự chọn)', 'Tiếng dân tộc thiểu số (tự chọn)'] },
    'Lớp 3': { mandatory: ['Tiếng Việt', 'Toán', 'Ngoại ngữ 1', 'Đạo đức', 'Tự nhiên và Xã hội', 'Tin học và Công nghệ', 'Giáo dục thể chất', 'Âm nhạc', 'Mĩ thuật', 'Hoạt động trải nghiệm'], optional: ['Tiếng dân tộc thiểu số (tự chọn)'] },
    'Lớp 4': { mandatory: ['Tiếng Việt', 'Toán', 'Ngoại ngữ 1', 'Đạo đức', 'Khoa học', 'Lịch sử và Địa lí', 'Tin học và Công nghệ', 'Giáo dục thể chất', 'Âm nhạc', 'Mĩ thuật', 'Hoạt động trải nghiệm'], optional: ['Tiếng dân tộc thiểu số (tự chọn)'] },
    'Lớp 5': { mandatory: ['Tiếng Việt', 'Toán', 'Ngoại ngữ 1', 'Đạo đức', 'Khoa học', 'Lịch sử và Địa lí', 'Tin học và Công nghệ', 'Giáo dục thể chất', 'Âm nhạc', 'Mĩ thuật', 'Hoạt động trải nghiệm'], optional: ['Tiếng dân tộc thiểu số (tự chọn)'] }
  },
  middle: Object.fromEntries(['Lớp 6', 'Lớp 7', 'Lớp 8', 'Lớp 9'].map((grade) => [grade, { mandatory: ['Ngữ văn', 'Toán', 'Ngoại ngữ 1', 'Giáo dục công dân', 'Lịch sử và Địa lí', 'Khoa học tự nhiên', 'Công nghệ', 'Tin học', 'Giáo dục thể chất', 'Âm nhạc', 'Mĩ thuật', 'Hoạt động trải nghiệm, hướng nghiệp', 'Nội dung giáo dục địa phương'], optional: ['Tiếng dân tộc thiểu số (tự chọn)', 'Ngoại ngữ 2 (tự chọn)'] }])),
  high: Object.fromEntries(['Lớp 10', 'Lớp 11', 'Lớp 12'].map((grade) => [grade, { mandatory: ['Ngữ văn', 'Toán', 'Ngoại ngữ 1', 'Lịch sử', 'Giáo dục thể chất', 'Giáo dục quốc phòng và an ninh', 'Hoạt động trải nghiệm, hướng nghiệp', 'Nội dung giáo dục địa phương'], optional: ['Địa lí', 'Giáo dục kinh tế và pháp luật', 'Vật lí', 'Hóa học', 'Sinh học', 'Công nghệ', 'Tin học', 'Âm nhạc', 'Mĩ thuật', 'Tiếng dân tộc thiểu số', 'Ngoại ngữ 2'] }]))
};

const labels = { primary: 'Tiểu học', middle: 'THCS', high: 'THPT' };
const level = ref('primary');
const grade = ref('Lớp 1');
const subject = ref('Toán');
const grades = computed(() => Object.keys(curriculum[level.value]));
const subjects = computed(() => {
  const item = curriculum[level.value][grade.value];
  return item ? [...item.mandatory, ...item.optional] : [];
});

export function useCurriculum() {
  const updateGrade = () => {
    if (!curriculum[level.value][grade.value]) grade.value = grades.value[0];
    updateSubject();
  };
  const updateSubject = () => {
    if (!subjects.value.includes(subject.value)) subject.value = subjects.value[0] || '';
  };
  const levelLabel = () => labels[level.value] || level.value;
  const context = () => ({ levelKey: level.value, level: levelLabel(), grade: grade.value, subject: subject.value });
  return { curriculum, level, grade, subject, grades, subjects, updateGrade, updateSubject, levelLabel, context };
}
