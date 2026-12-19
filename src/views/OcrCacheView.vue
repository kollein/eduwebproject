<template>
  <div class="ev-stack">
    <StatusBox status="info" message="Kho OCR — nội dung đã quét từ các URL nguồn. Ảnh có trong kho sẽ được dùng lại miễn phí khi soạn giáo án, không tốn chi phí model." visible />

    <div class="ev-card">
      <div class="ev-card-head">
        <i class="pi pi-database"></i>
        <span class="ev-card-head__title">Kho OCR đã lưu</span>
        <div class="ev-row ev-row--tight" style="margin-left: auto;">
          <span class="ev-ocr-count">{{ items.length }} mục</span>
          <Button label="Làm mới" icon="pi pi-refresh" text size="small" :loading="loading" @click="load" />
        </div>
      </div>

      <div class="ev-ocr-toolbar">
        <span class="ev-ocr-search">
          <i class="pi pi-search ev-ocr-search__icon"></i>
          <InputText v-model="search" class="ev-ocr-search__input" placeholder="Tìm theo nhãn hoặc URL (có dấu hoặc không dấu)..." />
        </span>
      </div>

      <StatusBox v-if="message" :status="msgStatus" :message="message" :visible="!!message" />

      <div v-if="loading" class="ev-url-hint"><i class="pi pi-spin pi-spinner"></i> Đang tải kho OCR...</div>
      <div v-else-if="!filtered.length" class="ev-ocr-empty">
        <i class="pi pi-inbox"></i>
        <p>{{ search ? 'Không tìm thấy mục nào khớp.' : 'Kho OCR đang trống. Ảnh bạn quét khi soạn giáo án sẽ được lưu tự động vào đây.' }}</p>
      </div>

      <div v-else>
      <div class="ev-ocr-list">
        <div v-for="item in pagedItems" :key="item.url" class="ev-ocr-item">
          <a
            v-if="isImage(item.url)"
            :href="item.url"
            target="_blank"
            rel="noopener"
            class="ev-ocr-item__thumb-link"
            title="Mở ảnh trong tab mới"
          >
            <img :src="item.url" alt="" class="ev-ocr-item__thumb" loading="lazy" @error="thumbError" />
          </a>
          <div v-else class="ev-ocr-item__thumb ev-ocr-item__thumb--doc"><i class="pi pi-file"></i></div>

          <div class="ev-ocr-item__body">
            <div class="ev-ocr-item__title">
              <template v-if="editingUrl === item.url">
                <InputText v-model="editLabel" size="small" placeholder="Nhãn (ví dụ: Toán 3 - Trang 6)" @keydown.enter="saveLabel(item)" @keydown.esc="editingUrl = ''" />
              </template>
              <template v-else>
                <span class="ev-ocr-item__label">{{ item.label || defaultLabel(item) }}</span>
                <button class="ev-ocr-icon-btn" title="Đổi nhãn" @click="startRename(item)"><i class="pi pi-pencil"></i></button>
              </template>
            </div>
            <div class="ev-ocr-item__url" :title="item.url">{{ item.url }}</div>
            <div class="ev-ocr-item__meta">
              <span class="ev-ocr-badge"><i class="pi pi-align-left"></i> {{ formatLength(item.content_length) }}</span>
              <span class="ev-ocr-badge ev-ocr-badge--muted"><i class="pi pi-clock"></i> {{ formatDate(item.updated_at) }}</span>
              <button class="ev-ocr-icon-btn" :title="previewUrl === item.url ? 'Đóng và sửa nội dung' : 'Xem / sửa nội dung'" @click="togglePreview(item)">
                <i :class="previewUrl === item.url ? 'pi pi-chevron-up' : 'pi pi-chevron-down'"></i>
              </button>
            </div>
            <div v-if="previewUrl === item.url" class="ev-ocr-editor">
              <Textarea v-model="editContent" rows="10" class="ev-ocr-editor__textarea" />
              <div class="ev-ocr-editor__footer">
                <span class="ev-ocr-editor__hint">Sửa trực tiếp nội dung OCR nếu model quét thiếu hoặc sai.</span>
                <div class="ev-row ev-row--tight">
                  <Button label="Lưu nội dung" icon="pi pi-check" size="small" :loading="savingUrl === item.url" @click="saveContent(item)" />
                  <Button label="Đóng" icon="pi pi-times" severity="secondary" text size="small" @click="closeEditor" />
                </div>
              </div>
            </div>
          </div>

          <div class="ev-ocr-item__actions">
            <Button label="Rescan" icon="pi pi-refresh" severity="secondary" outlined size="small" :loading="rescanningUrl === item.url" @click="rescan(item)" />
            <Button label="Xóa" icon="pi pi-trash" severity="danger" outlined size="small" @click="remove(item)" />
          </div>
        </div>
      </div>
      <Paginator
        v-if="filtered.length > ocrPageSize"
        :rows="ocrPageSize"
        :totalRecords="filtered.length"
        v-model:first="ocrFirst"
        class="ev-paginator"
      />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useToast } from 'primevue/usetoast';
