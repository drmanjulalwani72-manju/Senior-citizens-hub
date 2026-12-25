import { useMemo, useState } from 'react';
import { Check, Clock, Pill, Plus, Trash2, X } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getTodayDateKey } from '../../lib/careStore';
import type {
  AdherenceStatus,
  FoodTiming,
  Medication,
  MedicationCategory,
  MedicationLog,
  TimeSlot,
} from '../../types/care';

interface MedicationsPanelProps {
  medications: Medication[];
  logs: MedicationLog[];
  canEdit: boolean;
  canDelete: boolean;
  currentUid: string;
  onAddMedication: (entry: Omit<Medication, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onRemoveMedication?: (id: string) => Promise<void>;
  onLogDose: (params: {
    medicationId: string;
    medicineName: string;
    slot: TimeSlot;
    status: AdherenceStatus;
  }) => Promise<void>;
}

const SLOTS: TimeSlot[] = ['Morning', 'Afternoon', 'Evening', 'Bedtime'];
const CATEGORIES: MedicationCategory[] = [
  'Tablet',
  'Capsule',
  'Eye Drops',
  'Inhaler',
  'Injection',
  'Insulin',
  'Syrup',
  'Other',
];

export function MedicationsPanel({
  medications,
  logs,
  canEdit,
  canDelete,
  currentUid,
  onAddMedication,
  onRemoveMedication,
  onLogDose,
}: MedicationsPanelProps) {
  const todayKey = getTodayDateKey();
  const [showAdd, setShowAdd] = useState(false);
  const [medicineName, setMedicineName] = useState('');
  const [strength, setStrength] = useState('');
  const [dosage, setDosage] = useState('1 tablet');
  const [category, setCategory] = useState<MedicationCategory>('Tablet');
  const [foodTiming, setFoodTiming] = useState<FoodTiming>('After food');
  const [selectedSlots, setSelectedSlots] = useState<TimeSlot[]>(['Morning']);
  const [refillDate, setRefillDate] = useState('');
  const [prescribingDoctor, setPrescribingDoctor] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const activeMeds = useMemo(
    () => medications.filter((m) => m.status === 'active'),
    [medications]
  );

  const todayStatusMap = useMemo(() => {
    const map = new Map<string, AdherenceStatus>();
    logs
      .filter((l) => l.dateKey === todayKey)
      .forEach((l) => map.set(`${l.medicationId}_${l.slot}`, l.adherenceStatus));
    return map;
  }, [logs, todayKey]);

  const adherenceChartData = useMemo(() => {
    const days: Array<{ label: string; taken: number; missedOrDelayed: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const dayLogs = logs.filter((l) => l.dateKey === dk);
      days.push({
        label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        taken: dayLogs.filter((l) => l.adherenceStatus === 'taken').length,
        missedOrDelayed: dayLogs.filter(
          (l) => l.adherenceStatus === 'missed' || l.adherenceStatus === 'delayed'
        ).length,
      });
    }
    return days;
  }, [logs]);

  const toggleSlot = (slot: TimeSlot) => {
    setSelectedSlots((prev) =>
      prev.includes(slot)
        ? prev.length > 1
          ? prev.filter((s) => s !== slot)
          : prev
        : [...prev, slot]
    );
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medicineName.trim()) return;
    setSaving(true);
    try {
      await onAddMedication({
        medicineName: medicineName.trim(),
        strength: strength.trim() || undefined,
        dosage: dosage.trim() || '1 dose',
        category,
        timeSlots: selectedSlots,
        foodTiming,
        prescribingDoctor: prescribingDoctor.trim() || undefined,
        refillDate: refillDate || undefined,
        status: 'active',
        recordedByUid: currentUid,
      });
      setMedicineName('');
      setStrength('');
      setDosage('1 tablet');
      setRefillDate('');
      setPrescribingDoctor('');
      setShowAdd(false);
    } finally {
      setSaving(false);
    }
  };

