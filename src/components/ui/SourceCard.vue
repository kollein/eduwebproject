<template>
  <div class="ev-card">
    <div class="ev-card-head">
      <i class="pi pi-link"></i>
      <span class="ev-card-head__title">Nguồn tài liệu</span>
      <Button
        label="Copy"
        icon="pi pi-copy"
        text
        size="small"
        :disabled="!urls.length"
        style="margin-left: auto"
        @click.stop="copyUrls"
      />
    </div>
    <label class="ev-field-label">URL trang sách (OLM) — Enter để thêm, nhiều ảnh cho bài nhiều trang</label>
    <div
      class="ev-url-box"
      :class="{ 'ev-url-box--invalid': !!invalidMessage }"
      @click="focusInput"
    >
      <div v-if="urls.length" class="ev-url-chips">
        <div v-for="(u, i) in urls" :key="u + i" class="ev-url-chip">
          <img v-if="isImage(u)" :src="u" alt="" class="ev-url-chip__thumb" loading="lazy" />
          <i v-else class="pi pi-globe ev-url-chip__icon"></i>
          <input
            v-if="editingIndex === i"
            v-model="editValue"
            class="ev-url-chip__edit"
            @keydown.enter.prevent="commitEdit(i)"
            @keydown.esc.prevent="cancelEdit"
            @blur="commitEdit(i)"
            @click.stop
          />
          <span
            v-else
            class="ev-url-chip__text"
            :title="u"
            @click.prevent.stop="startEdit(i)"
          >{{ shortUrl(u) }}</span>
          <button
            class="ev-url-chip__btn"
            title="Sửa URL"
            @click.prevent.stop="startEdit(i)"
          ><i class="pi pi-pencil"></i></button>
          <button
            class="ev-url-chip__btn ev-url-chip__btn--danger"
            title="Xóa URL"
            @click.prevent.stop="removeUrl(i)"
          ><i class="pi pi-times"></i></button>
        </div>
      </div>
      <input
        ref="newInput"
        v-model="draft"
        class="ev-url-box__input"
        :placeholder="urls.length ? 'Thêm URL khác...' : 'https://olm.vn/...'"
        @keydown.enter.prevent="addUrl"
        @keydown.backspace="onBackspace"
        @paste="onPaste"
      />
    </div>
    <div v-if="invalidMessage" class="ev-url-error">
      <i class="pi pi-exclamation-circle"></i> {{ invalidMessage }}
    </div>
    <div class="ev-url-hint">
      <i class="pi pi-info-circle"></i>
      {{ urls.length }} nguồn đã thêm · Enter để thêm URL · Click URL để sửa · Click ✕ để xóa · Dán nhiều URL cùng lúc được
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick, watch } from 'vue';
import { useToast } from 'primevue/usetoast';

const props = defineProps({
  sourceUrls: { type: Array, default: () => [] }
});
const emit = defineEmits(['update:sourceUrls']);
const toast = useToast();

const draft = ref('');
const editingIndex = ref(-1);
const editValue = ref('');
const invalidMessage = ref('');
const newInput = ref(null);
const editInput = ref(null);
const urls = ref([...props.sourceUrls]);

// Đồng bộ khi parent fill form (ví dụ vào route /lesson/:id/edit)
watch(() => props.sourceUrls, (nv) => {
  urls.value = [...(nv || [])];
});

const IMAGE_RE = /\.(png|jpe?g|webp|gif|bmp)(\?.*)?$/i;
const isValidUrl = (s) => {
  try {
    const u = new URL(s.trim());
    return ['http:', 'https:'].includes(u.protocol);
  } catch {
    return false;
  }
};
const isImage = (u) => IMAGE_RE.test(u);
const shortUrl = (u) => {
  try {
    const parts = new URL(u).pathname.split('/').filter(Boolean);
    return parts[parts.length - 1] || u;
  } catch {
    return u;
  }
};

const sync = () => emit('update:sourceUrls', [...urls.value]);

const addRaw = (raw) => {
  const candidates = raw
    .split(/[\s,;]+/)
    .map((s) => s.trim().replace(/^["'`]+|["'`]+$/g, '').replace(/[",;]+$/g, '').trim())
    .filter(Boolean);
  let added = 0;
  const bad = [];
  for (const c of candidates) {
    if (!isValidUrl(c)) { bad.push(c); continue; }
    if (urls.value.includes(c)) continue;
    urls.value.push(c);
    added++;
  }
  invalidMessage.value = bad.length ? `URL không hợp lệ: ${bad.join(', ')}` : '';
  if (added) sync();
  return added;
};

const addUrl = () => {
  if (addRaw(draft.value)) {
    draft.value = '';
    if (!invalidMessage.value) return;
  }
  // Nhập mới hợp lệ đã clear error trong addRaw; nếu còn lỗi giữ nguyên để user thấy
};

const onPaste = (e) => {
  const text = e.clipboardData?.getData('text') || '';
  if (/[\s,;]/.test(text)) {
    e.preventDefault();
    if (addRaw(text)) draft.value = '';
  }
};

const onBackspace = () => {
  if (!draft.value && urls.value.length) {
    urls.value.pop();
    sync();
  }
};

const removeUrl = (i) => {
  if (editingIndex.value === i) cancelEdit();
  urls.value.splice(i, 1);
  sync();
};

const startEdit = async (i) => {
  editingIndex.value = i;
  editValue.value = urls.value[i];
  invalidMessage.value = '';
  await nextTick();
  const el = Array.isArray(editInput.value) ? editInput.value[0] : editInput.value;
  el?.focus();
  el?.select();
};

const cancelEdit = () => {
  editingIndex.value = -1;
  editValue.value = '';
};

const commitEdit = (i) => {
  if (editingIndex.value !== i) return;
  const v = editValue.value.trim();
  if (!v) {
    removeUrl(i);
    cancelEdit();
    return;
  }
  if (!isValidUrl(v)) {
    invalidMessage.value = `URL không hợp lệ: ${v}`;
    return;
  }
  if (urls.value.some((u, j) => j !== i && u === v)) {
    invalidMessage.value = 'URL này đã tồn tại trong danh sách.';
    return;
  }
  invalidMessage.value = '';
  urls.value[i] = v;
  sync();
  cancelEdit();
};

const focusInput = () => newInput.value?.focus();

const copyUrls = async () => {
  try {
    await navigator.clipboard.writeText(urls.value.join(','));
    toast.add({ severity: 'success', summary: 'Đã sao chép URL', detail: `${urls.value.length} URL đã được copy, phân tách bằng dấu phẩy.`, life: 3000 });
  } catch {
    toast.add({ severity: 'error', summary: 'Không thể sao chép', detail: 'Trình duyệt không cho phép truy cập clipboard.', life: 4000 });
  }
};
</script>