import StatusBox from '../components/ui/StatusBox.vue';

const toast = useToast();

const items = ref([]);
const loading = ref(false);
const search = ref('');
const message = ref('');
const msgStatus = ref('info');
const previewUrl = ref('');
const editContent = ref('');
const savingUrl = ref('');
const editingUrl = ref('');
const editLabel = ref('');
const rescanningUrl = ref('');

const removeDiacritics = (s) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

const isImage = (u) => /\.(png|jpe?g|webp|gif|bmp)(\?.*)?$/i.test(u);
const filtered = computed(() => {
  const q = removeDiacritics(search.value.trim().toLowerCase());
  if (!q) return items.value;
  return items.value.filter((i) =>
    removeDiacritics((i.label || '').toLowerCase()).includes(q) ||
    removeDiacritics(i.url.toLowerCase()).includes(q)
  );
});

const ocrFirst = ref(0);
const ocrPageSize = 5;
const pagedItems = computed(() => filtered.value.slice(ocrFirst.value, ocrFirst.value + ocrPageSize));
// Reset về trang 1 khi search đổi
watch(search, () => { ocrFirst.value = 0; });

const defaultLabel = (item) => {
  try {
    const parts = new URL(item.url).pathname.split('/').filter(Boolean);
    return parts[parts.length - 1] || item.url;
  } catch {
    return item.url;
  }
};

const formatLength = (n) => {
  if (n == null) return '';
  if (n < 1000) return `${n} ký tự`;
  return `${(n / 1000).toFixed(1)}K ký tự`;
};

const formatDate = (s) => {
  if (!s) return '';
  const d = new Date(s.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const thumbError = (e) => {
  e.target.style.visibility = 'hidden';
};

const notify = (status, text) => {
  msgStatus.value = status;
  message.value = text;
};

const load = async () => {
  loading.value = true;
  try {
    const res = await fetch('/api/ocr-cache');
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Lỗi tải kho OCR (HTTP ${res.status}).`);
    items.value = Array.isArray(data) ? data : [];
  } catch (err) {
    notify('error', err.message);
  } finally {
    loading.value = false;
  }
};

const startRename = (item) => {
  editingUrl.value = item.url;
  editLabel.value = item.label || '';
};

const saveLabel = async (item) => {
  try {
    const res = await fetch(`/api/ocr-cache/${encodeURIComponent(item.url)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: editLabel.value.trim() })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Cập nhật nhãn thất bại.');
    item.label = editLabel.value.trim() || null;
    editingUrl.value = '';
    notify('success', 'Đã cập nhật nhãn.');
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Lỗi', detail: err.message, life: 5000 });
  }
};

const togglePreview = (item) => {
  if (previewUrl.value === item.url) {
    previewUrl.value = '';
  } else {
    previewUrl.value = item.url;
    editContent.value = item.content;
  }
};

const closeEditor = () => {
  previewUrl.value = '';
  editContent.value = '';
};

const saveContent = async (item) => {
  savingUrl.value = item.url;
  try {
    const res = await fetch(`/api/ocr-cache/${encodeURIComponent(item.url)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: editContent.value })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Lưu nội dung thất bại.');
    item.content = editContent.value;
    item.content_length = item.content.length;
    item.updated_at = new Date().toISOString().slice(0, 19).replace('T', ' ');
    notify('success', `Đã lưu nội dung cho "${item.label || defaultLabel(item)}".`);
    toast.add({ severity: 'success', summary: 'Đã lưu', detail: 'Nội dung OCR đã được cập nhật vào kho.', life: 3000 });
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Lỗi', detail: err.message, life: 5000 });
  } finally {
    savingUrl.value = '';
  }
};

const rescan = async (item) => {
  rescanningUrl.value = item.url;
  try {
    const res = await fetch('/api/rescan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: item.url })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Rescan thất bại.');
    item.content = data.results[0].content;
    item.content_length = item.content.length;
    item.updated_at = new Date().toISOString().slice(0, 19).replace('T', ' ');
    notify('success', `Đã rescan lại nội dung cho "${item.label || defaultLabel(item)}".`);
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Lỗi rescan', detail: err.message, life: 5000 });
  } finally {
    rescanningUrl.value = '';
  }
};

const remove = async (item) => {
  try {
    const res = await fetch(`/api/ocr-cache/${encodeURIComponent(item.url)}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Xóa thất bại.');
    items.value = items.value.filter((x) => x.url !== item.url);
    notify('success', `Đã xóa "${item.label || defaultLabel(item)}" khỏi kho OCR. Lần soạn tới ảnh này sẽ được quét lại (tốn chi phí model).`);
  } catch (err) {
    toast.add({ severity: 'error', summary: 'Lỗi', detail: err.message, life: 5000 });
  }
};

onMounted(load);
</script>
