import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDB, saveLessonPlan, getLessonPlans, getLessonPlan, updateLessonPlan, deleteLessonPlan, getOcrCache, upsertOcrCache, deleteOcrCache, renameOcrCache, updateOcrContent, getAllOcrCache, savePracticeSet, getPracticeSets, getPracticeSet, updatePracticeSet, deletePracticeSet } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATES_DIR = path.join(__dirname, '..', 'src', 'lesson_plan_templates');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const XKIRO_KEY = process.env.XKIRO_API_KEY;
const PLAN_MODEL = process.env.XKIRO_PLAN_MODEL || 'openai/gpt-6-luna';
const IMAGE_RE = /\.(png|jpe?g|webp|gif|bmp)(\?.*)?$/i;
const VISION_MODEL = process.env.XKIRO_VISION_MODEL || 'anthropic/claude-haiku-5.5';

const listPlanTemplates = () => {
  try {
    return fs.readdirSync(TEMPLATES_DIR)
      .filter((f) => f.endsWith('.md'))
      .map((f) => {
        const content = fs.readFileSync(path.join(TEMPLATES_DIR, f), 'utf-8');
        return { id: f.replace(/\.md$/, ''), file: f, content };
      });
  } catch {
    return [];
  }
};

const getPlanTemplate = (id) =>
  listPlanTemplates().find((t) => t.id === id) || null;

const SUBJECT_GUIDES = {
  'Toán': 'Là môn Toán tiểu học: trình bày các ví dụ với số liệu cụ thể, dùng bảng (hàng trăm/chục/đơn vị khi phù hợp), bài tập luyện tập có đáp án, sử dụng ký hiệu toán học chuẩn (> < =, +, −, ×, :).',
  'Tiếng Việt': 'Là môn Tiếng Việt: tách rõ hoạt động Đọc / Viết / Nói và Nghe, nêu đoạn văn hoặc bài đọc mẫu ngắn phù hợp lứa tuổi, từ khóa cần dạy, câu hỏi đọc hiểu.',
  'Tiếng Anh': 'Là môn Ngoại ngữ: cấu trúc theo warm-up – presentation – practice – production, từ vựng + mẫu câu cụ thể, hoạt động nghe-nói là trọng tâm, dùng hình ảnh/trò chơi ngôn ngữ.',
  'Khoa học': 'Là môn Khoa học: nêu thí nghiệm/quan sát cụ thể, ghi nhớ an toàn, bảng ghi kết quả quan sát.',
  'Lịch sử và Địa lí': 'Là môn Lịch sử và Địa lí: nêu mốc thời gian/nơi cụ thể, hoạt động quan sát tranh bản đồ, kể chuyện lịch sử sinh động.',
  'Đạo đức': 'Là môn Đạo đức: dùng tình huống có vấn đề (scenario) gần gũi học sinh, hoạt động đóng vai, liên hệ bản thân cụ thể.'
};

const buildPlanPrompt = ({ templateContent, templateId, level, grade, subject, lessonName, duration, goal, content, ocrContent }) => {
  const subjectGuide = SUBJECT_GUIDES[subject] || `Là môn ${subject}: điều chỉnh hoạt động và học liệu phù hợp đặc thù môn học.`;
  const today = new Date().toLocaleDateString('vi-VN');

  return `Bạn là chuyên gia soạn giáo án tiểu học Việt Nam theo chương trình GDPT 2018. Hãy soạn KẾ HOẠCH BÀI DẠY hoàn chỉnh, chuyên nghiệp bằng tiếng Việt.

## THÔNG TIN BÀI HỌC
- Cấp học: ${level}
- Lớp: ${grade}
- Môn học: ${subject}
- Tên bài học: ${lessonName}
- Số tiết: ${duration}
- Yêu cầu cần đạt (theo chương trình): ${goal || '(tự xác định phù hợp chương trình)'}
- Nội dung trọng tâm giáo viên ghi chú: ${content || '(không có)'}
- Ngày soạn: ${today}

## NỘI DUNG TRANG SÁCH GIÁO KHOA ĐÃ QUÉT (OCR)
Đây là nội dung thật của bài học từ SGK — CỐT LÕI để xây dựng hoạt động, bài tập, ví dụ. Tận dụng tối đa các bài tập, số liệu, câu hỏi có trong đó:
"""
${ocrContent || '(không có nội dung sách — hãy soạn dựa trên chương trình chuẩn)'}
"""

## ĐẶC THÙ MÔN HỌC (phải tuân theo)
${subjectGuide}

## TEMPLATE BẮT BUỘC (id: ${templateId})
Soạn giáo án theo ĐÚNG cấu trúc, thứ tự mục, cách đánh số và các cột bảng của template này. Thay mọi placeholder [${'['}...] bằng nội dung cụ thể của bài học — KHÔNG để lại placeholder nào. KHÔNG thêm/bớt mục lớn so với template:
"""
${templateContent}
"""

## QUY TẮC SẢN XUẤT
1. Xuất nội dung thuần dạng Markdown duy nhất (bắt đầu bằng "# KẾ HOẠCH BÀI DẠY"), không giải thích thêm, không đóng gói trong code block.
2. Hoạt động dạy học phải cụ thể đến mức giáo viên đọc là dạy được ngay: câu hỏi dẫn dắt viết nguyên văn, bài tập luyện tập lấy từ/bám sát SGK đã quét (ghi rõ "Bài N" của SGK), có đáp án gợi ý cho bài tập.
3. Phân bổ thời lượng hợp lý trong ${duration}.
4. Năng lực chung (tự chủ, giao tiếp hợp tác, giải quyết vấn đề) và phẩm chất phải viết biểu hiện cụ thể gắn với bài học này, không viết chung chung.
5. Với bảng trong template: giữ nguyên cú pháp bảng Markdown của template.
6. Mục "Điều chỉnh sau bài dạy" để trống dạng gợi ý (vì là mục ghi sau khi dạy).`;
};

