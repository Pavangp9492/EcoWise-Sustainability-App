
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import ecoAiRoutes from './routes/ecoAiRoutes.js';
import wasteGuideRoutes from './routes/wasteGuideRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const app = express();

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

app.use(
  cors({
    origin: [CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true
  })
);

app.use('/api/waste-guide', express.json({ limit: '7mb' }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  const hasGemini = Boolean(
    process.env.GEMINI_API_KEY &&
    !process.env.GEMINI_API_KEY.includes('your-gemini-api-key')
  );

  res.json({
    status: 'ok',
    service: 'ecowise-server',
    geminiConfigured: hasGemini
  });
});

app.use('/api/ecoai', ecoAiRoutes);
app.use('/api/waste-guide', wasteGuideRoutes);

app.use((error, _req, res, _next) => {
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Image is too large. Choose an image no larger than 3 MB.'
    });
  }

  if (error instanceof SyntaxError && error.status === 400) {
    return res.status(400).json({
      error: 'The image request could not be read. Choose the image again and retry.'
    });
  }

  return res.status(500).json({
    error: 'The request could not be processed right now.'
  });
});

export default app;
