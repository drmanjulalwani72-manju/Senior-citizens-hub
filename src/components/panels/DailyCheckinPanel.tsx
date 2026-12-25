import { useState } from 'react';
import { CheckCircle2, HeartPulse, Volume2 } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { getTodayDateKey } from '../../lib/careStore';
import type { DailyCheckin } from '../../types/care';

interface DailyCheckinPanelProps {
  checkins: DailyCheckin[];
  canEdit: boolean;
  onSaveCheckin: (entry: Omit<DailyCheckin, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  currentUid: string;
}

const MOOD_OPTIONS: DailyCheckin['mood'][] = [
  'Very good',
  'Good',
  'Average',
  'Not feeling well',
  'Need assistance',
];

export function DailyCheckinPanel({
  checkins,
  canEdit,
  onSaveCheckin,
  currentUid,
}: DailyCheckinPanelProps) {
  const { speakText } = useAccessibility();
  const todayKey = getTodayDateKey();
  const todayEntry = checkins.find((c) => c.dateKey === todayKey);

  const [mood, setMood] = useState<DailyCheckin['mood']>(todayEntry?.mood || 'Good');
  const [sleepQuality, setSleepQuality] = useState<DailyCheckin['sleepQuality']>(
    todayEntry?.sleepQuality || 'Yes'
  );
  const [medicationStatus, setMedicationStatus] = useState<DailyCheckin['medicationStatus']>(
    todayEntry?.medicationStatus || 'Yes'
  );
  const [mealStatus, setMealStatus] = useState<DailyCheckin['mealStatus']>(
    todayEntry?.mealStatus || 'Yes'
  );
  const [reportedDiscomfort, setReportedDiscomfort] = useState<DailyCheckin['reportedDiscomfort']>(
    todayEntry?.reportedDiscomfort || 'No'
  );
  const [assistanceRequested, setAssistanceRequested] = useState<boolean>(
    todayEntry?.assistanceRequested || false
  );
  const [notes, setNotes] = useState(todayEntry?.notes || '');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleSubmit = async () => {
    setSaving(true);
    setSavedNotice(null);
    try {
      const needsHelp = assistanceRequested || mood === 'Need assistance';
      await onSaveCheckin({
        dateKey: todayKey,
        mood,
        sleepQuality,
        medicationStatus,
        mealStatus,
        reportedDiscomfort,
        assistanceRequested: needsHelp,
        notes: notes.trim() || undefined,
        submittedByUid: currentUid,
      });
      setSavedNotice(
        needsHelp
          ? 'Check-in saved and family assistance alert recorded.'
          : 'Today’s wellbeing check-in is saved.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1B24]">
            Daily Check-In
          </h1>
          <p className="text-[#5B5366] text-base">Six quick taps to record how today feels.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            speakText(
              'Daily Check-In. Tap how you are feeling today, how you slept, if you took your medicines, had your meals, and if you want family to call you.'
            )
          }
          className="inline-flex items-center gap-2 min-h-[46px] px-4 rounded-xl bg-white border border-[#E5DFEC] text-sm font-semibold text-[#1F1B24] hover:bg-[#F7F2FC]"
        >
          <Volume2 className="w-4 h-4 text-[#6A1B9A]" />
          Read Aloud
        </button>
      </div>

      {savedNotice && (
        <div className="p-4 rounded-xl bg-[#E8F5E9] border border-[#00897B]/30 text-[#0B4F46] flex items-center gap-3 font-medium">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {canEdit ? (
        <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-6">
          {/* Q1 */}
          <div>
            <p className="font-display font-semibold text-lg text-[#1F1B24] mb-3">
              1. How are you feeling today?
            </p>
            <div className="flex flex-wrap gap-2.5">
              {MOOD_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setMood(opt);
                    if (opt === 'Need assistance') setAssistanceRequested(true);
                  }}
                  className={`min-h-[48px] px-5 rounded-xl border text-base font-medium transition-colors ${
                    mood === opt
                      ? opt === 'Need assistance'
                        ? 'bg-[#D32F2F] text-white border-[#D32F2F]'
                        : 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                      : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC] hover:bg-[#EDE0F7]/50'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Q2 & Q3 */}
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <p className="font-display font-semibold text-lg text-[#1F1B24] mb-3">
                2. Did you sleep well?
              </p>
              <div className="flex flex-wrap gap-2">
                {(['Yes', 'Partially', 'No'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSleepQuality(opt)}
                    className={`min-h-[48px] px-5 rounded-xl border text-base font-medium ${
                      sleepQuality === opt
                        ? 'bg-[#00897B] text-white border-[#00897B]'
                        : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="font-display font-semibold text-lg text-[#1F1B24] mb-3">
                3. Taken prescribed medicines?
              </p>
              <div className="flex flex-wrap gap-2">
                {(['Yes', 'Some', 'Not yet', 'Not applicable'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setMedicationStatus(opt)}
                    className={`min-h-[48px] px-4 rounded-xl border text-base font-medium ${
                      medicationStatus === opt
                        ? 'bg-[#00897B] text-white border-[#00897B]'
                        : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Q4 & Q5 */}
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <p className="font-display font-semibold text-lg text-[#1F1B24] mb-3">
                4. Have you eaten your meals?
              </p>
              <div className="flex flex-wrap gap-2">
                {(['Yes', 'Partially', 'Not yet'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setMealStatus(opt)}
                    className={`min-h-[48px] px-5 rounded-xl border text-base font-medium ${
                      mealStatus === opt
                        ? 'bg-[#00897B] text-white border-[#00897B]'
                        : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="font-display font-semibold text-lg text-[#1F1B24] mb-3">
                5. Any new discomfort?
              </p>
              <div className="flex flex-wrap gap-2">
                {(['No', 'Yes', 'Prefer not to answer'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setReportedDiscomfort(opt)}
                    className={`min-h-[48px] px-4 rounded-xl border text-base font-medium ${
                      reportedDiscomfort === opt
                        ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                        : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Q6 */}
          <div>
            <p className="font-display font-semibold text-lg text-[#1F1B24] mb-3">
              6. Would you like a family member to call you?
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setAssistanceRequested(false)}
                className={`min-h-[48px] px-6 rounded-xl border text-base font-medium ${
                  !assistanceRequested
                    ? 'bg-[#00897B] text-white border-[#00897B]'
                    : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
                }`}
              >
                No, I am fine
              </button>
              <button
                type="button"
                onClick={() => setAssistanceRequested(true)}
                className={`min-h-[48px] px-6 rounded-xl border text-base font-medium ${
                  assistanceRequested
                    ? 'bg-[#D32F2F] text-white border-[#D32F2F]'
                    : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
                }`}
              >
                Yes, please call me
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#5B5366] mb-1.5">
              Optional short note
            </label>
            <input
              type="text"
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Went for a short morning walk"
              className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSubmit}
            className="w-full sm:w-auto min-h-[52px] px-8 rounded-xl bg-[#6A1B9A] text-white font-semibold text-base hover:bg-[#53147A] disabled:opacity-60 transition-colors"
          >
            {saving ? 'Saving Check-In...' : todayEntry ? 'Update Today’s Check-In' : 'Save Today’s Check-In'}
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E5DFEC] rounded-2xl p-5 text-sm text-[#5B5366]">
          View-only access: you can review recorded check-ins below.
        </div>
      )}

      {/* Recent Check-Ins */}
      <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6">
        <h2 className="font-display text-xl font-bold text-[#1F1B24] mb-4">Recent Check-Ins</h2>
        {checkins.length === 0 ? (
          <div className="py-8 text-center text-[#5B5366]">
            <HeartPulse className="w-8 h-8 mx-auto mb-2 text-[#6A1B9A]/60" />
            <p>No check-ins recorded yet. Missing updates do not indicate an emergency.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#E5DFEC]">
            {checkins.slice(0, 7).map((entry) => (
              <div key={entry.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-[#1F1B24]">
                    {entry.mood}{' '}
                    {entry.assistanceRequested && (
                      <span className="text-[#D32F2F] font-semibold">· Call Requested</span>
                    )}
                  </p>
                  <p className="text-sm text-[#5B5366]">
                    Sleep: {entry.sleepQuality} · Meds: {entry.medicationStatus} · Meals: {entry.mealStatus}
                  </p>
                  {entry.notes && <p className="text-sm text-[#1F1B24] mt-1">{entry.notes}</p>}
                </div>
                <span className="font-mono-num text-sm text-[#5B5366]">{entry.dateKey}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
