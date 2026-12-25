import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

const DEFAULT_MODEL = 'gemini-helium';

const ALLOWED_WEBHOOK_EVENTS = new Set([
  'registration',
  'family_invitation',
  'assistance_request',
  'appointment_reminder',
]);

const PLAN_AMOUNTS_PAISE: Record<string, number> = {
  care_plus: 29900,
  care_premium: 59900,
  family_care: 99900,
};

// Simple in-memory sliding-window rate limiter per client IP
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 30;

export function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const prev = (rateBuckets.get(clientKey) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (prev.length >= RATE_LIMIT_MAX) {
    rateBuckets.set(clientKey, prev);
    return false;
  }
  prev.push(now);
  rateBuckets.set(clientKey, prev);
  return true;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractInteractionText(interaction: unknown): string {
  if (!interaction || typeof interaction !== 'object') return '';
  const record = interaction as {
    output_text?: unknown;
    outputs?: Array<{ type?: string; text?: string }>;
  };
  if (typeof record.output_text === 'string' && record.output_text.trim()) {
    return record.output_text.trim();
  }
  if (Array.isArray(record.outputs)) {
    const joined = record.outputs
      .filter((item) => typeof item?.text === 'string')
      .map((item) => item.text!.trim())
      .filter(Boolean)
      .join('\n');
    if (joined) return joined;
  }
  return '';
}

function sanitizeShortText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

const COMPANION_SYSTEM_INSTRUCTION = `You are Care Companion 360°, the AI health education assistant for Senior Citizen Care 360° (founded by Dr. Manju T. Lalwani).

Strict safety and style rules:
1. Respond in simple, warm, respectful English suited for senior citizens and family members.
2. Keep every reply VERY SHORT and easy to read: use 3 to 4 brief bullet points (under 18 words per bullet) plus a 1-line gentle reminder if appropriate. No long paragraphs.
3. Never diagnose medical conditions, never prescribe medicines, and never tell anyone to start, stop, or change a dose.
4. Never invent measurements or claim a health score. If data is missing, say it is unavailable.
5. If the user mentions urgent warning signs (chest pain, trouble breathing, fainting, sudden weakness/slurred speech, severe eye pain, or sudden vision loss), tell them immediately to call emergency services (112 in India) or seek urgent medical care right now.
6. Stay helpful for general health education, eye-drop safety, healthy routines, and preparing questions for a doctor.`;

const WEEKLY_SUMMARY_SYSTEM_INSTRUCTION = `You are Care Companion 360° writing a short, plain-English weekly care recap for a senior citizen and their authorized family.

Strict rules:
1. Use ONLY the exact numbers provided in the input JSON. Never invent, extrapolate, or guess missing metrics. If a metric is null or unavailable, state clearly that it was not recorded this week.
2. Never assign a health score, never diagnose, and never recommend changing medicines.
3. Format cleanly as:
   - 3 short bullets summarizing what was logged this week.
   - 2 short suggested questions the senior or family can ask their doctor at the next visit.
4. Keep the entire summary concise (under 110 words) and easy to read aloud.`;

interface CompanionHistoryTurn {
  role?: string;
  text?: string;
}

export async function handleCompanionRequest(rawBody: unknown): Promise<{
  status: number;
  body: Record<string, unknown>;
}> {
  if (!rawBody || typeof rawBody !== 'object') {
    return { status: 400, body: { error: 'Invalid request body.' } };
  }

  const data = rawBody as {
    message?: unknown;
    history?: unknown;
    contextSummary?: {
      conditions?: unknown;
      activeMedicationCount?: unknown;
      weeklyMetrics?: Record<string, unknown>;
    };
  };

  const message = sanitizeShortText(data.message, 800);
  if (!message) {
    return { status: 400, body: { error: 'Please type a question first.' } };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 200,
      body: {
        reply:
          '• Care Companion AI is not connected on this server yet.\n• For everyday care, keep logging your daily check-ins, medicines, and vitals.\n• Please write down your question for your doctor at your next visit.\n• For urgent symptoms, call 112 or reach your nearest clinic right away.',
        fallback: true,
      },
    };
  }

  const historyLines: string[] = [];
  if (Array.isArray(data.history)) {
    const recent = data.history.slice(-5) as CompanionHistoryTurn[];
    for (const turn of recent) {
      const role = turn?.role === 'user' ? 'User' : 'Assistant';
      const text = sanitizeShortText(turn?.text, 400);
      if (text) historyLines.push(`${role}: ${text}`);
    }
  }

  const conditions = Array.isArray(data.contextSummary?.conditions)
    ? data.contextSummary!.conditions
        .filter((c): c is string => typeof c === 'string')
        .map((c) => sanitizeShortText(c, 60))
        .slice(0, 8)
    : [];

  const activeMeds =
    typeof data.contextSummary?.activeMedicationCount === 'number'
      ? Math.max(0, Math.min(50, Math.round(data.contextSummary.activeMedicationCount)))
      : null;

  const contextBlock = [
    conditions.length > 0 ? `Recorded conditions: ${conditions.join(', ')}` : 'Recorded conditions: none listed',
    activeMeds !== null ? `Active medicines tracked: ${activeMeds}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const promptInput = [
    `Non-diagnostic context:\n${contextBlock}`,
    historyLines.length > 0 ? `Recent conversation:\n${historyLines.join('\n')}` : '',
    `Current question: ${message}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
    const interaction = await ai.interactions.create({
      model,
      input: promptInput,
      system_instruction: COMPANION_SYSTEM_INSTRUCTION,
      store: false,
    });
    const reply = extractInteractionText(interaction);
    if (!reply) {
      return {
        status: 502,
        body: { error: 'Care Companion could not generate an answer right now. Please try again.' },
      };
    }
    return { status: 200, body: { reply } };
  } catch (error) {
    console.error('Care Companion error:', error instanceof Error ? error.message : 'unknown');
    return {
      status: 502,
      body: { error: 'Care Companion is temporarily busy. Please try again in a moment.' },
    };
  }
}

