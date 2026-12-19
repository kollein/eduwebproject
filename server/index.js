import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import { initDB, saveLessonPlan, getLessonPlans } from './db.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const XKIRO_KEY = process.env.XKIRO_API_KEY;

app.get('/api/lesson-plans', async (req, res) => {
  try {
    const plans = await getLessonPlans();
    res.json(plans);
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
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: 'URL is required' });
  if (!XKIRO_KEY) {
    return res.status(500).json({ error: 'Chưa cấu hình XKIRO_API_KEY ở backend.' });
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(url);
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return res.status(400).json({ error: 'URL phải bắt đầu bằng http:// hoặc https://' });
    }
  } catch {
    return res.status(400).json({ error: 'URL không hợp lệ.' });
  }

  try {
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
    const bookContent = typeof result?.content === 'string' ? result.content.trim() : '';
    if (result?.error || !bookContent) {
      return res.status(502).json({
        error: 'Nguồn không trả về nội dung văn bản. Hãy kiểm tra URL hoặc dùng liên kết tài liệu/PDF công khai.',
        sourceError: result?.error || 'empty_content'
      });
    }

    return res.json({
      content: bookContent,
      title: result.title || parsedUrl.hostname,
      sourceUrl: result.url || url
    });
  } catch (err) {
    const upstreamStatus = err.response?.status;
    const upstreamCode = err.response?.data?.error?.code || err.response?.data?.code;
    let status = upstreamStatus && upstreamStatus >= 400 && upstreamStatus < 600 ? upstreamStatus : 502;
    const upstreamError = err.response?.data?.error;
    let message = typeof upstreamError === 'string'
      ? upstreamError
      : upstreamError?.message || err.response?.data?.message || err.message;

    if (upstreamStatus === 401) {
      message = 'API key xKiro không hợp lệ hoặc đã hết hạn. Hãy cập nhật XKIRO_API_KEY trong file .env.';
    } else if (upstreamStatus === 502) {
      message = 'xKiro không đọc được URL này. Hãy dùng URL tài liệu/PDF công khai hoặc nguồn có nội dung văn bản.';
    } else if (upstreamStatus === 403) {
      message = 'API key không có quyền sử dụng Web Fetch.';
    } else if (upstreamStatus === 429) {
      message = 'API Web Fetch đã hết hạn mức hoặc đang bị giới hạn. Vui lòng thử lại sau.';
    } else if (err.code === 'ECONNABORTED') {
      status = 504;
      message = 'Đọc nội dung sách quá thời gian chờ.';
    }

    console.error(`Web Fetch failed (${upstreamCode || upstreamStatus || err.code || 'unknown'}) for ${parsedUrl.hostname}: ${message}`);
    return res.status(status).json({ error: message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  await initDB();
  console.log(`Server running on http://localhost:${PORT}`);
});