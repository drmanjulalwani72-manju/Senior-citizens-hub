import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkRateLimit,
  handleCompanionRequest,
  handleExplainReportRequest,
  handleMakeWebhookRequest,
  handleRazorpayOrderRequest,
  handleWeeklySummaryRequest,
} from './server/careAi.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'senior-citizen-care-360',
      aiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
      webhookConfigured: Boolean(process.env.MAKE_WEBHOOK_URL),
    });
  });

  app.post('/api/ai/companion', async (req: Request, res: Response) => {
    if (!checkRateLimit(`companion:${getClientKey(req)}`)) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
      return;
    }
    const result = await handleCompanionRequest(req.body);
    res.status(result.status).json(result.body);
  });

  app.post('/api/ai/weekly-summary', async (req: Request, res: Response) => {
    if (!checkRateLimit(`summary:${getClientKey(req)}`)) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
      return;
    }
    const result = await handleWeeklySummaryRequest(req.body);
    res.status(result.status).json(result.body);
  });

  app.post('/api/webhooks/make', async (req: Request, res: Response) => {
    if (!checkRateLimit(`webhook:${getClientKey(req)}`)) {
      res.status(429).json({ dispatched: false, statusNote: 'Too many notification attempts.' });
      return;
    }
    const result = await handleMakeWebhookRequest(req.body, req.headers.authorization);
    res.status(result.status).json(result.body);
  });

  app.post('/api/ai/explain-report', async (req: Request, res: Response) => {
    if (!checkRateLimit(`explain:${getClientKey(req)}`)) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
      return;
    }
    const result = await handleExplainReportRequest(req.body);
    res.status(result.status).json(result.body);
  });

  app.post('/api/payments/razorpay-order', async (req: Request, res: Response) => {
    if (!checkRateLimit(`razorpay:${getClientKey(req)}`)) {
      res.status(429).json({ message: 'Too many requests. Please wait a minute.' });
      return;
    }
    const result = await handleRazorpayOrderRequest(req.body, req.headers.authorization);
    res.status(result.status).json(result.body);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Senior Citizen Care 360° running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
