import { useState } from 'react';
import { FileText, Send, Sparkles, Volume2 } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { computeWeeklySummaryMetrics } from '../../lib/careStore';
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
      text: 'Hello! I am Care Companion 360°, your AI health education assistant. Tap any question below or ask me something in simple words. (I provide general education only—I do not diagnose or prescribe.)',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const [weeklyNarrative, setWeeklyNarrative] = useState<string | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const metrics = computeWeeklySummaryMetrics(dataset);

  const askCompanion = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || loading) return;

    const updatedTurns: ChatTurn[] = [...turns, { role: 'user', text: trimmed }];
    setTurns(updatedTurns);
    setInput('');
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

  const generateWeeklySummary = async () => {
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
      setWeeklyNarrative(data.summary);
    } catch {
      setWeeklyNarrative(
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
          Care Companion 360°
        </h1>
        <p className="text-[#5B5366] text-base">
          Short, clear health education answers—never diagnoses or prescribes.
        </p>
      </div>

      {/* Deterministic Weekly Care Summary */}
      <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#00897B]" />
            <h2 className="font-display text-xl font-bold text-[#1F1B24]">
              Weekly Care Summary ({metrics.periodLabel})
            </h2>
          </div>
          <button
            type="button"
            disabled={summaryLoading}
            onClick={generateWeeklySummary}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#EDE0F7] text-[#6A1B9A] text-sm font-semibold hover:opacity-90"
          >
            <Sparkles className="w-4 h-4" />
            {summaryLoading ? 'Preparing...' : 'Plain-English Summary'}
          </button>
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
        </div>

        {weeklyNarrative && (
          <div className="p-4 rounded-xl bg-[#F7F2FC] border border-[#6A1B9A]/25 text-sm text-[#1F1B24] whitespace-pre-line">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-[#6A1B9A]">AI Narrative Summary</span>
              <button
                type="button"
                onClick={() => speakText(weeklyNarrative)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#6A1B9A]"
              >
                <Volume2 className="w-4 h-4" />
                Listen
              </button>
            </div>
            {weeklyNarrative}
          </div>
        )}
      </div>

      {/* Chat Interface */}
      <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-5">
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

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askCompanion(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a simple health education question..."
            className="flex-1 min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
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
