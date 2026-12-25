import { useState } from 'react';
import { FileText, Mic, MicOff, Printer, Send, Sparkles, Volume2 } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { computePeriodSummaryMetrics } from '../../lib/careStore';
import type { SeniorDataset } from '../../types/care';

interface CareCompanionPanelProps {
  dataset: SeniorDataset;
  getIdToken?: () => Promise<string | null>;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_PROMPTS = [
  'Explain what systolic and diastolic blood pressure mean',
  'Give 4 simple eye-drop safety tips for seniors',
  'Suggest 4 questions to ask my doctor at my next check-up',
  'What are gentle daily habits for better sleep?',
];

export function CareCompanionPanel({ dataset, getIdToken }: CareCompanionPanelProps) {
  const { speakText } = useAccessibility();
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      text: 'Hello! I am Care Companion 360°, your AI health education assistant. Tap a question below, type, or use the microphone button. (I share general education only—I never diagnose or prescribe.)',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  // Voice input state (Web Speech API with manual fallback)
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  // Weekly (7d) & Monthly (30d) Care Report state
  const [reportPeriod, setReportPeriod] = useState<7 | 30>(7);
  const [reportNarrative, setReportNarrative] = useState<string | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const metrics = computePeriodSummaryMetrics(dataset, reportPeriod);

  const toggleVoiceInput = () => {
    setVoiceNote(null);
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance; webkitSpeechRecognition?: new () => SpeechRecognitionInstance })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNote('Voice typing is not supported in this browser—please type your question below.');
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setListening(true);
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
          setVoiceNote('Voice captured—review your question before tapping Ask.');
        }
        setListening(false);
      };
      recognition.onerror = () => {
        setListening(false);
        setVoiceNote('Could not capture voice—please type your question below.');
      };
      recognition.onend = () => setListening(false);
      recognition.start();
    } catch {
      setListening(false);
      setVoiceNote('Voice typing unavailable—please type your question below.');
    }
  };

  const askCompanion = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || loading) return;

    const updatedTurns: ChatTurn[] = [...turns, { role: 'user', text: trimmed }];
    setTurns(updatedTurns);
    setInput('');
    setVoiceNote(null);
    setLoading(true);

    try {
      const token = getIdToken ? await getIdToken() : null;
      const res = await fetch('/api/ai/companion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          message: trimmed,
          history: updatedTurns.slice(-6),
          contextSummary: {
            conditions: dataset.profile?.medicalConditions || [],
            activeMedicationCount: dataset.medications.filter((m) => m.status === 'active').length,
            weeklyMetrics: metrics,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Care Companion is temporarily unavailable.');
      }
      setTurns((prev) => [...prev, { role: 'assistant', text: data.reply }]);
    } catch (err) {
      setTurns((prev) => [
        ...prev,
        {
          role: 'assistant',
          text:
            err instanceof Error
              ? `${err.message} For personal medical guidance, please speak directly with your doctor.`
              : 'Care Companion is temporarily unavailable. Please consult your doctor for medical guidance.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const generateReportSummary = async () => {
    setSummaryLoading(true);
    try {
      const token = getIdToken ? await getIdToken() : null;
      const res = await fetch('/api/ai/weekly-summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ metrics }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Summary unavailable');
      setReportNarrative(data.summary);
    } catch {
      setReportNarrative(
        `Summary based on recorded data (${metrics.periodLabel}): ${metrics.checkinCount} daily check-ins recorded${
          metrics.avgSystolic ? `, average BP ${metrics.avgSystolic}/${metrics.avgDiastolic} mmHg` : ''
        }${
          metrics.adherenceRate !== null ? `, medicine adherence ${metrics.adherenceRate}%` : ''
        }. Review any missing logs with your doctor.`
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1B24]">
          Care Companion 360° &amp; Reports
        </h1>
        <p className="text-[#5B5366] text-base">
          Weekly &amp; monthly family care reports plus short, clear health education answers.
        </p>
      </div>

      {/* Deterministic Weekly & Monthly Family Care Report */}
      <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#00897B]" />
            <h2 className="font-display text-xl font-bold text-[#1F1B24]">
              {reportPeriod === 7 ? 'Weekly Care Report' : 'Monthly Care Report'} ({metrics.periodLabel})
            </h2>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setReportPeriod(7);
                setReportNarrative(null);
              }}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold border ${
                reportPeriod === 7
                  ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                  : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
              }`}
            >
              Weekly (7d)
            </button>
            <button
              type="button"
              onClick={() => {
                setReportPeriod(30);
                setReportNarrative(null);
              }}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold border ${
                reportPeriod === 30
                  ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                  : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
              }`}
            >
              Monthly (30d)
            </button>
            <button
              type="button"
              disabled={summaryLoading}
              onClick={generateReportSummary}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#EDE0F7] text-[#6A1B9A] text-xs font-semibold hover:opacity-90"
            >
              <Sparkles className="w-4 h-4" />
              {summaryLoading ? 'Preparing...' : 'AI Summary'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC] text-xs font-semibold text-[#1F1B24]"
            >
              <Printer className="w-4 h-4" />
              Print / PDF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC]">
            <p className="text-xs text-[#5B5366]">Daily Check-Ins</p>
            <p className="font-mono-num text-xl font-bold text-[#1F1B24]">{metrics.checkinCount}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC]">
            <p className="text-xs text-[#5B5366]">Avg Blood Pressure</p>
            <p className="font-mono-num text-xl font-bold text-[#6A1B9A]">
              {metrics.avgSystolic ? `${metrics.avgSystolic}/${metrics.avgDiastolic}` : 'Unavailable'}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC]">
            <p className="text-xs text-[#5B5366]">Avg Sugar</p>
            <p className="font-mono-num text-xl font-bold text-[#00897B]">
              {metrics.avgGlucose ? `${metrics.avgGlucose} mg/dL` : 'Unavailable'}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC]">
            <p className="text-xs text-[#5B5366]">Medicines Taken</p>
            <p className="font-mono-num text-xl font-bold text-[#1F1B24]">
              {metrics.adherenceRate !== null ? `${metrics.adherenceRate}%` : 'Unavailable'}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC]">
            <p className="text-xs text-[#5B5366]">Avg Sleep</p>
            <p className="font-mono-num text-lg font-bold text-[#1F1B24]">
              {metrics.avgSleepHours ? `${metrics.avgSleepHours} hrs` : 'Unavailable'}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC]">
            <p className="text-xs text-[#5B5366]">Activity Logged</p>
            <p className="font-mono-num text-lg font-bold text-[#00897B]">
              {metrics.activityMinutesTotal ? `${metrics.activityMinutesTotal} min` : '0 min'}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC]">
            <p className="text-xs text-[#5B5366]">Reports Added</p>
            <p className="font-mono-num text-lg font-bold text-[#1F1B24]">
              {metrics.documentsUploaded ?? 0}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC]">
            <p className="text-xs text-[#5B5366]">Medical Expenses</p>
            <p className="font-mono-num text-lg font-bold text-[#6A1B9A]">
              ₹{(metrics.totalExpensesInr ?? 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {reportNarrative && (
          <div className="p-4 rounded-xl bg-[#F7F2FC] border border-[#6A1B9A]/25 text-sm text-[#1F1B24] whitespace-pre-line">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-[#6A1B9A]">AI Narrative Summary</span>
              <button
                type="button"
                onClick={() => speakText(reportNarrative)}
                className="no-print inline-flex items-center gap-1 text-xs font-semibold text-[#6A1B9A]"
              >
                <Volume2 className="w-4 h-4" />
                Listen
              </button>
            </div>
            {reportNarrative}
          </div>
        )}
      </div>

      {/* Chat Interface with Voice Input */}
      <div className="no-print bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => askCompanion(prompt)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC] text-sm font-medium text-[#1F1B24] hover:bg-[#EDE0F7]/60 text-left"
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {turns.map((turn, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-2xl ${
                turn.role === 'user'
                  ? 'ml-auto max-w-lg bg-[#6A1B9A] text-white'
                  : 'max-w-2xl bg-[#FAF9F6] border border-[#E5DFEC] text-[#1F1B24]'
              }`}
            >
              <p className="text-base whitespace-pre-line leading-relaxed">{turn.text}</p>
              {turn.role === 'assistant' && (
                <button
                  type="button"
                  onClick={() => speakText(turn.text)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#6A1B9A]"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Read Aloud
                </button>
              )}
            </div>
          ))}
          {loading && (
            <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5DFEC] text-sm text-[#5B5366]">
              Care Companion 360° is thinking...
            </div>
          )}
        </div>

        {voiceNote && <p className="text-xs font-medium text-[#00897B]">{voiceNote}</p>}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askCompanion(input);
          }}
          className="flex gap-2"
        >
          <button
            type="button"
            onClick={toggleVoiceInput}
            title="Speak your question"
            aria-label="Speak your question"
            className={`min-w-[48px] min-h-[48px] rounded-xl border flex items-center justify-center shrink-0 ${
              listening
                ? 'bg-[#D32F2F] text-white border-[#D32F2F]'
                : 'bg-[#FAF9F6] text-[#6A1B9A] border-[#E5DFEC]'
            }`}
          >
            {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a simple health education question..."
            className="flex-1 min-w-0 min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="min-h-[48px] px-5 rounded-xl bg-[#6A1B9A] text-white font-semibold inline-flex items-center gap-2 hover:bg-[#53147A] disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
}
