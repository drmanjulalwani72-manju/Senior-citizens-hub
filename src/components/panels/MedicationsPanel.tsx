import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Moon,
  Pill,
  Plus,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
  X,
} from 'lucide-react';
import { getTodayDateKey } from '../../lib/careStore';
import type {
  AdherenceStatus,
  FoodTiming,
  Medication,
  MedicationCategory,
  MedicationLog,
  TimeSlot,
} from '../../types/care';
import { CircularProgressRing } from '../CircularProgressRing';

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

const SLOTS: Array<{
  slot: TimeSlot;
  icon: typeof Sun;
  badgeBg: string;
}> = [
  { slot: 'Morning', icon: Sunrise, badgeBg: 'bg-[#FFF4CC] text-[#9A6D00]' },
  { slot: 'Afternoon', icon: Sun, badgeBg: 'bg-[#E1F0FF] text-[#1D63B8]' },
  { slot: 'Evening', icon: Sunset, badgeBg: 'bg-[#FFE8D9] text-[#C2541A]' },
  { slot: 'Bedtime', icon: Moon, badgeBg: 'bg-[#F0E7FA] text-[#7C4DAD]' },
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
  const [showAdd, setShowAdd] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [medicineName, setMedicineName] = useState('');
  const [dosage, setDosage] = useState('');
  const [category, setCategory] = useState<MedicationCategory>('Tablet');
  const [foodTiming, setFoodTiming] = useState<FoodTiming>('After food');
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>(['Morning']);
  const [prescribingDoctor, setPrescribingDoctor] = useState('');
  const [refillDate, setRefillDate] = useState('');
  const [instructions, setInstructions] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyDose, setBusyDose] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const today = getTodayDateKey();
  const activeMeds = medications.filter((m) => m.status === 'active');
  const todayLogs = logs.filter((l) => l.dateKey === today);

  const totalSlotsToday = activeMeds.reduce((sum, m) => sum + m.timeSlots.length, 0);
  const takenTodayCount = todayLogs.filter((l) => l.adherenceStatus === 'taken').length;

  const upcomingRefills = useMemo(() => {
    return activeMeds.filter((m) => {
      if (!m.refillDate) return false;
      const diff = Math.ceil(
        (new Date(m.refillDate + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime()) /
          86400000
      );
      return diff <= 7;
    });
  }, [activeMeds, today]);

  const toggleSlot = (slot: TimeSlot) => {
    setTimeSlots((prev) =>
      prev.includes(slot) ? (prev.length > 1 ? prev.filter((s) => s !== slot) : prev) : [...prev, slot]
    );
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medicineName.trim() || !dosage.trim()) return;
    setSaving(true);
    try {
      await onAddMedication({
        medicineName: medicineName.trim(),
        dosage: dosage.trim(),
        category,
        timeSlots,
        foodTiming,
        prescribingDoctor: prescribingDoctor.trim() || undefined,
        refillDate: refillDate || undefined,
        instructions: instructions.trim() || undefined,
        status: 'active',
        recordedByUid: currentUid,
      });
      setMedicineName('');
      setDosage('');
      setPrescribingDoctor('');
      setRefillDate('');
      setInstructions('');
      setShowAdd(false);
      setToast('Medicine added ✓');
      setTimeout(() => setToast(null), 2000);
    } finally {
      setSaving(false);
    }
  };

  const handleDoseAction = async (med: Medication, slot: TimeSlot, status: AdherenceStatus) => {
    const key = `${med.id}-${slot}`;
    setBusyDose(key);
    try {
      await onLogDose({
        medicationId: med.id,
        medicineName: med.medicineName,
        slot,
        status,
      });
      setToast('Recorded ✓');
      setTimeout(() => setToast(null), 1800);
    } finally {
      setBusyDose(null);
    }
  };

  const getLogStatus = (medId: string, slot: TimeSlot): AdherenceStatus | null => {
    const log = todayLogs.find((l) => l.medicationId === medId && l.slot === slot);
    return log ? log.adherenceStatus : null;
  };

  return (
    <div className="space-y-3.5">
      {/* Compact Progress Header */}
      <div className="app-card p-3.5 flex items-center justify-between gap-3">
        <div className="space-y-2 min-w-0">
          <div>
            <h1 className="font-display text-[20px] font-bold text-[#292638] leading-tight">
              Medicines
            </h1>
            <p className="text-xs text-[#626273] mt-0.5">
              {totalSlotsToday > 0 ? `${takenTodayCount}/${totalSlotsToday} taken today` : 'No doses scheduled'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {canEdit && (
              <button
                type="button"
                onClick={() => setShowAdd((v) => !v)}
                className="h-9 px-3 rounded-xl bg-[#7C4DAD] text-white font-semibold text-xs inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                {showAdd ? 'Close' : 'Add'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="h-9 px-3 rounded-xl bg-[#FAFAFC] border border-[#EAE6F2] text-[#292638] font-semibold text-xs"
            >
              {showHistory ? 'Hide History' : 'History'}
            </button>
          </div>
        </div>

        <CircularProgressRing
          value={takenTodayCount}
          max={Math.max(totalSlotsToday, 1)}
          size={68}
          strokeWidth={7}
          color="#7C4DAD"
          trackColor="#F0E7FA"
          label={totalSlotsToday > 0 ? `${takenTodayCount}/${totalSlotsToday}` : '0'}
          sublabel="Today"
        />
      </div>

      {toast && (
        <div className="p-2.5 rounded-xl bg-[#DDF5E8] text-[#145A3C] text-xs font-semibold text-center">
          {toast}
        </div>
      )}

      {/* Refill Reminder */}
      {upcomingRefills.length > 0 && (
        <div className="p-3 rounded-xl bg-[#FFF4CC] flex items-center gap-2 text-xs text-[#7A5600]">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="font-semibold truncate">
            Refill soon: {upcomingRefills.map((m) => m.medicineName).join(', ')}
          </span>
        </div>
      )}

      {/* Add Medicine Form */}
      {showAdd && canEdit && (
        <form onSubmit={handleAdd} className="app-card p-3.5 space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={medicineName}
              onChange={(e) => setMedicineName(e.target.value)}
              placeholder="Medicine name"
              className="h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
            />
            <input
              type="text"
              required
              value={dosage}
              onChange={(e) => setDosage(e.target.value)}
              placeholder="Dose (e.g. 5 mg)"
              className="h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MedicationCategory)}
              className="h-10 px-2.5 rounded-xl border border-[#EAE6F2] bg-white text-xs font-semibold"
            >
              <option value="Tablet">Tablet</option>
              <option value="Capsule">Capsule</option>
              <option value="Eye Drops">Eye Drops</option>
              <option value="Inhaler">Inhaler</option>
              <option value="Syrup">Syrup</option>
              <option value="Injection">Injection</option>
              <option value="Insulin">Insulin</option>
              <option value="Other">Other</option>
            </select>
            <select
              value={foodTiming}
              onChange={(e) => setFoodTiming(e.target.value as FoodTiming)}
              className="h-10 px-2.5 rounded-xl border border-[#EAE6F2] bg-white text-xs font-semibold"
            >
              <option value="Before food">Before food</option>
              <option value="After food">After food</option>
              <option value="With food">With food</option>
              <option value="Anytime">Anytime</option>
            </select>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {SLOTS.map(({ slot }) => {
              const active = timeSlots.includes(slot);
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => toggleSlot(slot)}
                  className={`h-9 rounded-lg text-[11px] font-semibold border ${
                    active
                      ? 'bg-[#7C4DAD] text-white border-[#7C4DAD]'
                      : 'bg-[#FAFAFC] text-[#292638] border-[#EAE6F2]'
                  }`}
                >
                  {slot}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={prescribingDoctor}
              onChange={(e) => setPrescribingDoctor(e.target.value)}
              placeholder="Doctor (optional)"
              className="h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
            />
            <input
              type="date"
              value={refillDate}
              onChange={(e) => setRefillDate(e.target.value)}
              className="h-10 px-3 rounded-xl border border-[#EAE6F2] font-mono-num text-xs"
            />
          </div>

          <input
            type="text"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Instructions (optional)"
            className="w-full h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
          />

          <button
            type="submit"
            disabled={saving}
            className="w-full h-10 rounded-xl bg-[#7C4DAD] text-white font-semibold text-xs"
          >
            {saving ? 'Saving...' : 'Save Medicine'}
          </button>
        </form>
      )}

      {/* Time-of-Day Medicine Cards */}
      {activeMeds.length === 0 ? (
        <div className="app-card p-6 text-center space-y-1">
          <Pill className="w-7 h-7 text-[#7C4DAD] mx-auto" />
          <p className="text-sm font-bold text-[#292638]">No medicines added yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {SLOTS.map(({ slot, icon: SlotIcon, badgeBg }) => {
            const slotMeds = activeMeds.filter((m) => m.timeSlots.includes(slot));
            if (slotMeds.length === 0) return null;
            return (
              <section key={slot} className="space-y-2">
                <div className="flex items-center gap-2 px-0.5">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${badgeBg}`}>
                    <SlotIcon className="w-4 h-4" />
                  </span>
                  <h2 className="font-display text-[15px] font-semibold text-[#292638]">{slot}</h2>
                </div>

                <div className="space-y-2">
                  {slotMeds.map((med) => {
                    const status = getLogStatus(med.id, slot);
                    const isBusy = busyDose === `${med.id}-${slot}`;
                    return (
                      <div key={`${med.id}-${slot}`} className="app-card p-3 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                status === 'taken'
                                  ? 'bg-[#DDF5E8] text-[#147A50]'
                                  : status === 'missed'
                                  ? 'bg-[#FCE4EC] text-[#D32F2F]'
                                  : 'bg-[#F0E7FA] text-[#7C4DAD]'
                              }`}
                            >
                              <Pill className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#292638] truncate">
                                {med.medicineName}
                              </p>
                              <p className="text-xs text-[#626273] truncate">
                                {med.dosage} · {med.foodTiming}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                                status === 'taken'
                                  ? 'bg-[#DDF5E8] text-[#145A3C]'
                                  : status === 'missed'
                                  ? 'bg-[#FCE4EC] text-[#B91C1C]'
                                  : status === 'delayed'
                                  ? 'bg-[#F0E7FA] text-[#7C4DAD]'
                                  : 'bg-[#FFF4CC] text-[#8A6100]'
                              }`}
                            >
                              {status === 'taken'
                                ? 'Taken ✓'
                                : status === 'missed'
                                ? 'Missed'
                                : status === 'delayed'
                                ? 'Later'
                                : 'Pending'}
                            </span>
                            {canDelete && onRemoveMedication && (
                              <button
                                type="button"
                                onClick={() => onRemoveMedication(med.id)}
                                aria-label="Remove"
                                className="w-8 h-8 rounded-lg text-[#626273] hover:text-[#D32F2F] flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {canEdit && (
                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDoseAction(med, slot, 'taken')}
                              className={`h-9 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1 ${
                                status === 'taken'
                                  ? 'bg-[#147A50] text-white'
                                  : 'bg-[#DDF5E8] text-[#145A3C]'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                              Taken
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDoseAction(med, slot, 'missed')}
                              className={`h-9 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1 ${
                                status === 'missed'
                                  ? 'bg-[#D32F2F] text-white'
                                  : 'bg-[#FCE4EC] text-[#B91C1C]'
                              }`}
                            >
                              <X className="w-3.5 h-3.5" />
                              Skipped
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDoseAction(med, slot, 'delayed')}
                              className={`h-9 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1 ${
                                status === 'delayed'
                                  ? 'bg-[#7C4DAD] text-white'
                                  : 'bg-[#F0E7FA] text-[#7C4DAD]'
                              }`}
                            >
                              <Clock className="w-3.5 h-3.5" />
                              Later
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* History */}
      {showHistory && (
        <div className="app-card p-3.5 space-y-2">
          <h2 className="font-display text-[15px] font-semibold text-[#292638]">Dose History</h2>
          {logs.length === 0 ? (
            <p className="text-xs text-[#626273]">No doses logged yet.</p>
          ) : (
            <div className="divide-y divide-[#EAE6F2]">
              {logs.slice(0, 12).map((log) => (
                <div key={log.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#292638] truncate">{log.medicineName}</p>
                    <p className="text-[11px] text-[#626273]">
                      {log.slot} · {log.dateKey}
                    </p>
                  </div>
                  <span className="font-semibold capitalize text-[#7C4DAD] shrink-0">
                    {log.adherenceStatus}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <p className="text-[11px] text-[#626273] px-0.5">
        Tracker only. Follow your doctor&apos;s prescribed doses.
      </p>
    </div>
  );
}
