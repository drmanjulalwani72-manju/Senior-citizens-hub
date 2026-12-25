import { useState } from 'react';
import {
  Brain,
  Droplets,
  Footprints,
  Lock,
  Moon,
  Plus,
  Trash2,
  Utensils,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getTodayDateKey } from '../../lib/careStore';
import type { PrivateJournalEntry, SeniorProfile, WellnessLog } from '../../types/care';

const ACTIVITIES = [
  'Walking',
  'Stretching',
  'Chair exercises',
  'Physiotherapy',
  'Yoga',
  'Breathing exercises',
  'Gardening',
  'Household activity',
];

const FUN_QUIZ = [
  {
    q: 'Which city in India is known as the "Pink City"?',
    options: ['Jaipur', 'Pune', 'Kochi'],
    answer: 'Jaipur',
  },
  {
    q: 'Which vitamin is mainly produced when skin receives gentle morning sunlight?',
    options: ['Vitamin C', 'Vitamin D', 'Vitamin K'],
    answer: 'Vitamin D',
  },
  {
    q: 'What is the national emergency telephone number across India?',
    options: ['112', '999', '411'],
    answer: '112',
  },
];

interface WellnessPanelProps {
  profile: SeniorProfile | null;
  wellnessLogs: WellnessLog[];
  privateJournal: PrivateJournalEntry[];
  isSenior: boolean;
  canEdit: boolean;
  currentUid: string;
  onAddWellnessLog: (entry: Omit<WellnessLog, 'id' | 'seniorId' | 'createdAt'>) => Promise<void>;
  onAddJournalEntry?: (
    entry: Omit<PrivateJournalEntry, 'id' | 'seniorId' | 'createdAt'>
  ) => Promise<void>;
  onDeleteJournalEntry?: (id: string) => Promise<void>;
}

