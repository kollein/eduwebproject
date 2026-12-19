import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import { initDB, saveLessonPlan, getLessonPlans, getLessonPlan, updateLessonPlan, deleteLessonPlan, getOcrCache, upsertOcrCache, deleteOcrCache, renameOcrCache, updateOcrContent, getAllOcrCache } from './db.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const XKIRO_KEY = process.env.XKIRO_API_KEY;
const IMAGE_RE = /\.(png|jpe?g|webp|gif|bmp)(\?.*)?$/i;
const VISION_MODEL = process.env.XKIRO_VISION_MODEL || 'anthropic/claude-haiku-5.5';

const isImageUrl = (url) => IMAGE_RE.test(url);

const fetchImageContent = async (url) => {
  const prompt = 'Đây là một trang sách giáo khoa. Hãy chép lại TOÀN BỘ văn bản tiếng Việt và nội dung toán học (số liệu, bảng, biểu đồ) xuất hiện trong ảnh, giữ nguyên thứ tự từ đầu đến cuối trang. KHÔNG tóm tắt, KHÔNG bỏ sót câu hỏi hay bài tập nào.';
  const maxAttempts = 3;
  let lastError = '';

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await axios.post(
        'https://api.xkiro.com/v1/chat/completions',
        {
          model: VISION_MODEL,
          max_tokens: 8000,
          messages: [{
            role: 'user',
            content: [
              { type: 'image_url', image_url: { url } },
              { type: 'text', text: prompt }
            ]
          }]
        },
        {
          timeout: 180000,
          headers: { Authorization: `Bearer ${XKIRO_KEY}`, 'Content-Type': 'application/json' }
        }
      );

      const choice = response.data?.choices?.[0];
      const content = choice?.message?.content?.trim() || '';
      const finishReason = choice?.finish_reason || '';
      if (content) return content;
      lastError = finishReason ? `finish_reason=${finishReason}` : 'empty response';
    } catch (err) {
      lastError = err.response?.data?.error?.message || err.message;
    }
    if (attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  throw new Error(`OCR thất bại sau ${maxAttempts} lần thử: ${lastError}`);
};

const fetchUrlContent = async (url) => {
  const response = await axios.post(
    'https://api.xkiro.com/v1/fetch',
    { model: 'xkiro/web-fetch', urls: [url], max_content_tokens: 30000 },
    {
      timeout: 60000,
      headers: {
        Authorization: `Bearer ${XKIRO_KEY}`,
        'Content-Type': 'application/json'
      }
    }
  );
  const result = response.data?.results?.[0];
  const content = typeof result?.content === 'string' ? result.content.trim() : '';
  if (result?.error || !content) {
    const err = new Error(result?.error || 'empty_content');
    err.sourceError = result?.error || 'empty_content';
    throw err;
  }
  return { content, title: result?.title || new URL(url).hostname };
};

