import { checkRateLimit, handleRazorpayOrderRequest } from '../../server/careAi.js';

interface VercelRequest {
  method?: string;
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ message: 'Method not allowed' });
    return;
  }
  const forwarded = req.headers['x-forwarded-for'];
  const clientIp =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.socket?.remoteAddress || 'unknown';
  if (!checkRateLimit(`razorpay:${clientIp}`)) {
    res.status(429).json({ message: 'Too many requests. Please wait a minute.' });
    return;
  }
  const authHeader =
    typeof req.headers.authorization === 'string' ? req.headers.authorization : undefined;
  const result = await handleRazorpayOrderRequest(req.body, authHeader);
  res.status(result.status).json(result.body);
}