export async function handleWeeklySummaryRequest(rawBody: unknown): Promise<{
  status: number;
  body: Record<string, unknown>;
}> {
  if (!rawBody || typeof rawBody !== 'object') {
    return { status: 400, body: { error: 'Missing weekly metrics.' } };
  }

  const metrics = (rawBody as { metrics?: Record<string, unknown> }).metrics;
  if (!metrics || typeof metrics !== 'object') {
    return { status: 400, body: { error: 'Missing weekly metrics.' } };
  }

  const safeMetrics = {
    periodLabel: sanitizeShortText(metrics.periodLabel, 40) || 'Last 7 days',
    checkinCount: typeof metrics.checkinCount === 'number' ? metrics.checkinCount : 0,
    avgSystolic: typeof metrics.avgSystolic === 'number' ? metrics.avgSystolic : null,
    avgDiastolic: typeof metrics.avgDiastolic === 'number' ? metrics.avgDiastolic : null,
    avgGlucose: typeof metrics.avgGlucose === 'number' ? metrics.avgGlucose : null,
    adherenceRate: typeof metrics.adherenceRate === 'number' ? metrics.adherenceRate : null,
    missedDoses: typeof metrics.missedDoses === 'number' ? metrics.missedDoses : 0,
    flaggedSymptomsCount:
      typeof metrics.flaggedSymptomsCount === 'number' ? metrics.flaggedSymptomsCount : 0,
  };

  const deterministicFallback = [
    `• Period: ${safeMetrics.periodLabel} (${safeMetrics.checkinCount} daily check-ins recorded).`,
    safeMetrics.avgSystolic && safeMetrics.avgDiastolic
      ? `• Average blood pressure: ${safeMetrics.avgSystolic}/${safeMetrics.avgDiastolic} mmHg.`
      : '• Blood pressure average: unavailable (no readings recorded this week).',
    safeMetrics.adherenceRate !== null
      ? `• Medicine schedule logged: ${safeMetrics.adherenceRate}% taken (${safeMetrics.missedDoses} missed).`
      : '• Medicine adherence: unavailable (no doses logged yet).',
    '• Doctor question: Are my current readings and medicine timings on track?',
  ].join('\n');

  const ai = getGeminiClient();
  if (!ai) {
    return { status: 200, body: { summary: deterministicFallback, fallback: true } };
  }

  try {
    const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
    const interaction = await ai.interactions.create({
      model,
      input: `Deterministic weekly metrics JSON:\n${JSON.stringify(safeMetrics, null, 2)}`,
      system_instruction: WEEKLY_SUMMARY_SYSTEM_INSTRUCTION,
      store: false,
    });
    const summary = extractInteractionText(interaction) || deterministicFallback;
    return { status: 200, body: { summary } };
  } catch (error) {
    console.error('Weekly summary error:', error instanceof Error ? error.message : 'unknown');
    return { status: 200, body: { summary: deterministicFallback, fallback: true } };
  }
}

