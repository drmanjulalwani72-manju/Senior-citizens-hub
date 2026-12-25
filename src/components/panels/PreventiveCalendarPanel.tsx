import { useState } from 'react';
import { CalendarCheck, ClipboardList, Plus, Trash2 } from 'lucide-react';
import { getTodayDateKey } from '../../lib/careStore';
import type { ChronicConditionRecord, PreventiveExamRecord } from '../../types/care';

const PREVENTIVE_CATEGORIES = [
  'General Health Examination',
  'Blood Pressure Review',
  'Blood Glucose Review',
  'HbA1c Test',
  'Lipid Profile',
  'Kidney Function Tests',
  'Eye Examination',
  'Dental Examination',
  'Hearing Assessment',
  'Bone Health Assessment',
  'Vaccination Review',
  'Other Doctor-Recommended Check-Up',
];

const CHRONIC_CONDITIONS = [
  'Diabetes mellitus',
  'Hypertension',
  'Heart disease',
  'Thyroid disorders',
  'Asthma',
  'COPD',
  'Arthritis',
  'Osteoporosis',
  'Chronic kidney disease',
  "Parkinson's disease",
  'Glaucoma',
  'Cataract',
  'Age-related macular degeneration',
  'Hearing impairment',
  'Other condition',
];

interface PreventiveCalendarPanelProps {
  exams: PreventiveExamRecord[];
  conditions: ChronicConditionRecord[];
  canEditExams: boolean;
  canEditConditions: boolean;
  canDelete: boolean;
  currentUid: string;
  onAddExam: (entry: Omit<PreventiveExamRecord, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onRemoveExam?: (id: string) => Promise<void>;
  onAddCondition: (entry: Omit<ChronicConditionRecord, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onRemoveCondition?: (id: string) => Promise<void>;
}

export function PreventiveCalendarPanel({
  exams,
  conditions,
  canEditExams,
  canEditConditions,
  canDelete,
  currentUid,
  onAddExam,
  onRemoveExam,
  onAddCondition,
  onRemoveCondition,
}: PreventiveCalendarPanelProps) {
  const [tab, setTab] = useState<'calendar' | 'conditions'>('calendar');
  const today = getTodayDateKey();

  // Preventive exam form
  const [showExamForm, setShowExamForm] = useState(false);
  const [examCategory, setExamCategory] = useState(PREVENTIVE_CATEGORIES[0]);
  const [lastExamDate, setLastExamDate] = useState('');
  const [nextExamDate, setNextExamDate] = useState(today);
  const [doctorNotes, setDoctorNotes] = useState('');
  const [savingExam, setSavingExam] = useState(false);

  // Condition form
  const [showCondForm, setShowCondForm] = useState(false);
  const [conditionName, setConditionName] = useState(CHRONIC_CONDITIONS[0]);
  const [diagnosedDate, setDiagnosedDate] = useState('');
  const [treatingDoctor, setTreatingDoctor] = useState('');
  const [monitoringNotes, setMonitoringNotes] = useState('');
  const [condStatus, setCondStatus] = useState<ChronicConditionRecord['status']>('Managed');
  const [savingCond, setSavingCond] = useState(false);

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingExam(true);
    try {
      await onAddExam({
        examCategory,
        lastExamDate: lastExamDate || undefined,
        nextExamDate,
        doctorNotes: doctorNotes.trim() || undefined,
        recordedByUid: currentUid,
      });
      setLastExamDate('');
      setDoctorNotes('');
      setShowExamForm(false);
    } finally {
      setSavingExam(false);
    }
  };

  const handleSaveCondition = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCond(true);
    try {
      await onAddCondition({
        conditionName,
        diagnosedDate: diagnosedDate || undefined,
        treatingDoctor: treatingDoctor.trim() || undefined,
        monitoringNotes: monitoringNotes.trim() || undefined,
        status: condStatus,
        recordedByUid: currentUid,
      });
      setDiagnosedDate('');
      setTreatingDoctor('');
      setMonitoringNotes('');
      setShowCondForm(false);
    } finally {
      setSavingCond(false);
    }
  };

