import { useState } from 'react';
import {
  FileText,
  Mic,
  MicOff,
  Printer,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { SeniorDataset } from '../../types/care';

interface CareCompanionPanelProps {
  dataset: SeniorDataset;
  getIdToken?: () => Promise<string | null>;
}

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  onresult: ((event: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
  start: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

const SUGGESTED_PROMPTS = [
  'Explain my report',
  'Weekly health recap',
  'Doctor visit questions',
  'Upcoming visits',
];

function nowTime(): string {
  return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export function CareCompanionPanel({ dataset, getIdToken }: CareCompanionPanelProps) {
  const [tab, setTab] = useState<'chat' | 'report'>('chat');
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Namaste! Ask me to explain medical terms, recap your saved readings, or prepare doctor questions. (Educational support only.)',
      timestamp: nowTime(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const [reportPeriod, setReportPeriod] = useState<'weekly' | 'monthly'>('weekly');
  const [reportText, setReportText] = useState<string | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  const buildDeterministicMetrics = (days: number) => {
    const cutoff = Date.now() - days * 86400000;
    const recentCheckins = dataset.checkins.filter(
      (c) => new Date(c.dateKey + 'T00:00:00').getTime() >= cutoff
    );
    const recentBp = dataset.measurements.filter(
      (m) => m.parameterType === 'blood_pressure' && new Date(m.measuredAt).getTime() >= cutoff
    );
    const recentGlucose = dataset.measurements.filter(
      (m) =>
        ['fasting_glucose', 'post_meal_glucose', 'random_glucose'].includes(m.parameterType) &&
        new Date(m.measuredAt).getTime() >= cutoff
    );
    const recentLogs = dataset.medicationLogs.filter(
      (l) => new Date(l.dateKey + 'T00:00:00').getTime() >= cutoff
    );
    const taken = recentLogs.filter((l) => l.adherenceStatus === 'taken').length;
    const missed = recentLogs.filter((l) => l.adherenceStatus === 'missed').length;

    return {
      periodLabel: days === 7 ? 'Last 7 days' : 'Last 30 days',
      checkinCount: recentCheckins.length,
      avgSystolic:
        recentBp.length > 0
          ? Math.round(recentBp.reduce((s, m) => s + m.value, 0) / recentBp.length)
          : null,
      avgDiastolic:
        recentBp.length > 0 && recentBp.every((m) => typeof m.secondaryValue === 'number')
          ? Math.round(
              recentBp.reduce((s, m) => s + (m.secondaryValue || 0), 0) / recentBp.length
            )
          : null,
      avgGlucose:
        recentGlucose.length > 0
          ? Math.round(recentGlucose.reduce((s, m) => s + m.value, 0) / recentGlucose.length)
          : null,
      adherenceRate: recentLogs.length > 0 ? Math.round((taken / recentLogs.length) * 100) : null,
      missedDoses: missed,
      flaggedSymptomsCount: recentCheckins.filter((c) => c.reportedDiscomfort === 'Yes').length,
    };
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: nowTime(),
    };
    const nextHistory = [...messages, userMsg].slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
    }));
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const token = getIdToken ? await getIdToken() : null;
      const activeMedsCount = dataset.medications.filter((m) => m.status === 'active').length;
      const res = await fetch('/api/ai/companion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory,
          contextSummary: {
            conditions: dataset.profile?.medicalConditions || [],
            activeMedicationCount: activeMedsCount,
          },
        }),
      });
      const data = await res.json();
      const replyText = res.ok
        ? data.reply || 'Please try again.'
        : data?.error || 'Assistant unavailable right now.';

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: replyText,
          timestamp: nowTime(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'Connection issue. Please try again when online.',
          timestamp: nowTime(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.start();
  };

  const toggleReadAloud = (id: string, text: string) => {
    if (!('speechSynthesis' in window)) return;
    if (speakingId === id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-IN';
    utter.rate = 0.92;
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(id);
    window.speechSynthesis.speak(utter);
  };

  const handleGenerateReport = async () => {
    setReportLoading(true);
    try {
      const token = getIdToken ? await getIdToken() : null;
      const metrics = buildDeterministicMetrics(reportPeriod === 'weekly' ? 7 : 30);
      const res = await fetch('/api/ai/weekly-summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ metrics }),
      });
      const data = await res.json();
      setReportText(
        res.ok
          ? data.summary || 'Summary ready.'
          : data?.error || 'Could not generate summary.'
      );
    } catch {
      setReportText('Offline. Please reconnect to generate summary.');
    } finally {
      setReportLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#DDF5E8] text-[#147A50] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-[18px] font-bold text-[#292638] leading-tight truncate">
              AI Care Assistant
            </h1>
            <p className="text-[11px] font-semibold text-[#626273] truncate">
              Educational guide · Not medical advice
            </p>
          </div>
        </div>

        <div className="inline-flex p-0.5 rounded-xl bg-[#F0E7FA] gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`h-8 px-3 rounded-lg text-xs font-semibold ${
              tab === 'chat' ? 'bg-white text-[#7C4DAD] shadow-2xs' : 'text-[#626273]'
            }`}
          >
            Chat
          </button>
          <button
            type="button"
            onClick={() => setTab('report')}
            className={`h-8 px-3 rounded-lg text-xs font-semibold ${
              tab === 'report' ? 'bg-white text-[#7C4DAD] shadow-2xs' : 'text-[#626273]'
            }`}
          >
            Summary
          </button>
        </div>
      </div>

      {tab === 'chat' ? (
        <div className="app-card overflow-hidden flex flex-col">
          {/* Compact WhatsApp-style Message Thread */}
          <div className="p-3 space-y-2.5 max-h-[380px] overflow-y-auto bg-[#FAFAFC]">
            {messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-snug ${
                      isUser
                        ? 'bg-[#7C4DAD] text-white rounded-br-sm'
                        : 'bg-white border border-[#EAE6F2] text-[#292638] rounded-bl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-line">{m.text}</p>
                    <div
                      className={`mt-1 flex items-center justify-between gap-3 text-[10px] ${
                        isUser ? 'text-[#F0E7FA]' : 'text-[#626273]'
                      }`}
                    >
                      <span>{m.timestamp}</span>
                      {!isUser && (
                        <button
                          type="button"
                          onClick={() => toggleReadAloud(m.id, m.text)}
                          className="inline-flex items-center gap-0.5 font-semibold text-[#7C4DAD]"
                        >
                          {speakingId === m.id ? (
                            <>
                              <VolumeX className="w-3 h-3" />
                              Stop
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3 h-3" />
                              Listen
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start">
                <div className="bg-white border border-[#EAE6F2] rounded-2xl rounded-bl-sm px-3 py-2 text-xs text-[#626273]">
                  Thinking...
                </div>
              </div>
            )}
          </div>

          {/* Short Prompt Chips */}
          <div className="px-3 py-2 bg-white border-t border-[#EAE6F2] flex gap-1.5 overflow-x-auto">
            {SUGGESTED_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(q)}
                className="shrink-0 h-8 px-2.5 rounded-xl bg-[#F0E7FA] text-[11px] font-semibold text-[#7C4DAD]"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="p-2.5 bg-white border-t border-[#EAE6F2] flex items-center gap-2"
          >
            <button
              type="button"
              onClick={handleVoiceInput}
              aria-label="Voice input"
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                listening
                  ? 'bg-[#D32F2F] text-white border-[#D32F2F]'
                  : 'bg-[#FAFAFC] text-[#7C4DAD] border-[#EAE6F2]'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              className="flex-1 h-10 px-3 rounded-xl border border-[#EAE6F2] text-sm min-w-0"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send"
              className="w-10 h-10 rounded-xl bg-[#7C4DAD] text-white flex items-center justify-center shrink-0 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <div className="app-card p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[15px] font-semibold text-[#292638]">
              Printable Care Summary
            </h2>
            <div className="inline-flex p-0.5 rounded-lg bg-[#FAFAFC] border border-[#EAE6F2] gap-0.5">
              {(['weekly', 'monthly'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setReportPeriod(p)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize ${
                    reportPeriod === p ? 'bg-[#7C4DAD] text-white' : 'text-[#626273]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={reportLoading}
              onClick={handleGenerateReport}
              className="flex-1 h-10 px-4 rounded-xl bg-[#7C4DAD] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5"
            >
              <FileText className="w-4 h-4" />
              {reportLoading ? 'Preparing...' : `Generate ${reportPeriod}`}
            </button>
            {reportText && (
              <button
                type="button"
                onClick={() => window.print()}
                className="h-10 px-3.5 rounded-xl bg-[#DDF5E8] text-[#145A3C] font-semibold text-xs inline-flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                Print
              </button>
            )}
          </div>

          {reportText && (
            <div className="p-3.5 rounded-xl bg-[#FAFAFC] border border-[#EAE6F2] text-sm text-[#292638] whitespace-pre-line leading-relaxed">
              {reportText}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
