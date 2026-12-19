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

  try {
    const response = await axios.post(
      'https://api.xkiro.com/v1/fetch',
      { model: 'xkiro/web-fetch', urls: [url], max_content_tokens: 30000 },
      { headers: { Authorization: `Bearer ${XKIRO_KEY}` } }
    );
    res.json(response.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  await initDB();
  console.log(`Server running on http://localhost:${PORT}`);
});