  const getExamBadge = (nextDate: string) => {
    if (nextDate < today) {
      return { label: 'Overdue', tone: 'bg-[#D32F2F]/10 text-[#9B1C1C]' };
    }
    const diffDays = Math.ceil(
      (new Date(nextDate + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime()) /
        86400000
    );
    if (diffDays <= 21) {
      return { label: `Due in ${diffDays}d`, tone: 'bg-[#FFF8E1] text-[#8D6E00]' };
    }
    return { label: 'Scheduled', tone: 'bg-[#E8F5E9] text-[#0B4F46]' };
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1B24]">
          Health Calendar &amp; Conditions
        </h1>
        <p className="text-[#5B5366] text-base">
          Keep doctor-recommended check-up dates and diagnosed conditions in one place.
        </p>
      </div>

      {/* Simple 2-Tab Switcher */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('calendar')}
          className={`inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl font-semibold text-sm border ${
            tab === 'calendar'
              ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
              : 'bg-white text-[#1F1B24] border-[#E5DFEC]'
          }`}
        >
          <CalendarCheck className="w-4 h-4" />
          Preventive Check-Ups ({exams.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('conditions')}
          className={`inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl font-semibold text-sm border ${
            tab === 'conditions'
              ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
              : 'bg-white text-[#1F1B24] border-[#E5DFEC]'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          Chronic Conditions ({conditions.length})
        </button>
      </div>

      {/* TAB 1: Preventive Health Calendar */}
      {tab === 'calendar' && (
        <div className="space-y-5">
          {canEditExams && (
            <button
              type="button"
              onClick={() => setShowExamForm((v) => !v)}
              className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#6A1B9A] text-white font-semibold text-sm hover:bg-[#53147A]"
            >
              <Plus className="w-4 h-4" />
              {showExamForm ? 'Close Form' : 'Add Check-Up Reminder'}
            </button>
          )}

          {showExamForm && canEditExams && (
            <form
              onSubmit={handleSaveExam}
              className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-[#1F1B24]">
                Add Doctor-Recommended Check-Up
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium mb-1">Check-Up Category</label>
                  <select
                    value={examCategory}
                    onChange={(e) => setExamCategory(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] bg-white"
                  >
                    {PREVENTIVE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Last Completed Date (Optional)</label>
                  <input
                    type="date"
                    value={lastExamDate}
                    onChange={(e) => setLastExamDate(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Next Recommended Date *</label>
                  <input
                    type="date"
                    required
                    value={nextExamDate}
                    onChange={(e) => setNextExamDate(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium mb-1">Doctor&apos;s Note (Optional)</label>
                  <input
                    type="text"
                    value={doctorNotes}
                    onChange={(e) => setDoctorNotes(e.target.value)}
                    placeholder="e.g. Fasting required for 10 hours"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingExam}
                className="min-h-[46px] px-6 rounded-xl bg-[#6A1B9A] text-white font-semibold"
              >
                {savingExam ? 'Saving...' : 'Save Check-Up Date'}
              </button>
            </form>
          )}

          <div className="space-y-3">
            {exams.length === 0 ? (
              <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 text-center text-[#5B5366]">
                No preventive check-ups added yet. Enter only the dates recommended by your doctor.
              </div>
            ) : (
              [...exams]
                .sort((a, b) => a.nextExamDate.localeCompare(b.nextExamDate))
                .map((exam) => {
                  const badge = getExamBadge(exam.nextExamDate);
                  return (
                    <div
                      key={exam.id}
                      className="bg-white border border-[#E5DFEC] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div>
                        <p className="font-display font-bold text-lg text-[#1F1B24]">
                          {exam.examCategory}
                        </p>
                        <p className="text-sm text-[#5B5366]">
                          Next due: <span className="font-mono-num font-semibold">{exam.nextExamDate}</span>
                          {exam.lastExamDate ? ` · Last done: ${exam.lastExamDate}` : ''}
                        </p>
                        {exam.doctorNotes && (
                          <p className="text-sm text-[#1F1B24] mt-1">{exam.doctorNotes}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${badge.tone}`}>
                          {badge.label}
                        </span>
                        {canDelete && onRemoveExam && (
                          <button
                            type="button"
                            onClick={() => onRemoveExam(exam.id)}
                            aria-label="Delete check-up"
                            className="min-w-[40px] min-h-[40px] rounded-xl border border-[#E5DFEC] flex items-center justify-center text-[#D32F2F]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Chronic Disease Records */}
      {tab === 'conditions' && (
        <div className="space-y-5">
          {canEditConditions && (
            <button
              type="button"
              onClick={() => setShowCondForm((v) => !v)}
              className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#6A1B9A] text-white font-semibold text-sm hover:bg-[#53147A]"
            >
              <Plus className="w-4 h-4" />
              {showCondForm ? 'Close Form' : 'Add Diagnosed Condition'}
            </button>
          )}

          {showCondForm && canEditConditions && (
            <form
              onSubmit={handleSaveCondition}
              className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-[#1F1B24]">
                Record Clinician-Diagnosed Condition
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Condition</label>
                  <select
                    value={conditionName}
                    onChange={(e) => setConditionName(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] bg-white"
                  >
                    {CHRONIC_CONDITIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Current Status</label>
                  <select
                    value={condStatus}
                    onChange={(e) =>
                      setCondStatus(e.target.value as ChronicConditionRecord['status'])
                    }
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] bg-white"
                  >
                    <option value="Managed">Managed</option>
                    <option value="Active">Active</option>
                    <option value="In Review">In Review</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Diagnosis Year / Date (Optional)</label>
                  <input
                    type="text"
                    value={diagnosedDate}
                    onChange={(e) => setDiagnosedDate(e.target.value)}
                    placeholder="e.g. 2019 or 05/2019"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Treating Doctor (Optional)</label>
                  <input
                    type="text"
                    value={treatingDoctor}
                    onChange={(e) => setTreatingDoctor(e.target.value)}
                    placeholder="e.g. Dr. Deshmukh"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium mb-1">
                    Doctor&apos;s Monitoring Instructions (Optional)
                  </label>
                  <input
                    type="text"
                    value={monitoringNotes}
                    onChange={(e) => setMonitoringNotes(e.target.value)}
                    placeholder="e.g. Check morning BP twice a week"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingCond}
                className="min-h-[46px] px-6 rounded-xl bg-[#6A1B9A] text-white font-semibold"
              >
                {savingCond ? 'Saving...' : 'Save Condition'}
              </button>
            </form>
          )}

          <div className="space-y-3">
            {conditions.length === 0 ? (
              <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 text-center text-[#5B5366]">
                No chronic conditions logged yet. Add clinician-diagnosed conditions so your doctor notes stay organized.
              </div>
            ) : (
              conditions.map((c) => (
                <div
                  key={c.id}
                  className="bg-white border border-[#E5DFEC] rounded-2xl p-5 flex flex-wrap items-start justify-between gap-4"
                >
                  <div>
                    <p className="font-display font-bold text-lg text-[#1F1B24]">
                      {c.conditionName}
                    </p>
                    <p className="text-sm text-[#5B5366]">
                      {c.treatingDoctor ? `Doctor: ${c.treatingDoctor}` : 'No doctor listed'}
                      {c.diagnosedDate ? ` · Since ${c.diagnosedDate}` : ''}
                    </p>
                    {c.monitoringNotes && (
                      <p className="text-sm text-[#1F1B24] mt-1">{c.monitoringNotes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-lg bg-[#EDE0F7] text-[#6A1B9A] text-xs font-semibold">
                      {c.status}
                    </span>
                    {canDelete && onRemoveCondition && (
                      <button
                        type="button"
                        onClick={() => onRemoveCondition(c.id)}
                        aria-label="Delete condition"
                        className="min-w-[40px] min-h-[40px] rounded-xl border border-[#E5DFEC] flex items-center justify-center text-[#D32F2F]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