export function WellnessPanel({
  profile,
  wellnessLogs,
  privateJournal,
  isSenior,
  canEdit,
  currentUid,
  onAddWellnessLog,
  onAddJournalEntry,
  onDeleteJournalEntry,
}: WellnessPanelProps) {
  const [tab, setTab] = useState<'food' | 'activity' | 'sleep' | 'mind'>('food');
  const today = getTodayDateKey();

  // Meal form
  const [mealName, setMealName] = useState('Breakfast');
  const [appetite, setAppetite] = useState('Good');
  const [mealNotes, setMealNotes] = useState('');

  // Activity form
  const [activityType, setActivityType] = useState('Walking');
  const [durationMins, setDurationMins] = useState('20');
  const [discomfort, setDiscomfort] = useState(false);

  // Sleep form
  const [sleepHours, setSleepHours] = useState('7');
  const [sleepQuality, setSleepQuality] = useState('Restful');
  const [sleepNotes, setSleepNotes] = useState('');

  // Private journal form
  const [journalMood, setJournalMood] = useState('Grateful');
  const [gratitude, setGratitude] = useState('');
  const [journalText, setJournalText] = useState('');

  // Fun memory quiz
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizChoice, setQuizChoice] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);

  const todayWaterMl = wellnessLogs
    .filter((l) => l.logType === 'hydration' && l.dateKey === today)
    .reduce((sum, l) => sum + (l.numericValue || 0), 0);

  const targetMl = profile?.fluidRestricted ? null : profile?.hydrationTargetMl || 2000;

  const sleepLogs = wellnessLogs.filter((l) => l.logType === 'sleep').slice(0, 7).reverse();
  const sleepChartData = sleepLogs.map((s) => ({
    day: s.dateKey.slice(5),
    hours: s.numericValue || 0,
  }));

  const addWaterGlass = async (ml: number) => {
    setBusy(true);
    try {
      await onAddWellnessLog({
        logType: 'hydration',
        dateKey: today,
        title: `Water (+${ml} ml)`,
        numericValue: ml,
        unit: 'ml',
        recordedByUid: currentUid,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onAddWellnessLog({
        logType: 'nutrition',
        dateKey: today,
        title: mealName,
        quality: appetite,
        notes: mealNotes.trim() || undefined,
        recordedByUid: currentUid,
      });
      setMealNotes('');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onAddWellnessLog({
        logType: 'activity',
        dateKey: today,
        title: activityType,
        numericValue: Math.max(1, Number(durationMins) || 15),
        unit: 'min',
        discomfortReported: discomfort,
        recordedByUid: currentUid,
      });
      setDiscomfort(false);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSleep = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onAddWellnessLog({
        logType: 'sleep',
        dateKey: today,
        title: `Sleep (${sleepQuality})`,
        numericValue: Math.max(0, Math.min(24, Number(sleepHours) || 7)),
        unit: 'hrs',
        quality: sleepQuality,
        notes: sleepNotes.trim() || undefined,
        recordedByUid: currentUid,
      });
      setSleepNotes('');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddJournalEntry || !journalText.trim()) return;
    setBusy(true);
    try {
      await onAddJournalEntry({
        dateKey: today,
        moodLabel: journalMood,
        gratitudeNote: gratitude.trim() || undefined,
        entryText: journalText.trim(),
      });
      setGratitude('');
      setJournalText('');
    } finally {
      setBusy(false);
    }
  };

  const quizItem = FUN_QUIZ[quizIndex % FUN_QUIZ.length];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1B24]">
          Daily Wellness
        </h1>
        <p className="text-[#5B5366] text-base">
          Simple tracking for food, water, gentle movement, sleep, and peace of mind.
        </p>
      </div>

      {/* 4 Clean Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'food' as const, label: 'Food & Water', icon: Utensils },
          { key: 'activity' as const, label: 'Activity', icon: Footprints },
          { key: 'sleep' as const, label: 'Sleep Diary', icon: Moon },
          { key: 'mind' as const, label: isSenior ? 'Mind & Private Journal' : 'Mind & Quiz', icon: Brain },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-2 min-h-[46px] px-4 rounded-xl text-sm font-semibold border ${
                tab === item.key
                  ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                  : 'bg-white text-[#1F1B24] border-[#E5DFEC]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Food & Hydration */}
      {tab === 'food' && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Droplets className="w-5 h-5 text-[#00897B]" />
              <h2 className="font-display text-xl font-bold text-[#1F1B24]">Today&apos;s Water</h2>
            </div>

            <p className="font-mono-num text-3xl font-bold text-[#00897B]">
              {todayWaterMl} ml
              {targetMl !== null && (
                <span className="text-base font-normal text-[#5B5366]"> / {targetMl} ml</span>
              )}
            </p>

            {profile?.fluidRestricted ? (
              <p className="text-xs text-[#8D6E00] bg-[#FFF8E1] p-3 rounded-xl">
                Doctor-advised fluid limit is enabled in Settings—follow your doctor&apos;s exact daily limit.
              </p>
            ) : (
              <p className="text-xs text-[#5B5366]">
                Note: If your doctor has advised a fluid limit (heart or kidney care), follow their guidance instead.
              </p>
            )}

            {canEdit && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => addWaterGlass(250)}
                  className="min-h-[48px] px-4 rounded-xl bg-[#00897B] text-white font-semibold text-sm hover:opacity-95"
                >
                  + 1 Glass (250 ml)
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => addWaterGlass(150)}
                  className="min-h-[48px] px-4 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC] text-[#1F1B24] font-semibold text-sm"
                >
                  + Small Cup (150 ml)
                </button>
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#1F1B24]">Log a Meal</h2>
            {canEdit ? (
              <form onSubmit={handleSaveMeal} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={mealName}
                    onChange={(e) => setMealName(e.target.value)}
                    className="min-h-[46px] px-3 rounded-xl border border-[#E5DFEC] bg-white text-sm"
                  >
                    <option value="Breakfast">Breakfast</option>
                    <option value="Lunch">Lunch</option>
                    <option value="Evening Snack">Evening Snack</option>
                    <option value="Dinner">Dinner</option>
                  </select>
                  <select
                    value={appetite}
                    onChange={(e) => setAppetite(e.target.value)}
                    className="min-h-[46px] px-3 rounded-xl border border-[#E5DFEC] bg-white text-sm"
                  >
                    <option value="Good">Appetite: Good</option>
                    <option value="Light">Appetite: Light</option>
                    <option value="Low">Appetite: Low</option>
                  </select>
                </div>
                <input
                  type="text"
                  value={mealNotes}
                  onChange={(e) => setMealNotes(e.target.value)}
                  placeholder="Optional note (e.g. Dal, roti, fruit)"
                  className="w-full min-h-[46px] px-4 rounded-xl border border-[#E5DFEC] text-sm"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[46px] px-5 rounded-xl bg-[#6A1B9A] text-white font-semibold text-sm"
                >
                  Save Meal
                </button>
              </form>
            ) : (
              <p className="text-sm text-[#5B5366]">View-only access.</p>
            )}

            <div className="pt-2 border-t border-[#E5DFEC] space-y-2">
              {wellnessLogs
                .filter((l) => l.logType === 'nutrition')
                .slice(0, 4)
                .map((m) => (
                  <div key={m.id} className="text-sm flex justify-between">
                    <span className="font-medium text-[#1F1B24]">
                      {m.title} ({m.quality || 'Logged'})
                    </span>
                    <span className="font-mono-num text-xs text-[#5B5366]">{m.dateKey}</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Activity & Mobility */}
      {tab === 'activity' && (
        <div className="space-y-5">
          {canEdit && (
            <form
              onSubmit={handleSaveActivity}
              className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-display text-xl font-bold text-[#1F1B24]">Log Gentle Movement</h2>
              <div className="flex flex-wrap gap-2">
                {ACTIVITIES.map((act) => (
                  <button
                    key={act}
                    type="button"
                    onClick={() => setActivityType(act)}
                    className={`min-h-[42px] px-3.5 rounded-xl border text-sm font-medium ${
                      activityType === act
                        ? 'bg-[#00897B] text-white border-[#00897B]'
                        : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
                    }`}
                  >
                    {act}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5B5366] mb-1">
                    Duration (minutes)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={durationMins}
                    onChange={(e) => setDurationMins(e.target.value)}
                    className="w-28 min-h-[46px] px-3 rounded-xl border border-[#E5DFEC] font-mono-num"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-[#1F1B24] pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={discomfort}
                    onChange={(e) => setDiscomfort(e.target.checked)}
                    className="w-4 h-4 accent-[#D32F2F]"
                  />
                  Felt mild discomfort or pain
                </label>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[46px] px-6 rounded-xl bg-[#6A1B9A] text-white font-semibold text-sm"
              >
                Save Activity
              </button>
            </form>
          )}

          <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#1F1B24]">Recent Activities</h2>
            {wellnessLogs.filter((l) => l.logType === 'activity').length === 0 ? (
              <p className="text-sm text-[#5B5366]">No activities logged yet.</p>
            ) : (
              wellnessLogs
                .filter((l) => l.logType === 'activity')
                .slice(0, 8)
                .map((act) => (
                  <div
                    key={act.id}
                    className="flex items-center justify-between py-2 border-b last:border-b-0 border-[#E5DFEC]"
                  >
                    <div>
                      <p className="font-semibold text-[#1F1B24]">
                        {act.title} · <span className="font-mono-num">{act.numericValue} min</span>
                      </p>
                      {act.discomfortReported && (
                        <p className="text-xs text-[#D32F2F]">Discomfort noted — mention to doctor</p>
                      )}
                    </div>
                    <span className="font-mono-num text-xs text-[#5B5366]">{act.dateKey}</span>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Sleep Diary */}
      {tab === 'sleep' && (
        <div className="grid md:grid-cols-2 gap-6">
          {canEdit && (
            <form
              onSubmit={handleSaveSleep}
              className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-display text-xl font-bold text-[#1F1B24]">Log Last Night&apos;s Sleep</h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Total Hours</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="24"
                    value={sleepHours}
                    onChange={(e) => setSleepHours(e.target.value)}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#E5DFEC] font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Sleep Quality</label>
                  <select
                    value={sleepQuality}
                    onChange={(e) => setSleepQuality(e.target.value)}
                    className="w-full min-h-[46px] px-3 rounded-xl border border-[#E5DFEC] bg-white"
                  >
                    <option value="Restful">Restful</option>
                    <option value="Fair">Fair</option>
                    <option value="Disturbed">Disturbed</option>
                  </select>
                </div>
              </div>
              <input
                type="text"
                value={sleepNotes}
                onChange={(e) => setSleepNotes(e.target.value)}
                placeholder="Optional note (e.g. Woke up once, 30 min afternoon nap)"
                className="w-full min-h-[46px] px-4 rounded-xl border border-[#E5DFEC] text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="min-h-[46px] px-6 rounded-xl bg-[#6A1B9A] text-white font-semibold text-sm"
              >
                Save Sleep Log
              </button>
            </form>
          )}

          <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#1F1B24]">Recent Sleep Trend</h2>
            {sleepChartData.length === 0 ? (
              <p className="text-sm text-[#5B5366]">No sleep logs recorded yet.</p>
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sleepChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DFEC" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 12]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="hours" name="Hours slept" fill="#6A1B9A" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Mind, Private Journal & Fun Quiz */}
      {tab === 'mind' && (
        <div className="space-y-6">
          {/* Private Journal — STRICTLY Senior Citizen Only */}
          {isSenior && onAddJournalEntry && (
            <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-[#6A1B9A]" />
                <h2 className="font-display text-xl font-bold text-[#1F1B24]">
                  Private Gratitude &amp; Thought Journal
                </h2>
              </div>
              <p className="text-xs text-[#00897B] font-medium">
                100% private to you—never shared with family members.
              </p>

              <form onSubmit={handleSaveJournal} className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {['Grateful', 'Peaceful', 'Happy', 'Reflective', 'Tired'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setJournalMood(m)}
                      className={`min-h-[40px] px-3.5 rounded-xl border text-sm font-medium ${
                        journalMood === m
                          ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                          : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={gratitude}
                  onChange={(e) => setGratitude(e.target.value)}
                  placeholder="One good thing today (optional)"
                  className="w-full min-h-[46px] px-4 rounded-xl border border-[#E5DFEC] text-sm"
                />
                <textarea
                  rows={3}
                  required
                  value={journalText}
                  onChange={(e) => setJournalText(e.target.value)}
                  placeholder="Write a short private note for yourself..."
                  className="w-full p-3.5 rounded-xl border border-[#E5DFEC] text-sm"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#6A1B9A] text-white font-semibold text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Save Private Entry
                </button>
              </form>

              {privateJournal.length > 0 && (
                <div className="pt-4 border-t border-[#E5DFEC] space-y-3">
                  {privateJournal.slice(0, 5).map((entry) => (
                    <div
                      key={entry.id}
                      className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC] flex justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#6A1B9A]">
                          {entry.dateKey} · {entry.moodLabel}
                        </p>
                        {entry.gratitudeNote && (
                          <p className="text-sm font-medium text-[#00897B] mt-0.5">
                            Grateful for: {entry.gratitudeNote}
                          </p>
                        )}
                        <p className="text-sm text-[#1F1B24] mt-1">{entry.entryText}</p>
                      </div>
                      {onDeleteJournalEntry && (
                        <button
                          type="button"
                          onClick={() => onDeleteJournalEntry(entry.id)}
                          aria-label="Delete journal entry"
                          className="text-[#5B5366] hover:text-[#D32F2F] self-start p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Lighthearted Daily Quiz */}
          <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#1F1B24]">
              Daily Light Quiz (For Fun &amp; Engagement)
            </h2>
            <p className="text-base font-medium text-[#1F1B24]">{quizItem.q}</p>
            <div className="flex flex-wrap gap-2">
              {quizItem.options.map((opt) => {
                const selected = quizChoice === opt;
                const correct = opt === quizItem.answer;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setQuizChoice(opt)}
                    className={`min-h-[46px] px-5 rounded-xl border text-sm font-semibold ${
                      selected
                        ? correct
                          ? 'bg-[#00897B] text-white border-[#00897B]'
                          : 'bg-[#D32F2F] text-white border-[#D32F2F]'
                        : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {quizChoice && (
              <div className="flex items-center justify-between gap-3 pt-2">
                <p className="text-sm font-medium text-[#00897B]">
                  {quizChoice === quizItem.answer
                    ? 'Well done! That is correct.'
                    : `Good try! The answer is ${quizItem.answer}.`}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuizChoice(null);
                    setQuizIndex((i) => i + 1);
                  }}
                  className="text-sm font-semibold text-[#6A1B9A] hover:underline"
                >
                  Next Question →
                </button>
              </div>
            )}
            <p className="text-xs text-[#5B5366]">
              For enjoyment only—not a medical or memory test. If you ever feel persistently low or distressed, please speak with your doctor or family.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