  const handleMark = async (
    med: Medication,
    slot: TimeSlot,
    status: AdherenceStatus
  ) => {
    if (!canEdit) return;
    const key = `${med.id}_${slot}`;
    setBusyKey(key);
    try {
      await onLogDose({
        medicationId: med.id,
        medicineName: med.medicineName,
        slot,
        status,
      });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1B24]">
            My Medicines
          </h1>
          <p className="text-[#5B5366] text-base">
            Tap Taken as you go through your day. Never double a missed dose without asking your doctor.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-xl bg-[#6A1B9A] text-white font-semibold hover:bg-[#53147A] transition-colors"
          >
            {showAdd ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
            {showAdd ? 'Cancel' : 'Add Medicine'}
          </button>
        )}
      </div>

      {showAdd && canEdit && (
        <form
          onSubmit={handleAddSubmit}
          className="bg-white border border-[#6A1B9A]/40 rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-bold text-[#1F1B24]">Add Prescribed Medicine</h2>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-[#1F1B24] mb-1">Medicine Name</label>
              <input
                type="text"
                required
                value={medicineName}
                onChange={(e) => setMedicineName(e.target.value)}
                placeholder="e.g. Amlodipine or Timolol Eye Drops"
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1F1B24] mb-1">Strength</label>
              <input
                type="text"
                value={strength}
                onChange={(e) => setStrength(e.target.value)}
                placeholder="e.g. 5 mg"
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1F1B24] mb-1">Type</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MedicationCategory)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1F1B24] mb-1">Dose</label>
              <input
                type="text"
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                placeholder="e.g. 1 tablet / 1 drop"
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1F1B24] mb-1">Food Timing</label>
              <select
                value={foodTiming}
                onChange={(e) => setFoodTiming(e.target.value as FoodTiming)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] bg-white"
              >
                {(['Before food', 'After food', 'With food', 'Anytime'] as FoodTiming[]).map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1F1B24] mb-2">When to take</label>
            <div className="flex flex-wrap gap-2">
              {SLOTS.map((slot) => {
                const active = selectedSlots.includes(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => toggleSlot(slot)}
                    className={`min-h-[44px] px-4 rounded-xl border text-sm font-semibold ${
                      active
                        ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                        : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1F1B24] mb-1">
                Prescribing Doctor (Optional)
              </label>
              <input
                type="text"
                value={prescribingDoctor}
                onChange={(e) => setPrescribingDoctor(e.target.value)}
                placeholder="Dr. Name"
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1F1B24] mb-1">
                Refill Reminder Date (Optional)
              </label>
              <input
                type="date"
                value={refillDate}
                onChange={(e) => setRefillDate(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[48px] px-6 rounded-xl bg-[#6A1B9A] text-white font-semibold hover:bg-[#53147A]"
          >
            {saving ? 'Saving...' : 'Save Medicine'}
          </button>
        </form>
      )}

      {/* Daily Slot Lists */}
      {activeMeds.length === 0 ? (
        <div className="bg-white border border-[#E5DFEC] rounded-2xl p-10 text-center">
          <Pill className="w-9 h-9 text-[#6A1B9A]/60 mx-auto mb-3" />
          <p className="font-display font-semibold text-lg text-[#1F1B24] mb-1">
            No medicines added yet
          </p>
          <p className="text-[#5B5366] text-base">
            Tap Add Medicine above to set up your simple morning and evening list.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {SLOTS.map((slot) => {
            const slotMeds = activeMeds.filter((m) => m.timeSlots.includes(slot));
            if (slotMeds.length === 0) return null;
            return (
              <div key={slot} className="bg-white border border-[#E5DFEC] rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-xl font-bold text-[#1F1B24]">{slot}</h2>
                  <span className="font-mono-num text-xs text-[#5B5366]">
                    {slotMeds.length} {slotMeds.length === 1 ? 'dose' : 'doses'}
                  </span>
                </div>

                <div className="space-y-3">
                  {slotMeds.map((med) => {
                    const currentStatus = todayStatusMap.get(`${med.id}_${slot}`);
                    const isBusy = busyKey === `${med.id}_${slot}`;
                    return (
                      <div
                        key={`${med.id}_${slot}`}
                        className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC]"
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div>
                            <p className="font-semibold text-base text-[#1F1B24]">
                              {med.medicineName} {med.strength && <span className="font-mono-num text-sm text-[#5B5366]">{med.strength}</span>}
                            </p>
                            <p className="text-sm text-[#5B5366]">
                              {med.dosage} · {med.foodTiming}
                              {med.refillDate ? ` · Refill ${med.refillDate}` : ''}
                            </p>
                          </div>
                          {canDelete && onRemoveMedication && (
                            <button
                              type="button"
                              aria-label={`Delete ${med.medicineName}`}
                              onClick={() => onRemoveMedication(med.id)}
                              className="p-2 text-[#5B5366] hover:text-[#D32F2F] rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        {canEdit ? (
                          <div className="flex flex-wrap gap-2 mt-3">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleMark(med, slot, 'taken')}
                              className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 border ${
                                currentStatus === 'taken'
                                  ? 'bg-[#00897B] text-white border-[#00897B]'
                                  : 'bg-white text-[#1F1B24] border-[#E5DFEC] hover:bg-[#E8F5E9]'
                              }`}
                            >
                              <Check className="w-4 h-4" />
                              Taken
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleMark(med, slot, 'delayed')}
                              className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 border ${
                                currentStatus === 'delayed'
                                  ? 'bg-[#D4AF37] text-[#1F1B24] border-[#D4AF37]'
                                  : 'bg-white text-[#1F1B24] border-[#E5DFEC]'
                              }`}
                            >
                              <Clock className="w-4 h-4" />
                              Delayed
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleMark(med, slot, 'missed')}
                              className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold border ${
                                currentStatus === 'missed'
                                  ? 'bg-[#D32F2F] text-white border-[#D32F2F]'
                                  : 'bg-white text-[#1F1B24] border-[#E5DFEC]'
                              }`}
                            >
                              Missed
                            </button>
                          </div>
                        ) : (
                          <p className="text-sm font-medium text-[#00897B] mt-2">
                            Today: {currentStatus ? currentStatus.toUpperCase() : 'Not recorded yet'}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 7-Day Adherence Chart */}
      <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6">
        <h2 className="font-display text-lg font-bold text-[#1F1B24] mb-1">
          7-Day Medicine Log
        </h2>
        <p className="text-sm text-[#5B5366] mb-4">
          Doses marked Taken vs Delayed or Missed over the last 7 days.
        </p>
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={adherenceChartData}>
              <XAxis dataKey="label" stroke="#5B5366" fontSize={12} />
              <YAxis allowDecimals={false} stroke="#5B5366" fontSize={12} />
              <Tooltip />
              <Bar dataKey="taken" name="Taken" fill="#00897B" radius={[6, 6, 0, 0]} />
              <Bar dataKey="missedOrDelayed" name="Delayed / Missed" fill="#D4AF37" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