function getFirebaseWebApiKey(): string | null {
  if (process.env.VITE_FIREBASE_API_KEY?.trim()) {
    return process.env.VITE_FIREBASE_API_KEY.trim();
  }
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { apiKey?: string };
      if (parsed.apiKey) return parsed.apiKey;
    }
  } catch {
    // Ignore file read errors
  }
  return null;
}

async function verifyFirebaseBearerToken(authHeader?: string): Promise<string | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096) return null;

  const webApiKey = getFirebaseWebApiKey();
  if (!webApiKey) return null;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(webApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { users?: Array<{ localId?: string }> };
    return data.users?.[0]?.localId || null;
  } catch {
    return null;
  }
}

function isSafeWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith('.internal') ||
      host.endsWith('.local')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function handleMakeWebhookRequest(
  rawBody: unknown,
  authHeader?: string
): Promise<{
  status: number;
  body: Record<string, unknown>;
}> {
  const verifiedUid = await verifyFirebaseBearerToken(authHeader);
  if (!verifiedUid) {
    return {
      status: 401,
      body: {
        dispatched: false,
        statusNote: 'Sign in required for external notifications',
      },
    };
  }

  if (!rawBody || typeof rawBody !== 'object') {
    return { status: 400, body: { dispatched: false, statusNote: 'Invalid webhook payload' } };
  }

  const { eventType, payload } = rawBody as {
    eventType?: unknown;
    payload?: Record<string, unknown>;
  };

  if (typeof eventType !== 'string' || !ALLOWED_WEBHOOK_EVENTS.has(eventType)) {
    return { status: 400, body: { dispatched: false, statusNote: 'Unsupported event type' } };
  }

  const webhookUrl = process.env.MAKE_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return {
      status: 200,
      body: {
        dispatched: false,
        statusNote: 'Saved in app (external email/WhatsApp webhook not configured)',
      },
    };
  }

  if (!isSafeWebhookUrl(webhookUrl)) {
    return {
      status: 200,
      body: {
        dispatched: false,
        statusNote: 'Saved in app (external webhook URL must be a public HTTPS endpoint)',
      },
    };
  }

  const envelope = {
    eventId: crypto.randomUUID(),
    eventType,
    triggeredByUid: verifiedUid,
    occurredAt: new Date().toISOString(),
    payload: payload && typeof payload === 'object' ? payload : {},
  };

  const serialized = JSON.stringify(envelope);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const secret = process.env.MAKE_WEBHOOK_SECRET?.trim();
  if (secret) {
    headers['X-Care360-Signature'] = crypto
      .createHmac('sha256', secret)
      .update(serialized)
      .digest('hex');
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: serialized,
      signal: AbortSignal.timeout(6000),
    });

    if (!response.ok) {
      return {
        status: 200,
        body: {
          dispatched: false,
          statusNote: 'Saved in app (external webhook did not confirm delivery)',
        },
      };
    }

    return {
      status: 200,
      body: {
        dispatched: true,
        eventId: envelope.eventId,
        statusNote: 'Saved in app and sent to configured notification webhook',
      },
    };
  } catch {
    return {
      status: 200,
      body: {
        dispatched: false,
        statusNote: 'Saved in app (external notification webhook timed out)',
      },
    };
  }
}

const REPORT_EXPLAINER_SYSTEM_INSTRUCTION = `You are Care Companion 360° explaining a user-confirmed medical report summary in warm, simple English for a senior citizen and their family.

Strict rules:
1. Use ONLY the exact text and values provided by the user. Never invent or guess unreadable or missing numbers.
2. Never diagnose diseases, never interpret radiology images as a radiologist, and never recommend changing medicines or doses.
3. Format cleanly with short, easy-to-read sections:
   - Report & Date:
   - Key Recorded Values (in plain words):
   - Values Outside Printed Reference Range (if printed in input; otherwise write "Not printed in provided text"):
   - 2–3 Questions to Ask Your Doctor:
   - Limitation: Brief 1-line reminder that only your treating doctor can interpret results clinically.
4. Keep the entire explanation concise (under 180 words) and easy to read aloud.`;