app.get('/api/lesson-plans', async (req, res) => {
  try {
    const plans = await getLessonPlans();
    res.json(plans);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/lesson-plans/:id', async (req, res) => {
  try {
    const plan = await getLessonPlan(req.params.id);
    if (!plan) return res.status(404).json({ error: 'Không tìm thấy giáo án.' });
    res.json(plan);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/lesson-plans/:id', async (req, res) => {
  try {
    const changes = await updateLessonPlan(req.params.id, req.body);
    if (!changes) return res.status(404).json({ error: 'Không tìm thấy giáo án.' });
    res.json({ message: 'Đã cập nhật giáo án' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/lesson-plans/:id', async (req, res) => {
  try {
    const changes = await deleteLessonPlan(req.params.id);
    if (!changes) return res.status(404).json({ error: 'Không tìm thấy giáo án.' });
    res.json({ message: 'Đã xóa giáo án' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/lesson-plans', async (req, res) => {
  try {
    const id = await saveLessonPlan(req.body);
    res.json({ id, message: 'Đã lưu giáo án vào cơ sở dữ liệu' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/fetch-book', async (req, res) => {
  const { url, force } = req.body;
  const sourceItems = Array.isArray(req.body.urls) && req.body.urls.length
    ? req.body.urls
    : (url ? [url] : []);
  if (!sourceItems.length) return res.status(400).json({ error: 'URL is required' });
  if (!XKIRO_KEY) {
    return res.status(500).json({ error: 'Chưa cấu hình XKIRO_API_KEY ở backend.' });
  }

  const results = [];
  const failures = [];
  const imageUrls = sourceItems.filter((u) => isImageUrl(u));

  // Lấy OCR cache cho các URL ảnh (trừ khi force rescan)
  const cache = force ? {} : await getOcrCache(imageUrls);
  const fromCache = new Set();

  for (const u of sourceItems) {
    let parsed;
    try {
      parsed = new URL(u);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('protocol');
    } catch {
      failures.push({ url: u, error: 'URL không hợp lệ' });
      continue;
    }
    try {
      if (isImageUrl(u)) {
        const cached = cache[u];
        if (cached?.content) {
          results.push({ url: u, content: cached.content, title: 'Trang sách (ảnh)', cached: true });
          fromCache.add(u);
          continue;
        }
        const content = await fetchImageContent(u);
        await upsertOcrCache(u, content, VISION_MODEL);
        results.push({ url: u, content, title: 'Trang sách (ảnh)', cached: false });
      } else {
        const r = await fetchUrlContent(u);
        await upsertOcrCache(u, r.content, 'xkiro/web-fetch');
        results.push({ url: u, content: r.content, title: r.title, cached: false });
      }
    } catch (err) {
      const upstream = err.response?.data?.error;
      const msg = typeof upstream === 'string' ? upstream : upstream?.message || err.message;
      console.error(`Fetch failed for ${u}: ${msg}`);
      // Nếu OCR mới fail nhưng vẫn còn cache cũ thì dùng cache cũ
      const fallback = await getOcrCache([u]);
      if (fallback[u]?.content) {
        results.push({ url: u, content: fallback[u].content, title: 'Trang sách (ảnh)', cached: true, stale: true });
        continue;
      }
      failures.push({ url: u, error: msg });
    }
  }

  if (!results.length) {
    const first = failures[0]?.error || 'all_failed';
    let message = 'Không đọc được nội dung từ bất kỳ nguồn nào.';
    if (/hết hạn|quota|rate/i.test(first)) message = 'API Web Fetch đã hết hạn mức hoặc đang bị giới hạn. Vui lòng thử lại sau.';
    else if (/401|unauthorized/i.test(first)) message = 'API key xKiro không hợp lệ hoặc đã hết hạn.';
    return res.status(502).json({ error: message, sourceError: first, failures });
  }

  return res.json({
    results,
    failures,
    combined: results.map((r) => `--- Nguồn: ${r.url} ---\n${r.content}`).join('\n\n')
  });
});

app.get('/api/ocr-cache', async (req, res) => {
  try {
    const rows = await getAllOcrCache();
    res.json(rows.map((r) => ({
      url: r.url,
      label: r.label || null,
      content: r.content,
      content_length: r.content.length,
      model: r.model,
      updated_at: r.updated_at
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/ocr-cache/:urlEncoded', async (req, res) => {
  try {
    const url = decodeURIComponent(req.params.urlEncoded);
    const { label, content } = req.body;
    let changed = 0;
    if (typeof content === 'string') {
      changed = await updateOcrContent(url, content);
      if (!changed) return res.status(404).json({ error: 'Không tìm thấy trong kho OCR.' });
    }
    if ('label' in req.body) {
      await renameOcrCache(url, label);
    }
    res.json({ message: 'Đã cập nhật' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/ocr-cache/:urlEncoded', async (req, res) => {
  try {
    const url = decodeURIComponent(req.params.urlEncoded);
    const changes = await deleteOcrCache(url);
    if (!changes) return res.status(404).json({ error: 'Không tìm thấy trong kho OCR.' });
    res.json({ message: 'Đã xóa khỏi kho OCR' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/rescan', async (req, res) => {
  const { url, urls } = req.body;
  const targets = Array.isArray(urls) && urls.length ? urls : (url ? [url] : []);
  if (!targets.length) return res.status(400).json({ error: 'URL is required' });
  if (!XKIRO_KEY) {
    return res.status(500).json({ error: 'Chưa cấu hình XKIRO_API_KEY ở backend.' });
  }

  const results = [];
  const failures = [];
  for (const u of targets) {
    if (!isImageUrl(u)) {
      failures.push({ url: u, error: 'Chỉ hỗ trợ rescan cho URL ảnh.' });
      continue;
    }
    try {
      const content = await fetchImageContent(u);
      await upsertOcrCache(u, content, VISION_MODEL);
      results.push({ url: u, content, title: 'Trang sách (ảnh)' });
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message;
      console.error(`Rescan failed for ${u}: ${msg}`);
      failures.push({ url: u, error: msg });
    }
  }

  if (!results.length) {
    return res.status(502).json({ error: 'Rescan thất bại cho tất cả URL.', failures });
  }
  return res.json({ results, failures });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  await initDB();
  console.log(`Server running on http://localhost:${PORT}`);
});