const callPlanModel = async (prompt) => {
  const response = await axios.post(
    'https://api.xkiro.com/v1/chat/completions',
    {
      model: PLAN_MODEL,
      max_tokens: 8000,
      messages: [{ role: 'user', content: prompt }]
    },
    {
      timeout: 300000,
      headers: { Authorization: `Bearer ${XKIRO_KEY}`, 'Content-Type': 'application/json' }
    }
  );
  const content = response.data?.choices?.[0]?.message?.content?.trim() || '';
  if (!content) throw new Error('Model không trả về nội dung giáo án.');
  return content;
};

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

app.get('/api/practice-sets', async (req, res) => {
  try { res.json(await getPracticeSets()); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/practice-sets/:id', async (req, res) => {
  try {
    const item = await getPracticeSet(req.params.id);
    if (!item) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });
    res.json(item);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/practice-sets/:id', async (req, res) => {
  try {
    const changed = await updatePracticeSet(req.params.id, req.body);
    if (!changed) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });
    res.json({ message: 'Đã cập nhật bài tập' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/practice-sets/:id', async (req, res) => {
  try {
    const changed = await deletePracticeSet(req.params.id);
    if (!changed) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });
    res.json({ message: 'Đã xóa bài tập' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/generate-practice', async (req, res) => {
  const { level, grade, subject, lessonName, ocrContent } = req.body;
  if (!lessonName || !ocrContent) return res.status(400).json({ error: 'Thiếu tên bài học hoặc nội dung OCR.' });
  try {
    const prompt = `Bạn là giáo viên ${subject || ''} tiểu học Việt Nam. Hãy tạo một phiếu bài tập hoàn chỉnh bằng tiếng Việt cho lớp ${grade || ''}, bài "${lessonName}". Dựa sát vào nội dung SGK OCR dưới đây, nhưng sáng tạo thêm bài tập phù hợp.\n\nNỘI DUNG OCR:\n${ocrContent}\n\nYÊU CẦU: Viết bằng chữ tự nhiên, dễ đọc cho giáo viên và học sinh. Không dùng LaTeX, không dùng ký hiệu $...$, \\( ... \\), \\[ ... \\], \\dfrac, \\text hoặc mã HTML. Không dùng code fence Markdown và không chèn ký tự ngoặc đặc biệt không cần thiết. Phép tính viết dạng văn bản bình thường, ví dụ "50 + 40 = ...", phân số viết "1/12". Xuất Markdown đơn giản; có tiêu đề, họ tên/lớp/ngày, hướng dẫn ngắn; 8-12 câu/bài tập đa dạng từ nhận biết đến vận dụng; câu hỏi cụ thể, không để placeholder; không đưa đáp án vào phần học sinh làm; cuối cùng thêm mục "ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM" riêng cho giáo viên. Điều chỉnh theo đặc thù môn ${subject || ''}.`;
    const generated = (await callPlanModel(prompt))
      .replace(/^\s*```(?:markdown|md|text)?\s*\n?/i, '')
      .replace(/\n?\s*```\s*$/i, '')
      .trim();
    const id = await savePracticeSet({
      level, grade, subject, lesson_name: lessonName,
      source_urls: JSON.stringify(req.body.sourceUrls || []),
      generated_content: generated
    });
    res.json({ generated, model: PLAN_MODEL, id });
  } catch (err) {
    const msg = err.response?.data?.error?.message || err.message;
    res.status(502).json({ error: `Tạo bài tập bằng AI thất bại: ${msg}` });
  }
});

app.get('/api/lesson-plan-templates', (req, res) => {
  const templates = listPlanTemplates().map((t) => ({ id: t.id, file: t.file }));
  res.json(templates);
});

app.post('/api/generate-lesson-plan', async (req, res) => {
  const { template, level, grade, subject, lessonName, duration, goal, content, ocrContent } = req.body;
  if (!template || !lessonName) {
    return res.status(400).json({ error: 'Thiếu template hoặc tên bài học.' });
  }
  const tpl = getPlanTemplate(template);
  if (!tpl) return res.status(400).json({ error: `Không tìm thấy template "${template}".` });
  if (!XKIRO_KEY) return res.status(500).json({ error: 'Chưa cấu hình XKIRO_API_KEY ở backend.' });

  try {
    const prompt = buildPlanPrompt({
      templateContent: tpl.content,
      templateId: tpl.id,
      level: level || 'primary',
      grade: grade || '',
      subject: subject || '',
      lessonName,
      duration: duration || '1 tiết',
      goal,
      content,
      ocrContent
    });
    const generated = await callPlanModel(prompt);
    res.json({ generated, model: PLAN_MODEL, template: tpl.id });
  } catch (err) {
    const msg = err.response?.data?.error?.message || err.message;
    console.error(`Plan generation failed: ${msg}`);
    res.status(502).json({ error: `Soạn giáo án bằng AI thất bại: ${msg}` });
  }
});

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