export async function handleExplainReportRequest(rawBody: unknown): Promise<{
  status: number;
  body: Record<string, unknown>;
}> {
  if (!rawBody || typeof rawBody !== 'object') {
    return { status: 400, body: { error: 'Invalid report request.' } };
  }
  const data = rawBody as {
    reportTitle?: unknown;
    category?: unknown;
    examDate?: unknown;
    reportText?: unknown;
  };

  const reportTitle = sanitizeShortText(data.reportTitle, 140) || 'Medical Report';
  const category = sanitizeShortText(data.category, 60) || 'Report';
  const examDate = sanitizeShortText(data.examDate, 20) || 'Not specified';
  const reportText = sanitizeShortText(data.reportText, 3000);

  if (!reportText) {
    return { status: 400, body: { error: 'Please enter or confirm the key values printed on your report.' } };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 200,
      body: {
        explanation:
          `• Report & Date: ${reportTitle} (${category}, ${examDate}).\n` +
          `• Key Values Entered: ${reportText.slice(0, 260)}\n` +
          `• Questions for Your Doctor: Are any of these numbers outside my personal target range, and when should I repeat this test?\n` +
          `• Limitation: AI explanation service is not configured on this server yet—please review the original report with your doctor.`,
        fallback: true,
      },
    };
  }

  try {
    const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
    const interaction = await ai.interactions.create({
      model,
      input: `Report Title: ${reportTitle}\nCategory: ${category}\nExamination Date: ${examDate}\nUser-Confirmed Printed Text:\n${reportText}`,
      system_instruction: REPORT_EXPLAINER_SYSTEM_INSTRUCTION,
      store: false,
    });
    const explanation = extractInteractionText(interaction);
    if (!explanation) {
      return { status: 502, body: { error: 'Could not explain report right now. Please try again.' } };
    }
    return { status: 200, body: { explanation } };
  } catch (error) {
    console.error('Report explainer error:', error instanceof Error ? error.message : 'unknown');
    return {
      status: 502,
      body: { error: 'AI Report Explainer is temporarily busy. Please try again shortly.' },
    };
  }
}

export async function handleRazorpayOrderRequest(
  rawBody: unknown,
  authHeader?: string
): Promise<{
  status: number;
  body: Record<string, unknown>;
}> {
  const verifiedUid = await verifyFirebaseBearerToken(authHeader);
  if (!verifiedUid) {
    return { status: 401, body: { configured: false, message: 'Please sign in first.' } };
  }

  if (!rawBody || typeof rawBody !== 'object') {
    return { status: 400, body: { configured: false, message: 'Invalid plan request.' } };
  }
  const planKey = String((rawBody as { planKey?: unknown }).planKey || '');
  const amount = PLAN_AMOUNTS_PAISE[planKey];
  if (!amount) {
    return { status: 400, body: { configured: false, message: 'Unsupported membership plan.' } };
  }

  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    return {
      status: 200,
      body: {
        configured: false,
        message:
          'Razorpay test keys are not configured on this server yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your server environment variables to enable test checkout.',
      },
    };
  }

  try {
    const basic = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount,
        currency: 'INR',
        receipt: `scc360_${planKey}_${Date.now()}`,
        notes: { planKey, uid: verifiedUid },
      }),
      signal: AbortSignal.timeout(7000),
    });
    const data = (await res.json()) as { id?: string; amount?: number; currency?: string };
    if (!res.ok || !data.id) {
      return {
        status: 502,
        body: { configured: true, message: 'Razorpay could not create a test order right now.' },
      };
    }
    return {
      status: 200,
      body: {
        configured: true,
        orderId: data.id,
        amount: data.amount || amount,
        currency: data.currency || 'INR',
        keyId,
      },
    };
  } catch {
    return {
      status: 502,
      body: { configured: true, message: 'Razorpay test service timed out. Please try again.' },
    };
  }
}
